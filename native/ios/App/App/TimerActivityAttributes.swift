// What a running XP Life timer shows on the Lock Screen and in the Dynamic Island (a Live Activity).
// This file belongs to both the app (LiveTimerPlugin starts and updates the activity)
// and the LiveTimer widget extension (LiveTimerWidget draws it), so both agree on the data.
import Foundation
import ActivityKit

@available(iOS 16.1, *)
struct TimerActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var title: String       // the skill's name, or "Focus" / "Countdown" / "Stopwatch"
        var emoji: String       // the skill's icon
        var label: String       // Focus, Short break, Long break, Countdown, Stopwatch
        var mode: String        // pomo, countdown or stopwatch
        var running: Bool
        var endsAt: Date?       // when this round ends (running countdown or Pomodoro)
        var startedAt: Date?    // when this round started (the stopwatch counts up from it)
        var shown: Double       // seconds on the dial while paused
        var total: Double       // length of the round in seconds (0 for the stopwatch)
        var progress: Double    // 0...1, used while paused
    }
}
