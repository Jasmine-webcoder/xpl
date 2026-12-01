// The XP Life timer on the Lock Screen and in the Dynamic Island (a Live Activity).
// The app starts and updates it (App/LiveTimerPlugin.swift); this extension only draws it.
// While running, the time counts by itself, so it stays right while XP Life is closed.
import ActivityKit
import SwiftUI
import WidgetKit

@main
struct LiveTimerBundle: WidgetBundle {
    var body: some Widget {
        LiveTimerWidget()
    }
}

typealias TimerState = TimerActivityAttributes.ContentState

// XP Life's colours
private let card = Color(red: 0x1c / 255, green: 0x0e / 255, blue: 0x3a / 255)
private let accent = Color(red: 0xa9 / 255, green: 0x7d / 255, blue: 0xff / 255)
private let gold = Color(red: 0xff / 255, green: 0xd2 / 255, blue: 0x5a / 255)
private let ink = Color(red: 0xef / 255, green: 0xe9 / 255, blue: 0xff / 255)
private let muted = Color(red: 0xa9 / 255, green: 0x9c / 255, blue: 0xd0 / 255)

/// 754 → "12:34", 3723 → "1:02:03"
private func clock(_ seconds: Double) -> String {
    let s = max(0, Int(seconds.rounded()))
    let h = s / 3600, m = (s % 3600) / 60, r = s % 60
    return h > 0 ? String(format: "%d:%02d:%02d", h, m, r) : String(format: "%d:%02d", m, r)
}

/// True when a countdown or Pomodoro round has run out while the app was closed.
private func timeIsUp(_ s: TimerState, _ stale: Bool) -> Bool {
    s.running && s.mode != "stopwatch" && (stale || (s.endsAt.map { $0 <= Date() } ?? false))
}

private func phase(_ s: TimerState, _ stale: Bool) -> String {
    if timeIsUp(s, stale) { return "Time's up!" }
    return s.running ? s.label : s.label + " · paused"
}

/// The time: counts by itself while running, fixed while paused.
struct TimeText: View {
    let state: TimerState
    let stale: Bool
    var body: some View {
        Group {
            if state.running, state.mode == "stopwatch", let start = state.startedAt {
                Text(start, style: .timer)
            } else if state.running, !timeIsUp(state, stale), let end = state.endsAt {
                Text(timerInterval: min(state.startedAt ?? Date(), end)...end, countsDown: true)
            } else if timeIsUp(state, stale) {
                Text("0:00")
            } else {
                Text(clock(state.shown))
            }
        }
        .monospacedDigit()
    }
}

/// The progress bar: fills by itself while a countdown runs.
struct Bar: View {
    let state: TimerState
    let stale: Bool
    var body: some View {
        Group {
            if state.running, !timeIsUp(state, stale), state.mode != "stopwatch",
               let end = state.endsAt, let start = state.startedAt, start < end {
                ProgressView(timerInterval: start...end, countsDown: false) {
                    EmptyView()
                } currentValueLabel: {
                    EmptyView()
                }
            } else {
                ProgressView(value: timeIsUp(state, stale) ? 1 : min(max(state.progress, 0), 1))
            }
        }
        .progressViewStyle(.linear)
        .tint(accent)
    }
}

/// Lock Screen (and the banner on iPhones without a Dynamic Island).
struct LockScreenView: View {
    let state: TimerState
    let stale: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center, spacing: 12) {
                Text(state.emoji)
                    .font(.system(size: 30))
                VStack(alignment: .leading, spacing: 2) {
                    Text(state.title)
                        .font(.headline)
                        .foregroundColor(ink)
                        .lineLimit(1)
                    Text(phase(state, stale))
                        .font(.subheadline)
                        .foregroundColor(timeIsUp(state, stale) ? gold : muted)
                        .lineLimit(1)
                }
                Spacer(minLength: 8)
                TimeText(state: state, stale: stale)
                    .font(.system(size: 34, weight: .bold, design: .rounded))
                    .foregroundColor(timeIsUp(state, stale) ? gold : ink)
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: 150, alignment: .trailing)
            }
            Bar(state: state, stale: stale)
        }
        .padding(16)
    }
}

struct LiveTimerWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TimerActivityAttributes.self) { context in
            LockScreenView(state: context.state, stale: context.isStale)
                .activityBackgroundTint(card)
                .activitySystemActionForegroundColor(accent)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 8) {
                        Text(context.state.emoji)
                            .font(.system(size: 24))
                        VStack(alignment: .leading, spacing: 1) {
                            Text(context.state.title)
                                .font(.subheadline.weight(.semibold))
                                .foregroundColor(ink)
                                .lineLimit(1)
                            Text(phase(context.state, context.isStale))
                                .font(.caption)
                                .foregroundColor(timeIsUp(context.state, context.isStale) ? gold : muted)
                                .lineLimit(1)
                        }
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    TimeText(state: context.state, stale: context.isStale)
                        .font(.system(size: 28, weight: .bold, design: .rounded))
                        .foregroundColor(ink)
                        .multilineTextAlignment(.trailing)
                        .frame(maxWidth: 120, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Bar(state: context.state, stale: context.isStale)
                        .padding(.top, 6)
                }
            } compactLeading: {
                Text(context.state.emoji)
            } compactTrailing: {
                TimeText(state: context.state, stale: context.isStale)
                    .font(.system(size: 14, weight: .semibold, design: .rounded))
                    .foregroundColor(accent)
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: 58)
            } minimal: {
                Text(context.state.emoji)
            }
            .keylineTint(accent)
        }
    }
}
