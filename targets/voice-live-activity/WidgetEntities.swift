import AppIntents
import Foundation
import WidgetKit

@available(iOS 17.0, *)
struct SpaceEntity: AppEntity {
  static var typeDisplayRepresentation = TypeDisplayRepresentation(name: "Space")
  static var defaultQuery = SpaceEntityQuery()

  var id: String
  var name: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(name)")
  }
}

@available(iOS 17.0, *)
struct SpaceEntityQuery: EntityQuery {
  func entities(for identifiers: [SpaceEntity.ID]) async throws -> [SpaceEntity] {
    try await suggestedEntities().filter { identifiers.contains($0.id) }
  }

  func suggestedEntities() async throws -> [SpaceEntity] {
    (WidgetSnapshotStore.load()?.spaces ?? []).map {
      SpaceEntity(id: $0.id, name: $0.name)
    }
  }
}

@available(iOS 17.0, *)
struct DmEntity: AppEntity {
  static var typeDisplayRepresentation = TypeDisplayRepresentation(name: "Direct Message")
  static var defaultQuery = DmEntityQuery()

  var id: String
  var name: String
  var unread: Bool
  var mentionCount: Int
  var deepLink: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(name)")
  }
}

@available(iOS 17.0, *)
struct DmEntityQuery: EntityQuery {
  func entities(for identifiers: [DmEntity.ID]) async throws -> [DmEntity] {
    let dms = WidgetSnapshotStore.load()?.dms ?? []
    return dms
      .filter { identifiers.contains($0.id) }
      .map {
        DmEntity(
          id: $0.id,
          name: $0.name,
          unread: $0.unread,
          mentionCount: $0.mentionCount,
          deepLink: $0.deepLink
        )
      }
  }

  func suggestedEntities() async throws -> [DmEntity] {
    Array((WidgetSnapshotStore.load()?.dms ?? []).prefix(20)).map {
      DmEntity(
        id: $0.id,
        name: $0.name,
        unread: $0.unread,
        mentionCount: $0.mentionCount,
        deepLink: $0.deepLink
      )
    }
  }
}

@available(iOS 17.0, *)
struct PinnedSpaceIntent: WidgetConfigurationIntent {
  static var title: LocalizedStringResource = "Space"
  static var description = IntentDescription("Choose the space to show")

  @Parameter(title: "Space")
  var space: SpaceEntity?
}

@available(iOS 17.0, *)
struct PinnedDmIntent: WidgetConfigurationIntent {
  static var title: LocalizedStringResource = "People"
  static var description = IntentDescription("Choose the chats to show")

  @Parameter(title: "First Chat")
  var dm: DmEntity?

  @Parameter(title: "Second Chat (Medium)")
  var secondDm: DmEntity?

  @Parameter(title: "Third Chat (Medium)")
  var thirdDm: DmEntity?

  @Parameter(title: "Fourth Chat (Medium)")
  var fourthDm: DmEntity?

  @Parameter(title: "Show Message Text", default: true)
  var showMessageText: Bool
}

@available(iOS 17.0, *)
struct UpNextIntent: WidgetConfigurationIntent {
  static var title: LocalizedStringResource = "Up Next"
  static var description = IntentDescription("Your upcoming events and reminders")

  @Parameter(title: "Show Message Text", default: true)
  var showMessageText: Bool
}

@available(iOS 17.0, *)
struct InboxIntent: WidgetConfigurationIntent {
  static var title: LocalizedStringResource = "Inbox"
  static var description = IntentDescription("Your unread messages and mentions")

  @Parameter(title: "Show Message Text", default: true)
  var showMessageText: Bool
}

@available(iOS 17.0, *)
struct MarkInboxItemReadIntent: AppIntent {
  static var title: LocalizedStringResource = "Mark as Read"
  static var openAppWhenRun = false
  static var isDiscoverable = false

  @Parameter(title: "Channel")
  var channelId: String

  @Parameter(title: "Message")
  var messageId: String

  init() {}

  init(channelId: String, messageId: String) {
    self.channelId = channelId
    self.messageId = messageId
  }

  func perform() async throws -> some IntentResult {
    await InboxStore.markRead(channelId: channelId, messageId: messageId)
    return .result()
  }
}

@available(iOS 17.0, *)
struct MarkTopUnreadIntent: AppIntent {
  static var title: LocalizedStringResource = "Mark Top Unread as Read"
  static var description = IntentDescription("Mark the latest unread Mutualzz conversation as read")
  static var openAppWhenRun = false
  static var isDiscoverable = true

  func perform() async throws -> some IntentResult {
    guard let item = await InboxStore.load()?.items.first else { return .result() }
    await InboxStore.markRead(channelId: item.channelId, messageId: item.messageId)
    WidgetCenter.shared.reloadTimelines(ofKind: InboxStore.kind)
    return .result()
  }
}

@available(iOS 17.0, *)
struct OpenTopUnreadIntent: AppIntent {
  static var title: LocalizedStringResource = "Open Top Unread"
  static var description = IntentDescription("Open the top unread Mutualzz channel")
  static var openAppWhenRun = true
  static var isDiscoverable = true

  func perform() async throws -> some IntentResult {
    WidgetSnapshotStore.postWidgetAction("openTopUnread")
    return .result()
  }
}
