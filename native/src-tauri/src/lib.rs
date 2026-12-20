// XP Life desktop app (Windows, Linux). The app itself is the website's code in ../www;
// this adds what a browser tab can't do: a tray icon, reminders while the window is closed,
// opening at sign-in, a single window, and self-updates.
use std::collections::HashSet;
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Deserialize;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, WindowEvent};
use tauri_plugin_notification::NotificationExt;

/// One reminder from the app's list (see buildSchedule in index.html).
#[derive(Deserialize, Clone)]
struct Reminder {
    at: i64,
    title: String,
    body: String,
    tag: String,
}

#[derive(Default)]
struct Reminders {
    items: Vec<Reminder>,
    shown: HashSet<String>,
}

struct ReminderState(Arc<Mutex<Reminders>>);

/// The app sends its whole upcoming list whenever it changes; the clock below shows each one on time.
#[tauri::command]
fn set_reminders(items: Vec<Reminder>, state: tauri::State<ReminderState>) {
    if let Ok(mut r) = state.0.lock() {
        r.items = items;
    }
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// The first time the window is closed, say that XP Life is still in the tray.
fn first_hide_note(app: &AppHandle) {
    let Ok(dir) = app.path().app_data_dir() else { return };
    let flag = dir.join("tray-note-shown");
    if flag.exists() {
        return;
    }
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(&flag, b"1");
    let _ = app
        .notification()
        .builder()
        .title("XP Life is still running")
        .body("It stays in the tray so your reminders keep coming. To close it completely, use Quit in the tray icon's menu.")
        .show();
}

/// Linux: sounds play through the app's own player (rodio: ALSA, which reaches PulseAudio or PipeWire). The Linux web view's
/// live audio stops after its first sound, so the page renders each sound to a small WAV and sends the bytes here.
#[cfg(target_os = "linux")]
mod sound {
    use std::io::Cursor;
    use std::sync::mpsc::{channel, Sender};
    use std::sync::Mutex;
    use std::time::Duration;

    pub enum Cmd {
        Play(Vec<u8>, Sender<Result<(), String>>),
        Stop,
    }

    pub struct Player(pub Mutex<Sender<Cmd>>);

    /// The output stream can't move between threads, so one thread owns it and plays what it's sent.
    /// The sound device is opened on the first sound (and again after a failure).
    pub fn start() -> Player {
        let (tx, rx) = channel::<Cmd>();
        std::thread::spawn(move || {
            let mut out: Option<(rodio::OutputStream, rodio::OutputStreamHandle)> = None;
            let mut sinks: Vec<rodio::Sink> = Vec::new();
            for cmd in rx {
                sinks.retain(|s| !s.empty());
                match cmd {
                    Cmd::Stop => {
                        for s in sinks.drain(..) {
                            s.stop();
                        }
                    }
                    Cmd::Play(bytes, reply) => {
                        if out.is_none() {
                            out = rodio::OutputStream::try_default().ok();
                        }
                        let res = match &out {
                            None => Err("no sound output on this computer".to_string()),
                            Some((_, handle)) => rodio::Sink::try_new(handle).map_err(|e| e.to_string()).and_then(|sink| {
                                let src = rodio::Decoder::new(Cursor::new(bytes)).map_err(|e| e.to_string())?;
                                sink.append(src);
                                sinks.push(sink); // one sink per sound, so sounds can overlap
                                Ok(())
                            }),
                        };
                        if res.is_err() {
                            out = None;
                        }
                        let _ = reply.send(res);
                    }
                }
            }
        });
        Player(Mutex::new(tx))
    }

    pub fn play(p: &Player, bytes: Vec<u8>) -> Result<(), String> {
        let (tx, rx) = channel();
        p.0.lock().map_err(|_| "sound player unavailable".to_string())?.send(Cmd::Play(bytes, tx)).map_err(|_| "sound player stopped".to_string())?;
        rx.recv_timeout(Duration::from_secs(3)).map_err(|_| "sound player didn't answer".to_string())?
    }

    pub fn stop(p: &Player) {
        if let Ok(tx) = p.0.lock() {
            let _ = tx.send(Cmd::Stop);
        }
    }
}

/// Plays one sound (WAV bytes as the raw request body). Only the Linux app uses it.
#[tauri::command]
async fn play_sound(request: tauri::ipc::Request<'_>, app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
            return Err("expected sound bytes".into());
        };
        let bytes = bytes.clone();
        return tauri::async_runtime::spawn_blocking(move || sound::play(&app.state::<sound::Player>(), bytes))
            .await
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = (request, app);
        Err("the app's own sound player is only used on Linux".into())
    }
}

/// Stops every sound that's playing (a ringing alarm, say).
#[tauri::command]
fn stop_sound(app: AppHandle) {
    #[cfg(target_os = "linux")]
    sound::stop(&app.state::<sound::Player>());
    #[cfg(not(target_os = "linux"))]
    let _ = app;
}

pub fn run() {
    let reminders = Arc::new(Mutex::new(Reminders::default()));
    let clock = reminders.clone();

    tauri::Builder::default()
        // opening XP Life again shows the window that's already running
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--tray"]),
        ))
        .manage(ReminderState(reminders))
        .invoke_handler(tauri::generate_handler![set_reminders, play_sound, stop_sound])
        .setup(move |app| {
            #[cfg(target_os = "linux")]
            app.manage(sound::start());

            // Self-updates only in builds made with the signing key (the "Build apps" workflow adds the updater settings).
            if app.config().plugins.0.contains_key("updater") {
                app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
            }

            let open = MenuItem::with_id(app, "open", "Open XP Life", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            let mut tray = TrayIconBuilder::with_id("tray")
                .tooltip("XP Life")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;

            // Started at sign-in: stay in the tray until it's opened.
            if std::env::args().any(|a| a == "--tray") {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.hide();
                }
            }

            // Reminder clock: checks every 10 seconds, shows what's due (once each, up to 10 minutes late after sleep).
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_secs(10));
                let now = now_ms();
                let due: Vec<Reminder> = match clock.lock() {
                    Ok(mut r) => {
                        let ready: Vec<Reminder> = r
                            .items
                            .iter()
                            .filter(|i| i.at <= now && i.at > now - 10 * 60 * 1000 && !r.shown.contains(&i.tag))
                            .cloned()
                            .collect();
                        for i in &ready {
                            r.shown.insert(i.tag.clone());
                        }
                        ready
                    }
                    Err(_) => vec![],
                };
                for i in due {
                    let _ = handle.notification().builder().title(&i.title).body(&i.body).show();
                }
            });
            Ok(())
        })
        // Closing the main window hides it to the tray (reminders keep coming); Quit is in the tray menu.
        .on_window_event(|w, e| {
            if let WindowEvent::CloseRequested { api, .. } = e {
                if w.label() == "main" {
                    api.prevent_close();
                    let _ = w.hide();
                    first_hide_note(w.app_handle());
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running XP Life");
}
