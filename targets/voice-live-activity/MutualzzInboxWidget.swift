import AppIntents
import SwiftUI
import WidgetKit

private let mediumItemCount = 3

struct MutualzzInboxWidget: Widget {
  let kind = InboxStore.kind

  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: kind,
      intent: InboxIntent.self,
      provider: InboxProvider()
    ) { entry in
      InboxWidgetView(entry: entry)
        .containerBackground(for: .widget) {
          Color(hex: entry.theme.backgroundColor) ?? Color.black.opacity(0.85)
        }
    }
    .configurationDisplayName("Inbox")
    .description("Your latest unread messages and mentions.")
    .supportedFamilies([
      .systemSmall,
      .systemMedium,
      .accessoryCircular,
      .accessoryRectangular,
    ])
  }
}

private struct InboxEntry: TimelineEntry {
  let date: Date
  let inbox: Inbox?
  let avatars: [String: Data]
  let showMessageText: Bool
  let theme: WidgetSnapshot.ThemeSnapshot
}

private struct InboxProvider: AppIntentTimelineProvider {
  private static let refreshInterval: TimeInterval = 30 * 60

  func placeholder(in context: Context) -> InboxEntry {
    InboxEntry(
      date: .now,
      inbox: Inbox(unreadCount: 0, items: []),
      avatars: [:],
      showMessageText: true,
      theme: WidgetSnapshot.empty.theme
    )
  }

  func snapshot(for configuration: InboxIntent, in context: Context) async -> InboxEntry {
    let inbox = InboxStore.cached() ?? Inbox(unreadCount: 0, items: [])
    return await entry(inbox: inbox, configuration: configuration, family: context.family)
  }

  func timeline(for configuration: InboxIntent, in context: Context) async -> Timeline<InboxEntry> {
    let inbox = await InboxStore.load()
    return Timeline(
      entries: [
        await entry(inbox: inbox, configuration: configuration, family: context.family)
      ],
      policy: .after(.now.addingTimeInterval(Self.refreshInterval))
    )
  }

  private func entry(
    inbox: Inbox?,
    configuration: InboxIntent,
    family: WidgetFamily
  ) async -> InboxEntry {
    let avatarCount: Int
    switch family {
    case .systemSmall: avatarCount = 1
    case .systemMedium: avatarCount = mediumItemCount
    default: avatarCount = 0
    }
    let visibleItems = Array((inbox?.items ?? []).prefix(avatarCount))

    return InboxEntry(
      date: .now,
      inbox: inbox,
      avatars: await WidgetApi.loadImages(visibleItems.compactMap(\.avatarUrl)),
      showMessageText: configuration.showMessageText,
      theme: (WidgetSnapshotStore.load() ?? .empty).theme
    )
  }
}

