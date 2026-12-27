import AppIntents
import SwiftUI
import WidgetKit

private let voiceChannelCount = 2
private let voiceAvatarCount = 4

struct MutualzzSpaceWidget: Widget {
  let kind = SpaceStore.kind

  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: kind,
      intent: PinnedSpaceIntent.self,
      provider: SpaceProvider()
    ) { entry in
      SpaceWidgetView(entry: entry)
        .containerBackground(for: .widget) {
          SpaceWidgetBackground(entry: entry)
        }
    }
    .configurationDisplayName("Space")
    .description("Mentions and who's in voice in a space you choose.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

private struct SpaceEntry: TimelineEntry {
  let date: Date
  let space: SpaceSummary?
  let images: [String: Data]
  let theme: WidgetSnapshot.ThemeSnapshot

  func image(_ address: String?) -> UIImage? {
    guard let address, let data = images[address] else { return nil }
    return UIImage(data: data)
  }

  var isVoiceCurrent: Bool {
    guard let space else { return false }
    return date < space.voiceExpiresAt
  }

  var showsVoice: Bool {
    isVoiceCurrent && (space?.voiceMemberCount ?? 0) > 0
  }
}

private struct SpaceProvider: AppIntentTimelineProvider {
  private static let refreshInterval: TimeInterval = 30 * 60

  func placeholder(in context: Context) -> SpaceEntry {
    SpaceEntry(date: .now, space: nil, images: [:], theme: WidgetSnapshot.empty.theme)
  }

  func snapshot(for configuration: PinnedSpaceIntent, in context: Context) async -> SpaceEntry {
    let space = spaceId(for: configuration).flatMap { SpaceStore.cached(spaceId: $0) }
    return await entries(for: space, family: context.family)[0]
  }

  func timeline(for configuration: PinnedSpaceIntent, in context: Context) async -> Timeline<SpaceEntry> {
    var space: SpaceSummary?
    if let spaceId = spaceId(for: configuration) {
      space = await SpaceStore.load(spaceId: spaceId)
    }
    return Timeline(
      entries: await entries(for: space, family: context.family),
      policy: .after(.now.addingTimeInterval(Self.refreshInterval))
    )
  }

  private func spaceId(for configuration: PinnedSpaceIntent) -> String? {
    configuration.space?.id ?? WidgetSnapshotStore.load()?.spaces.first?.id
  }

  private func entries(for space: SpaceSummary?, family: WidgetFamily) async -> [SpaceEntry] {
    var addresses = [space?.iconUrl, space?.bannerUrl]
    if family == .systemMedium {
      let shownChannels = (space?.voiceChannels ?? []).prefix(voiceChannelCount)
      addresses += shownChannels.map(\.iconUrl)
      addresses += shownChannels
        .flatMap { $0.members.prefix(voiceAvatarCount) }
        .map(\.avatarUrl)
    }
    let images = await WidgetApi.loadImages(addresses.compactMap { $0 })
    let theme = (WidgetSnapshotStore.load() ?? .empty).theme
    let now = Date.now

    var dates = [now]
    if let space, space.voiceExpiresAt > now {
      dates.append(space.voiceExpiresAt)
    }
    return dates.map { date in
      SpaceEntry(date: date, space: space, images: images, theme: theme)
    }
  }
}

private struct SpaceWidgetBackground: View {
  let entry: SpaceEntry

  private var themeColor: Color {
    Color(hex: entry.theme.backgroundColor) ?? .black
  }

  var body: some View {
    ZStack {
      themeColor
      if let banner = entry.image(entry.space?.bannerUrl) {
        Color.clear
          .overlay {
            Image(uiImage: banner)
              .resizable()
              .aspectRatio(contentMode: .fill)
          }
          .clipped()
      } else if let bannerColor = entry.space?.bannerColor.flatMap({ Color(hex: $0) }) {
        bannerColor
      }
      themeColor.opacity(0.75)
    }
  }
}

private struct SpaceWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: SpaceEntry

  private var textColor: Color { Color(hex: entry.theme.textColor) ?? .white }
  private var mutedColor: Color { Color(hex: entry.theme.mutedTextColor) ?? .gray }
  private var accentColor: Color { Color(hex: entry.theme.accentColor) ?? .cyan }
  private var dangerColor: Color { Color(hex: entry.theme.dangerColor) ?? .red }

  var body: some View {
    if let space = entry.space {
      Group {
        if family == .systemMedium {
          HStack(alignment: .top, spacing: 14) {
            overview(space)
            voice(space)
          }
        } else {
          overview(space)
        }
      }
      .privacySensitive()
      .widgetURL(space.deepLink)
    } else {
      Text("Open Mutualzz to load your space")
        .font(.system(size: 13, weight: .semibold))
        .foregroundStyle(mutedColor)
        .multilineTextAlignment(.center)
    }
  }

  private func overview(_ space: SpaceSummary) -> some View {
    VStack(alignment: .leading, spacing: 4) {
      icon(space)
      Spacer(minLength: 0)
      Text(space.name)
        .font(.system(size: 15, weight: .bold))
        .foregroundStyle(textColor)
        .lineLimit(2)
      status(space)
        .font(.system(size: 12, weight: .semibold))
        .lineLimit(1)
      if family == .systemSmall, entry.showsVoice {
        Label("\(space.voiceMemberCount) in voice", systemImage: "speaker.wave.2.fill")
          .font(.system(size: 12))
          .foregroundStyle(mutedColor)
          .lineLimit(1)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }

  private func status(_ space: SpaceSummary) -> Text {
    if space.mentionCount > 0 {
      return Text("\(space.mentionCount) mention\(space.mentionCount == 1 ? "" : "s")")
        .foregroundColor(dangerColor)
    }
    if space.unreadCount > 0 {
      return Text("\(space.unreadCount) unread")
        .foregroundColor(accentColor)
    }
    return Text("All caught up")
      .foregroundColor(mutedColor)
  }

  private func voice(_ space: SpaceSummary) -> some View {
    VStack(alignment: .leading, spacing: 8) {
      if entry.showsVoice {
        ForEach(space.voiceChannels.prefix(voiceChannelCount), id: \.id) { channel in
          voiceChannel(channel)
        }
        if space.voiceChannels.count > voiceChannelCount {
          Text("\(space.voiceMemberCount) in voice")
            .font(.system(size: 11))
            .foregroundStyle(mutedColor)
        }
      } else {
        Text(entry.isVoiceCurrent ? "Nobody in voice" : "Open Mutualzz to see who's in voice")
          .font(.system(size: 12))
          .foregroundStyle(mutedColor)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }

  private func voiceChannel(_ channel: SpaceSummary.VoiceChannel) -> some View {
    let shownMembers = Array(channel.members.prefix(voiceAvatarCount))
    let hiddenCount = channel.memberCount - shownMembers.count

    return VStack(alignment: .leading, spacing: 4) {
      HStack(spacing: 4) {
        channelIcon(channel)
        Text(channel.name)
          .lineLimit(1)
      }
      .font(.system(size: 12, weight: .semibold))
      .foregroundStyle(textColor)
      HStack(spacing: 4) {
        ForEach(Array(shownMembers.enumerated()), id: \.offset) { _, member in
          picture(entry.image(member.avatarUrl), name: member.name, size: 22)
            .clipShape(Circle())
        }
        if hiddenCount > 0 {
          Text("+\(hiddenCount)")
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(mutedColor)
        }
      }
    }
  }

  @ViewBuilder
  private func channelIcon(_ channel: SpaceSummary.VoiceChannel) -> some View {
    if let emoji = channel.iconEmoji {
      Text(emoji)
    } else if let image = entry.image(channel.iconUrl) {
      Image(uiImage: image)
        .resizable()
        .keepsFullColor()
        .aspectRatio(contentMode: .fit)
        .frame(width: 14, height: 14)
        .clipShape(RoundedRectangle(cornerRadius: channel.iconRounded == true ? 7 : 3.5))
    } else {
      Image(systemName: "speaker.wave.2.fill")
    }
  }

  private func icon(_ space: SpaceSummary) -> some View {
    picture(entry.image(space.iconUrl), name: space.name, size: 40)
      .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
  }

  private func picture(_ image: UIImage?, name: String, size: CGFloat) -> some View {
    WidgetPicture(image: image, name: name, size: size, fallbackColor: accentColor)
      .accessibilityLabel(name)
  }
}
