import AppIntents
import SwiftUI
import WidgetKit

struct MutualzzPeopleWidget: Widget {
  let kind = WidgetSnapshotStore.pinnedDmKind

  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: kind,
      intent: PinnedDmIntent.self,
      provider: PeopleProvider()
    ) { entry in
      PeopleWidgetView(entry: entry)
        .containerBackground(for: .widget) {
          Color(hex: entry.theme.backgroundColor) ?? Color.black.opacity(0.85)
        }
    }
    .configurationDisplayName("People")
    .description("Your favorite chats and their latest messages.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

private let refreshInterval: TimeInterval = 30 * 60

private struct PeopleEntry: TimelineEntry {
  let date: Date
  let chats: [WidgetSnapshot.DmSnapshot]
  let avatars: [String: Data]
  let showMessageText: Bool
  let theme: WidgetSnapshot.ThemeSnapshot
}

private struct PeopleProvider: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> PeopleEntry {
    PeopleEntry(
      date: .now,
      chats: [],
      avatars: [:],
      showMessageText: true,
      theme: WidgetSnapshot.empty.theme
    )
  }

  func snapshot(for configuration: PinnedDmIntent, in context: Context) async -> PeopleEntry {
    await entry(for: configuration, family: context.family)
  }

  func timeline(for configuration: PinnedDmIntent, in context: Context) async -> Timeline<PeopleEntry> {
    Timeline(
      entries: [await entry(for: configuration, family: context.family)],
      policy: .after(.now.addingTimeInterval(refreshInterval))
    )
  }

  private func entry(for configuration: PinnedDmIntent, family: WidgetFamily) async -> PeopleEntry {
    let snapshot = WidgetSnapshotStore.load() ?? .empty
    let limit = family == .systemSmall ? 1 : 4
    let selectedChats: [DmEntity] = [
      configuration.dm,
      configuration.secondDm,
      configuration.thirdDm,
      configuration.fourthDm,
    ].compactMap { $0 }

    var chats: [WidgetSnapshot.DmSnapshot] = []
    for selected in selectedChats where !chats.contains(where: { $0.id == selected.id }) {
      let latest = snapshot.dms.first(where: { $0.id == selected.id })
      chats.append(
        latest
          ?? WidgetSnapshot.DmSnapshot(
            id: selected.id,
            name: selected.name,
            unread: false,
            mentionCount: 0,
            deepLink: selected.deepLink
          )
      )
    }
    if selectedChats.isEmpty {
      chats = snapshot.dms
    }
    chats = Array(chats.prefix(limit))

    var avatarUrls: [String: String] = [:]
    let latestChats = await PeopleStore.load(
      ids: selectedChats.isEmpty ? [] : chats.map(\.id)
    )
    if let latestChats {
      if selectedChats.isEmpty {
        chats = latestChats.prefix(limit).map { latest in
          merge(latest, into: snapshot.dms.first(where: { $0.id == latest.id }))
        }
      } else {
        chats = chats.map { chat in
          guard let latest = latestChats.first(where: { $0.id == chat.id }) else { return chat }
          return merge(latest, into: chat)
        }
      }
      for latest in latestChats {
        avatarUrls[latest.id] = latest.avatarUrl
      }
    }

    let images = await WidgetApi.loadImages(Array(avatarUrls.values))
    var avatars: [String: Data] = [:]
    for (chatId, address) in avatarUrls {
      avatars[chatId] = images[address]
    }

    return PeopleEntry(
      date: .now,
      chats: chats,
      avatars: avatars,
      showMessageText: configuration.showMessageText,
      theme: snapshot.theme
    )
  }

  private func merge(
    _ latest: PersonChat,
    into saved: WidgetSnapshot.DmSnapshot?
  ) -> WidgetSnapshot.DmSnapshot {
    var chat = saved
      ?? WidgetSnapshot.DmSnapshot(
        id: latest.id,
        name: latest.name,
        unread: latest.unread,
        mentionCount: 0,
        deepLink: "com.mutualzz.app:///widget?channelId=\(latest.id)"
      )
    let wasReadHere =
      saved?.unread == false && latest.lastMessageId != nil
      && saved?.lastMessageId == latest.lastMessageId
    chat.name = latest.name
    chat.unread = latest.unread && !wasReadHere
    chat.lastMessageId = latest.lastMessageId
    chat.lastMessage = latest.lastMessage
    return chat
  }
}

