// Added to the app target by plugins/with-ios-panchanga-card.js.
//
// "Renew Panchanga card": keeps the Panchanga card (a Live Activity) under the Lock Screen clock
// without the app being opened. A Shortcuts automation ("When I receive a notification from Vedic
// Patro" → Renew Panchanga card) runs it; iOS starts the app in the background for it. The app
// writes several days of card content to patro-card.json in the App Group; this picks the entry
// for now, starts a fresh card past half of iOS's 8-hour limit (else updates the one that is up),
// and schedules the next quiet notification, so the chain keeps going on its own.

import ActivityKit
import AppIntents
import Foundation
import UserNotifications

/// Same name and shape as expo-widgets' attributes: ActivityKit knows an activity by the type's name,
/// so the widget extension's generic WidgetLiveActivity draws the cards started here.
struct LiveActivityAttributes: ActivityAttributes {
  var url: String?

  public struct ContentState: Codable, Hashable {
    var name: String
    var props: String?
  }
}

private struct CardEntry: Decodable {
  let at: Double
  let props: String
}

private struct CardSchedule: Decodable {
  let off: Bool
  let url: String?
  let startedAt: Double?
  let noteTitle: String?
  let noteBody: String?
  let entries: [CardEntry]
}

enum PanchangaCard {
  static let name = "PanchangaActivity"
  static let noteId = "patro-card"
  static let group = "group.com.vedicpatro.mobile"
  private static let startedKey = "patroCardStartedAt"

  private static func load() -> CardSchedule? {
    guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group),
      let data = try? Data(contentsOf: dir.appendingPathComponent("patro-card.json"))
    else { return nil }
    return try? JSONDecoder().decode(CardSchedule.self, from: data)
  }

  static func renew() async {
    guard let s = load() else { return }
    let current = Activity<LiveActivityAttributes>.activities.filter {
      $0.content.state.name == name && ($0.activityState == .active || $0.activityState == .stale)
    }
    if s.off || s.entries.isEmpty {
      for a in current { await a.end(nil, dismissalPolicy: .immediate) }
      return
    }
    let nowMs = Date().timeIntervalSince1970 * 1000
    let i = s.entries.lastIndex(where: { $0.at <= nowMs }) ?? 0
    let nextAt = i + 1 < s.entries.count ? s.entries[i + 1].at : nil
    let stale = nextAt.map { Date(timeIntervalSince1970: $0 / 1000) }
    let content = ActivityContent(state: LiveActivityAttributes.ContentState(name: name, props: s.entries[i].props), staleDate: stale)

    let defaults = UserDefaults(suiteName: group)
    let started = max(defaults?.double(forKey: startedKey) ?? 0, (s.startedAt ?? 0) / 1000)
    let due = current.isEmpty || Date().timeIntervalSince1970 - started > 4 * 3600
    var renewed = false
    if due, ActivityAuthorizationInfo().areActivitiesEnabled {
      do {
        _ = try Activity.request(attributes: LiveActivityAttributes(url: s.url), content: content, pushType: nil)
        defaults?.set(Date().timeIntervalSince1970, forKey: startedKey)
        for a in current { await a.end(nil, dismissalPolicy: .immediate) }
        renewed = true
      } catch {
        // Keep the card that is up (updated below).
      }
    }
    if !renewed {
      for a in current { await a.update(content) }
    }
    await scheduleNext(s, nextAt: nextAt)
  }

  /// The next quiet notification: at the next change of the card, at least 30 minutes and at most
  /// 3 hours away. The one just delivered is cleared.
  private static func scheduleNext(_ s: CardSchedule, nextAt: Double?) async {
    let center = UNUserNotificationCenter.current()
    center.removeDeliveredNotifications(withIdentifiers: [noteId])
    let now = Date().timeIntervalSince1970
    let target = min(max((nextAt ?? .infinity) / 1000, now + 30 * 60), now + 3 * 3600)
    let note = UNMutableNotificationContent()
    note.title = s.noteTitle ?? "Vedic Patro"
    note.body = s.noteBody ?? ""
    note.interruptionLevel = .passive
    note.userInfo = ["patroCard": true]
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(60, target - now), repeats: false)
    try? await center.add(UNNotificationRequest(identifier: noteId, content: note, trigger: trigger))
  }
}

@available(iOS 17.0, *)
struct RenewPanchangaCardIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Renew Panchanga card"
  static var description = IntentDescription("Keeps Vedic Patro's Panchanga card on the Lock Screen up to date, without opening the app.")
  static var openAppWhenRun: Bool = false

  func perform() async throws -> some IntentResult {
    await PanchangaCard.renew()
    return .result()
  }
}

@available(iOS 17.0, *)
struct PatroAppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: RenewPanchangaCardIntent(),
      phrases: ["Renew Panchanga card in \(.applicationName)", "Update \(.applicationName) card"],
      shortTitle: "Renew Panchanga card",
      systemImageName: "moon.stars"
    )
  }
}
