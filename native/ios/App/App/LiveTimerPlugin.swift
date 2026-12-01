// The app side of the timer's Live Activity: index.html calls Native.live.sync(state) whenever the timer
// starts, pauses, resumes or changes phase, and Native.live.end() when it stops (native/src/native.js).
// iOS 16.2 or newer; on older iPhones these calls do nothing.
import Foundation
import Capacitor
import ActivityKit

@objc(LiveTimerPlugin)
public class LiveTimerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LiveTimerPlugin"
    public let jsName = "LiveTimer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise)
    ]

    /// Whether Live Activities can be shown (iOS 16.2+, and not turned off in Settings → XP Life).
    @objc func available(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) {
            call.resolve(["value": ActivityAuthorizationInfo().areActivitiesEnabled])
        } else {
            call.resolve(["value": false])
        }
    }

    /// Show the timer, or update the one already showing.
    @objc func sync(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["shown": false])
            return
        }
        func date(_ key: String) -> Date? {
            guard let ms = call.getDouble(key), ms > 0 else { return nil }
            return Date(timeIntervalSince1970: ms / 1000)
        }
        let state = TimerActivityAttributes.ContentState(
            title: call.getString("title") ?? "Focus",
            emoji: call.getString("emoji") ?? "⏱",
            label: call.getString("label") ?? "Focus",
            mode: call.getString("mode") ?? "pomo",
            running: call.getBool("running") ?? false,
            endsAt: date("endsAt"),
            startedAt: date("startedAt"),
            shown: call.getDouble("shown") ?? 0,
            total: call.getDouble("total") ?? 0,
            progress: call.getDouble("progress") ?? 0
        )
        // At the end time iOS marks the activity stale, and the widget then says "Time's up!".
        let content = ActivityContent(state: state, staleDate: state.running ? state.endsAt : nil)
        Task {
            let current = Activity<TimerActivityAttributes>.activities
            if let first = current.first {
                await first.update(content)
                for extra in current.dropFirst() {
                    await extra.end(nil, dismissalPolicy: .immediate)
                }
                call.resolve(["shown": true])
                return
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                call.resolve(["shown": false])
                return
            }
            do {
                _ = try Activity.request(attributes: TimerActivityAttributes(), content: content, pushType: nil)
                call.resolve(["shown": true])
            } catch {
                call.reject("Couldn't show the timer on the Lock Screen: \(error.localizedDescription)")
            }
        }
    }

    /// Remove the timer from the Lock Screen and Dynamic Island.
    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve()
            return
        }
        Task {
            for activity in Activity<TimerActivityAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            call.resolve()
        }
    }
}
