package app.xplife.habits;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/**
 * The running timer in the notification shade and on the lock screen: an ongoing notification whose
 * clock counts by itself, so it stays right while XP Life is closed. index.html calls Native.live.sync(state)
 * when the timer starts, pauses, resumes or changes phase, and Native.live.end() when it stops
 * (native/src/native.js). The iPhone version is a Live Activity (ios/App/App/LiveTimerPlugin.swift).
 */
@CapacitorPlugin(name = "LiveTimer")
public class LiveTimerPlugin extends Plugin {
    private static final String CHANNEL = "timer";
    private static final int ID = 4242;

    @PluginMethod
    public void available(PluginCall call) {
        JSObject r = new JSObject();
        boolean ok = canNotify();
        r.put("value", ok);
        r.put("enabled", ok);
        r.put("supported", true);
        r.put("os", Build.VERSION.RELEASE);
        call.resolve(r);
    }

    @SuppressLint("MissingPermission") // checked in canNotify()
    @PluginMethod
    public void sync(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        if (!canNotify()) {
            r.put("shown", false);
            r.put("reason", "no-permission");
            call.resolve(r);
            return;
        }
        makeChannel(ctx);

        String title = call.getString("title", "Focus");
        String emoji = call.getString("emoji", "⏱");
        String label = call.getString("label", "Focus");
        String mode = call.getString("mode", "pomo");
        boolean running = Boolean.TRUE.equals(call.getBoolean("running", false));
        double endsAt = num(call, "endsAt");
        double startedAt = num(call, "startedAt");
        double shown = num(call, "shown");
        double progress = num(call, "progress");
        boolean stopwatch = "stopwatch".equals(mode);
        long now = System.currentTimeMillis();

        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open == null) open = new Intent(ctx, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(ctx, ID, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_xp)
            .setColor(0xFFA97DFF)
            .setContentTitle(emoji + " " + title)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(tap);

        if (running && stopwatch && startedAt > 0) {
            // counts up from when the stopwatch started
            b.setContentText(label).setShowWhen(true).setUsesChronometer(true).setWhen((long) startedAt);
        } else if (running && endsAt > now) {
            // counts down to the end, then goes away (the "round done" reminder takes over)
            b.setContentText(label).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
                .setWhen((long) endsAt).setTimeoutAfter((long) endsAt - now + 1000);
        } else if (running) {
            // already over: nothing to show until the app catches up
            NotificationManagerCompat.from(ctx).cancel(ID);
            r.put("shown", false);
            r.put("reason", "over");
            call.resolve(r);
            return;
        } else {
            b.setShowWhen(false).setContentText(label + " · paused · " + clock(shown) + (stopwatch ? "" : " left"));
            if (!stopwatch) b.setProgress(1000, (int) Math.round(Math.max(0, Math.min(1, progress)) * 1000), false);
        }
        NotificationManagerCompat.from(ctx).notify(ID, b.build());
        r.put("shown", true);
        r.put("reason", "shown");
        call.resolve(r);
    }

    @PluginMethod
    public void end(PluginCall call) {
        NotificationManagerCompat.from(getContext()).cancel(ID);
        call.resolve();
    }

    private boolean canNotify() {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 33
            && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled();
    }

    private static void makeChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Timer", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("The running focus timer");
        ch.setShowBadge(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm != null) nm.createNotificationChannel(ch);
    }

    /** Any JSON number (PluginCall.getDouble skips longs, and times in milliseconds are longs). */
    private static double num(PluginCall call, String key) {
        Object v = call.getData().opt(key);
        return v instanceof Number ? ((Number) v).doubleValue() : 0d;
    }

    /** 754 → "12:34", 3723 → "1:02:03" */
    private static String clock(double seconds) {
        long s = Math.max(0, Math.round(seconds));
        long h = s / 3600, m = (s % 3600) / 60, sec = s % 60;
        return h > 0 ? String.format(Locale.US, "%d:%02d:%02d", h, m, sec) : String.format(Locale.US, "%d:%02d", m, sec);
    }
}
