// The app side of the timer's Live Activity: index.html calls Native.live.sync(state) whenever the timer
// starts, pauses, resumes or changes phase, and Native.live.end() when it stops (native/src/native.js).
// iOS 16.2 or newer; on older iPhones these calls do nothing.
import Foundation
import UIKit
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

    /// Whether Live Activities can be shown (iOS 16.2+, and not turned off in Settings → XP Life), with details
    /// for the status line in XP Life's Settings.
    @objc func available(_ call: CAPPluginCall) {
        let os = UIDevice.current.systemVersion
        if #available(iOS 16.2, *) {
            let enabled = ActivityAuthorizationInfo().areActivitiesEnabled
            call.resolve(["value": enabled, "enabled": enabled, "supported": true, "os": os,
                          "count": Activity<TimerActivityAttributes>.activities.count])
        } else {
            call.resolve(["value": false, "enabled": false, "supported": false, "os": os, "count": 0])
        }
    }

    /// Show the timer, or update the one already showing.
    @objc func sync(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["shown": false, "reason": "old-ios", "count": 0])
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
                call.resolve(["shown": true, "reason": "updated", "count": Activity<TimerActivityAttributes>.activities.count,
                              "state": String(describing: first.activityState)])
                return
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                call.resolve(["shown": false, "reason": "disabled", "count": 0])
                return
            }
            do {
                let activity = try Activity.request(attributes: TimerActivityAttributes(), content: content, pushType: nil)
                // read back what iOS holds now, so the app can say whether it really took it
                call.resolve(["shown": true, "reason": "started", "count": Activity<TimerActivityAttributes>.activities.count,
                              "state": String(describing: activity.activityState)])
            } catch {
                call.reject("iOS refused the Live Activity: \(String(describing: error))")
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