private struct PeopleWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: PeopleEntry

  private var textColor: Color { Color(hex: entry.theme.textColor) ?? .white }
  private var mutedColor: Color { Color(hex: entry.theme.mutedTextColor) ?? .gray }

  var body: some View {
    if entry.chats.isEmpty {
      Text("Open Mutualzz to load your chats")
        .font(.system(size: 13, weight: .semibold))
        .foregroundStyle(mutedColor)
        .multilineTextAlignment(.center)
    } else if family == .systemSmall {
      smallChat(entry.chats[0])
        .widgetURL(URL(string: entry.chats[0].deepLink))
    } else {
      VStack(alignment: .leading, spacing: 6) {
        ForEach(entry.chats, id: \.id) { chat in
          if let destination = URL(string: chat.deepLink) {
            Link(destination: destination) {
              chatRow(chat)
            }
          }
        }
        if entry.chats.count < 4 {
          Spacer(minLength: 0)
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }

  private func smallChat(_ chat: WidgetSnapshot.DmSnapshot) -> some View {
    VStack(alignment: .leading, spacing: 4) {
      PeopleAvatar(chat: chat, imageData: entry.avatars[chat.id], theme: entry.theme, size: 44)
      Spacer(minLength: 0)
      Text(chat.name)
        .font(.system(size: 15, weight: .bold))
        .foregroundStyle(textColor)
        .lineLimit(1)
      statusText(chat)
        .lineLimit(2)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }

  private func chatRow(_ chat: WidgetSnapshot.DmSnapshot) -> some View {
    HStack(spacing: 8) {
      PeopleAvatar(chat: chat, imageData: entry.avatars[chat.id], theme: entry.theme, size: 28)
      VStack(alignment: .leading, spacing: 0) {
        Text(chat.name)
          .font(.system(size: 13, weight: .bold))
          .foregroundStyle(textColor)
          .lineLimit(1)
        statusText(chat)
          .lineLimit(1)
      }
      Spacer(minLength: 0)
    }
  }

  private func statusText(_ chat: WidgetSnapshot.DmSnapshot) -> some View {
    let message = entry.showMessageText ? (chat.lastMessage ?? "") : ""
    let fallback = chat.unread ? "New message" : "No new messages"
    return Text(message.isEmpty ? fallback : message)
      .font(.system(size: 12, weight: chat.unread ? .semibold : .regular))
      .foregroundStyle(chat.unread ? textColor : mutedColor)
      .privacySensitive()
  }
}

private struct PeopleAvatar: View {
  let chat: WidgetSnapshot.DmSnapshot
  let imageData: Data?
  let theme: WidgetSnapshot.ThemeSnapshot
  let size: CGFloat

  private var accentColor: Color { Color(hex: theme.accentColor) ?? .cyan }

  var body: some View {
    avatar
      .clipShape(Circle())
      .overlay(alignment: .topTrailing) {
        if chat.unread {
          Circle()
            .fill(Color(hex: theme.dangerColor) ?? .red)
            .frame(width: size * 0.3, height: size * 0.3)
        }
      }
  }

  private var avatar: some View {
    WidgetPicture(
      image: imageData.flatMap { UIImage(data: $0) }
        ?? VoiceLiveActivityBridge.loadIcon(fileName: chat.avatarFile ?? ""),
      name: chat.name,
      size: size,
      fallbackColor: accentColor
    )
  }
}
