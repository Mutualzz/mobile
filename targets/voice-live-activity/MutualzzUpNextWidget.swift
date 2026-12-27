import AppIntents
import SwiftUI
import WidgetKit

struct MutualzzUpNextWidget: Widget {
  let kind = UpNextStore.kind

  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: kind,
      intent: UpNextIntent.self,
      provider: UpNextProvider()
    ) { entry in
      UpNextWidgetView(entry: entry)
        .containerBackground(for: .widget) {
          Color(hex: entry.theme.backgroundColor) ?? Color.black.opacity(0.85)
        }
    }
    .configurationDisplayName("Up Next")
    .description("Your next events and reminders.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
  }
}

private struct UpNextEntry: TimelineEntry {
  let date: Date
  let items: [UpNextItem]?
  let showMessageText: Bool
  let theme: WidgetSnapshot.ThemeSnapshot
}

private struct UpNextProvider: AppIntentTimelineProvider {
  private static let refreshInterval: TimeInterval = 30 * 60

  func placeholder(in context: Context) -> UpNextEntry {
    UpNextEntry(date: .now, items: [], showMessageText: true, theme: WidgetSnapshot.empty.theme)
  }

  func snapshot(for configuration: UpNextIntent, in context: Context) async -> UpNextEntry {
    entry(at: .now, items: UpNextStore.cached() ?? [], configuration: configuration)
  }

  func timeline(for configuration: UpNextIntent, in context: Context) async -> Timeline<UpNextEntry> {
    let items = await UpNextStore.load()
    let now = Date.now
    let refreshDate = now.addingTimeInterval(Self.refreshInterval)

    var changeDates: Set<Date> = [now]
    for item in items ?? [] {
      let countdownStart = item.startsAt.addingTimeInterval(-60 * 60)
      for date in [countdownStart, item.startsAt, item.endsAt].compactMap({ $0 })
      where date > now {
        changeDates.insert(date)
      }
    }

    let entries = changeDates.sorted().map { date in
      entry(at: date, items: items, configuration: configuration)
    }
    return Timeline(entries: entries, policy: .after(refreshDate))
  }

  private func entry(
    at date: Date,
    items: [UpNextItem]?,
    configuration: UpNextIntent
  ) -> UpNextEntry {
    UpNextEntry(
      date: date,
      items: items?.filter { !$0.isOver(at: date) },
      showMessageText: configuration.showMessageText,
      theme: (WidgetSnapshotStore.load() ?? .empty).theme
    )
  }
}

private struct UpNextWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: UpNextEntry

  private var textColor: Color { Color(hex: entry.theme.textColor) ?? .white }
  private var mutedColor: Color { Color(hex: entry.theme.mutedTextColor) ?? .gray }
  private var accentColor: Color { Color(hex: entry.theme.accentColor) ?? .cyan }

  private var emptyText: String {
    entry.items == nil ? "Open Mutualzz to load what's next" : "Nothing coming up"
  }

  var body: some View {
    switch family {
    case .accessoryRectangular:
      lockScreen
    case .systemMedium:
      medium
    default:
      small
    }
  }

  @ViewBuilder
  private var lockScreen: some View {
    if let item = entry.items?.first {
      VStack(alignment: .leading, spacing: 1) {
        title(item)
          .font(.headline)
          .lineLimit(1)
        when(item)
          .font(.caption)
          .lineLimit(1)
        Text(item.subtitle)
          .font(.caption)
          .lineLimit(1)
          .privacySensitive()
      }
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
    if let item = entry.items?.first {
      VStack(alignment: .leading, spacing: 4) {
        icon(item)
          .font(.system(size: 20, weight: .semibold))
        Spacer(minLength: 0)
        title(item)
          .font(.system(size: 15, weight: .bold))
          .foregroundStyle(textColor)
          .lineLimit(2)
        Text(item.subtitle)
          .font(.system(size: 12))
          .foregroundStyle(mutedColor)
          .lineLimit(1)
          .privacySensitive()
        when(item)
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(accentColor)
          .lineLimit(1)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      .widgetURL(item.deepLink)
    } else {
      emptyView
    }
  }

  @ViewBuilder
  private var medium: some View {
    if let items = entry.items, !items.isEmpty {
      VStack(alignment: .leading, spacing: 8) {
        ForEach(items.prefix(3), id: \.self) { item in
          if let destination = item.deepLink {
            Link(destination: destination) {
              row(item)
            }
          }
        }
        if items.count < 3 {
          Spacer(minLength: 0)
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    } else {
      emptyView
    }
  }

  private var emptyView: some View {
    Text(emptyText)
      .font(.system(size: 13, weight: .semibold))
      .foregroundStyle(mutedColor)
      .multilineTextAlignment(.center)
  }

  private func row(_ item: UpNextItem) -> some View {
    HStack(spacing: 10) {
      icon(item)
        .font(.system(size: 16, weight: .semibold))
        .frame(width: 22)
      VStack(alignment: .leading, spacing: 0) {
        title(item)
          .font(.system(size: 14, weight: .bold))
          .foregroundStyle(textColor)
          .lineLimit(1)
        Text(item.subtitle)
          .font(.system(size: 12))
          .foregroundStyle(mutedColor)
          .lineLimit(1)
          .privacySensitive()
      }
      Spacer(minLength: 0)
      when(item)
        .font(.system(size: 12, weight: .semibold))
        .foregroundStyle(accentColor)
        .multilineTextAlignment(.trailing)
        .lineLimit(1)
        .frame(maxWidth: 100, alignment: .trailing)
    }
  }

  private func icon(_ item: UpNextItem) -> some View {
    Image(systemName: item.isEvent ? "calendar" : "bell.fill")
      .foregroundStyle(accentColor)
  }

  private func title(_ item: UpNextItem) -> some View {
    let hidden = !item.isEvent && !entry.showMessageText
    return Text(hidden ? "Reminder" : item.title)
      .privacySensitive()
  }

  private func when(_ item: UpNextItem) -> Text {
    if item.startsAt <= entry.date {
      let waitingForHost = item.channelId != nil && !item.live
      return Text(waitingForHost ? "Starting soon" : "Happening now")
    }
    if item.live {
      return Text("Happening now")
    }
    if item.startsAt.timeIntervalSince(entry.date) <= 60 * 60 {
      return Text(timerInterval: entry.date...item.startsAt, countsDown: true)
    }
    return Text(item.startsAt, style: .relative)
  }
}
