import Foundation
import WidgetKit

enum WidgetSnapshotUpdater {
  private static let appGroupId = "group.com.mutualzz.app"
  private static let snapshotKey = "mutualzz.widget.snapshot"
  private static let peopleKind = "MutualzzPinnedDm"
  private static let inboxKind = "MutualzzUnread"
  private static let spaceKind = "MutualzzPinnedSpace"

  static func reloadSpace() {
    WidgetCenter.shared.reloadTimelines(ofKind: spaceKind)
  }

  static func reloadInbox() {
    WidgetCenter.shared.reloadTimelines(ofKind: inboxKind)
  }

  static func applyDirectMessage(
    channelId: String,
    messageId: String,
    senderName: String,
    body: String
  ) {
    defer { WidgetCenter.shared.reloadTimelines(ofKind: peopleKind) }

    guard let defaults = UserDefaults(suiteName: appGroupId),
          let raw = defaults.string(forKey: snapshotKey),
          let data = raw.data(using: .utf8),
          var snapshot = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
          var chats = snapshot["dms"] as? [[String: Any]],
          let chatIndex = chats.firstIndex(where: { $0["id"] as? String == channelId })
    else { return }

    var chat = chats[chatIndex]
    guard isNewer(messageId, than: chat["lastMessageId"] as? String ?? "") else { return }

    let isGroup = chat["isGroup"] as? Bool ?? false
    chat["unread"] = true
    chat["lastMessageId"] = messageId
    chat["lastMessage"] = isGroup ? "\(senderName): \(body)" : body
    chats.remove(at: chatIndex)
    chats.insert(chat, at: 0)
    snapshot["dms"] = chats

    guard let updatedData = try? JSONSerialization.data(withJSONObject: snapshot),
          let updatedJson = String(data: updatedData, encoding: .utf8)
    else { return }
    defaults.set(updatedJson, forKey: snapshotKey)
    defaults.synchronize()
  }

  private static func isNewer(_ messageId: String, than otherId: String) -> Bool {
    if messageId.count != otherId.count { return messageId.count > otherId.count }
    return messageId > otherId
  }
}