private struct InboxWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: InboxEntry

  private var textColor: Color { Color(hex: entry.theme.textColor) ?? .white }
  private var mutedColor: Color { Color(hex: entry.theme.mutedTextColor) ?? .gray }
  private var accentColor: Color { Color(hex: entry.theme.accentColor) ?? .cyan }

  private var items: [InboxItem] { entry.inbox?.items ?? [] }
  private var unreadCount: Int { entry.inbox?.unreadCount ?? 0 }

  private var emptyText: String {
    entry.inbox == nil ? "Open Mutualzz to load your inbox" : "You're all caught up"
  }

  var body: some View {
    switch family {
    case .accessoryCircular:
      circular
    case .accessoryRectangular:
      lockScreen
    case .systemMedium:
      medium
    default:
      small
    }
  }

  private var circular: some View {
    ZStack {
      AccessoryWidgetBackground()
      VStack(spacing: 1) {
        Text("\(min(unreadCount, 99))")
          .font(.system(size: 20, weight: .bold))
        Text("Unread")
          .font(.system(size: 8, weight: .semibold))
      }
    }
    .widgetURL(items.first?.deepLink)
  }

  @ViewBuilder
  private var lockScreen: some View {
    if let item = items.first {
      VStack(alignment: .leading, spacing: 1) {
        Text(item.authorName)
          .font(.headline)
          .lineLimit(1)
        messageText(item)
          .font(.caption)
          .lineLimit(1)
        if unreadCount > 1 {
          Text("+\(unreadCount - 1) more")
            .font(.caption)
            .lineLimit(1)
        }
      }
      .privacySensitive()
      .frame(maxWidth: .infinity, alignment: .leading)
      .widgetURL(item.deepLink)
    } else {
      Text(emptyText)
        .font(.caption)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
  }

  @ViewBuilder
  private var small: some View {
    if let item = items.first {
      VStack(alignment: .leading, spacing: 2) {
        HStack(alignment: .top) {
          avatar(item, size: 40)
          Spacer(minLength: 0)
          markReadButton(item)
        }
        Spacer(minLength: 0)
        Text(item.authorName)
          .font(.system(size: 15, weight: .bold))
          .foregroundStyle(textColor)
          .lineLimit(1)
        if let place = item.place {
          Text(place)
            .font(.system(size: 11))
            .foregroundStyle(mutedColor)
            .lineLimit(1)
        }
        messageText(item)
          .font(.system(size: 12))
          .foregroundStyle(textColor)
          .lineLimit(item.place == nil ? 2 : 1)
        if unreadCount > 1 {
          Text("+\(unreadCount - 1) more")
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(accentColor)
            .lineLimit(1)
        }
      }
      .privacySensitive()
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      .widgetURL(item.deepLink)
    } else {
      emptyView
    }
  }

  @ViewBuilder
  private var medium: some View {
    if items.isEmpty {
      emptyView
    } else {
      VStack(alignment: .leading, spacing: 8) {
        ForEach(items.prefix(mediumItemCount), id: \.self) { item in
          HStack(spacing: 8) {
            if let destination = item.deepLink {
              Link(destination: destination) {
                row(item)
              }
            }
            markReadButton(item)
          }
        }
        if items.count < mediumItemCount {
          Spacer(minLength: 0)
        }
      }
      .privacySensitive()
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }

  private var emptyView: some View {
    Text(emptyText)
      .font(.system(size: 13, weight: .semibold))
      .foregroundStyle(mutedColor)
      .multilineTextAlignment(.center)
  }

  private func row(_ item: InboxItem) -> some View {
    HStack(spacing: 8) {
      avatar(item, size: 30)
      VStack(alignment: .leading, spacing: 0) {
        HStack(spacing: 4) {
          Text(item.authorName)
            .font(.system(size: 13, weight: .bold))
            .foregroundStyle(textColor)
            .layoutPriority(1)
          if let place = item.place {
            Text(place)
              .font(.system(size: 11))
              .foregroundStyle(mutedColor)
          }
        }
        .lineLimit(1)
        messageText(item)
          .font(.system(size: 12))
          .foregroundStyle(textColor)
          .lineLimit(1)
      }
      Spacer(minLength: 0)
    }
  }

  private func messageText(_ item: InboxItem) -> Text {
    if entry.showMessageText {
      return Text(item.body)
    }
    return Text(item.isMention ? "Mentioned you" : "New message")
  }

  private func markReadButton(_ item: InboxItem) -> some View {
    Button(
      intent: MarkInboxItemReadIntent(
        channelId: item.channelId,
        messageId: item.messageId
      )
    ) {
      Image(systemName: "checkmark.circle")
        .font(.system(size: 20, weight: .semibold))
        .foregroundStyle(accentColor)
    }
    .buttonStyle(.plain)
    .accessibilityLabel("Mark as read")
  }

  private func avatar(_ item: InboxItem, size: CGFloat) -> some View {
    WidgetPicture(
      image: item.avatarUrl.flatMap { entry.avatars[$0] }.flatMap { UIImage(data: $0) },
      name: item.authorName,
      size: size,
      fallbackColor: accentColor
    )
    .clipShape(Circle())
  }
}
