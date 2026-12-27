import ActivityKit
import WidgetKit
import SwiftUI
import AppIntents

struct VoiceChannelLiveActivityWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: VoiceChannelAttributes.self) { context in
      VoiceChannelBannerView(state: context.state)
        .activityBackgroundTint(
          Color(hex: context.state.backgroundColor) ?? Color.black.opacity(0.85)
        )
        .activitySystemActionForegroundColor(
          Color(hex: context.state.textColor) ?? .white
        )
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          VoiceActivityContent(state: context.state, palette: .island)
            .padding(.horizontal, 4)
        }
      } compactLeading: {
        VoiceChannelSpaceIcon(state: context.state, size: 24)
      } compactTrailing: {
        VoiceStatusIcon(state: context.state)
      } minimal: {
        VoiceChannelSpaceIcon(state: context.state, size: 22)
      }
      .widgetURL(URL(string: context.attributes.deepLinkUrl))
      .keylineTint(Color(hex: context.state.accentColor) ?? .purple)
    }
  }
}

private struct VoiceActivityPalette {
  let foreground: Color
  let background: Color
  let danger: Color

  static let island = VoiceActivityPalette(
    foreground: .white,
    background: .black,
    danger: Color(red: 0.8, green: 0.27, blue: 0.27)
  )

  static func themed(_ state: VoiceChannelAttributes.ContentState) -> VoiceActivityPalette {
    VoiceActivityPalette(
      foreground: Color(hex: state.textColor) ?? .white,
      background: Color(hex: state.backgroundColor) ?? .black,
      danger: Color(hex: state.dangerColor) ?? .red
    )
  }
}

@available(iOS 16.2, *)
private struct VoiceChannelBannerView: View {
  let state: VoiceChannelAttributes.ContentState

  var body: some View {
    VoiceActivityContent(state: state, palette: .themed(state))
      .padding(14)
  }
}

@available(iOS 16.2, *)
private struct VoiceActivityContent: View {
  let state: VoiceChannelAttributes.ContentState
  let palette: VoiceActivityPalette

  var body: some View {
    VStack(spacing: 12) {
      HStack(spacing: 10) {
        VoiceChannelSpaceIcon(state: state, size: 40)
        VoiceChannelTitle(state: state, color: palette.foreground)
          .frame(maxWidth: .infinity, alignment: .leading)
        VoiceParticipantAvatarStack(state: state, size: 28, maxVisible: 3)
          .layoutPriority(1)
      }
      VoiceActivityControls(state: state, palette: palette)
    }
  }
}

@available(iOS 16.2, *)
private struct VoiceChannelTitle: View {
  let state: VoiceChannelAttributes.ContentState
  let color: Color

  var body: some View {
    HStack(spacing: 5) {
      if !state.channelEmoji.isEmpty {
        Text(state.channelEmoji)
          .font(.system(size: 16))
      } else if let icon = VoiceLiveActivityBridge.loadIcon(fileName: state.channelIconFileName) {
        Image(uiImage: icon)
          .resizable()
          .aspectRatio(contentMode: .fit)
          .frame(width: 20, height: 20)
          .clipShape(RoundedRectangle(cornerRadius: state.channelIconRounded ? 10 : 0))
      }
      Text(state.title)
        .font(.system(size: 17, weight: .semibold))
        .foregroundStyle(color)
        .lineLimit(1)
        .truncationMode(.tail)
    }
  }
}

@available(iOS 16.2, *)
private struct VoiceActivityControls: View {
  let state: VoiceChannelAttributes.ContentState
  let palette: VoiceActivityPalette

  private var isMuted: Bool { state.muted || state.deafened }

  private var outputLabel: String {
    switch state.audioOutput {
    case "bluetooth", "headset": return "Audio output, headset"
    case "phone": return "Audio output, phone"
    default: return "Audio output, speaker"
    }
  }

  @ViewBuilder
  private var outputIcon: some View {
    if state.audioOutput == "bluetooth" {
      HStack(spacing: 1) {
        Image(systemName: "speaker.fill")
        BluetoothRune()
          .stroke(style: StrokeStyle(lineWidth: 1.8, lineCap: .round, lineJoin: .round))
          .frame(width: 8, height: 15)
      }
    } else if state.audioOutput == "headset" {
      Image(systemName: "headphones")
    } else {
      Image(systemName: "speaker.wave.2.fill")
    }
  }

  var body: some View {
    HStack(spacing: 0) {
      Button(intent: VoiceMuteIntent()) {
        circle(isOn: isMuted, onColor: palette.danger) {
          Image(systemName: micSymbol(state: state))
        }
      }
      .buttonStyle(.plain)
      .accessibilityLabel(isMuted ? "Unmute" : "Mute")

      Spacer(minLength: 4)

      Button(intent: VoiceDeafenIntent()) {
        circle(isOn: state.deafened, onColor: palette.danger) {
          HeadphonesIcon(
            deafened: state.deafened,
            color: state.deafened ? palette.danger : palette.foreground,
            size: 19
          )
        }
      }
      .buttonStyle(.plain)
      .accessibilityLabel(state.deafened ? "Undeafen" : "Deafen")

      if !state.audioOutput.isEmpty {
        Spacer(minLength: 4)
        Button(intent: VoiceSpeakerIntent()) {
          circle(isOn: state.audioOutput != "phone", onColor: palette.background) {
            outputIcon
          }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(outputLabel)
      }

      if state.sharingScreen {
        Spacer(minLength: 4)
        Button(intent: VoiceStopScreenShareIntent()) {
          circle(isOn: true, onColor: palette.background) {
            Image(systemName: "iphone.and.arrow.forward")
          }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Stop sharing your screen")
      } else if state.canShareScreen {
        Spacer(minLength: 4)
        Button(intent: VoiceStartScreenShareIntent()) {
          circle(isOn: false, onColor: palette.background) {
            Image(systemName: "iphone.and.arrow.forward")
          }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Share your screen")
      }

      Spacer(minLength: 4)

      Button(intent: VoiceDisconnectIntent()) {
        Image(systemName: "phone.down.fill")
          .font(.system(size: 18, weight: .semibold))
          .foregroundStyle(.white)
          .frame(width: controlDiameter, height: controlDiameter)
          .background(Circle().fill(palette.danger))
      }
      .buttonStyle(.plain)
      .accessibilityLabel("Leave voice")
    }
  }

  private func circle<Icon: View>(
    isOn: Bool,
    onColor: Color,
    @ViewBuilder icon: () -> Icon
  ) -> some View {
    icon()
      .font(.system(size: 18, weight: .semibold))
      .foregroundStyle(isOn ? onColor : palette.foreground)
      .frame(width: controlDiameter, height: controlDiameter)
      .background(
        Circle().fill(isOn ? palette.foreground : palette.foreground.opacity(0.13))
      )
  }
}

private let controlDiameter: CGFloat = 46

private struct BluetoothRune: Shape {
  func path(in rect: CGRect) -> Path {
    let upper = rect.minY + rect.height * 0.27
    let lower = rect.minY + rect.height * 0.73
    var path = Path()
    path.move(to: CGPoint(x: rect.minX, y: upper))
    path.addLine(to: CGPoint(x: rect.maxX, y: lower))
    path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
    path.addLine(to: CGPoint(x: rect.midX, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX, y: upper))
    path.addLine(to: CGPoint(x: rect.minX, y: lower))
    return path
  }
}

@available(iOS 16.2, *)
private struct VoiceStatusIcon: View {
  let state: VoiceChannelAttributes.ContentState

  var body: some View {
    if state.deafened {
      HeadphonesIcon(deafened: true, color: VoiceActivityPalette.island.danger, size: 15)
    } else {
      Image(systemName: micSymbol(state: state))
        .font(.system(size: 16, weight: .semibold))
        .foregroundStyle(state.muted ? VoiceActivityPalette.island.danger : .white)
    }
  }
}

@available(iOS 16.2, *)
private struct VoiceParticipantAvatarStack: View {
  let state: VoiceChannelAttributes.ContentState
  let size: CGFloat
  let maxVisible: Int

  private var icons: [String] {
    Array(state.participantIconFileNames.prefix(maxVisible))
  }

  private var overlap: CGFloat { size * 0.34 }

  var body: some View {
    if icons.isEmpty && state.participantOverflow <= 0 {
      EmptyView()
    } else {
      HStack(spacing: -overlap) {
        ForEach(Array(icons.enumerated()), id: \.offset) { index, fileName in
          VoiceParticipantAvatar(
            fileName: fileName,
            accent: Color(hex: state.accentColor) ?? .cyan,
            size: size
          )
          .zIndex(Double(icons.count - index))
        }

        if state.participantOverflow > 0 {
          ZStack {
            Circle()
              .fill(Color(hex: state.backgroundColor) ?? Color.black.opacity(0.85))
            Circle()
              .strokeBorder(Color.black.opacity(0.35), lineWidth: 1)
            Text("+\(min(state.participantOverflow, 99))")
              .font(.system(size: size * 0.34, weight: .bold))
              .foregroundStyle(Color(hex: state.textColor) ?? .white)
          }
          .frame(width: size, height: size)
          .zIndex(0)
        }
      }
    }
  }
}

@available(iOS 16.2, *)
private struct VoiceParticipantAvatar: View {
  let fileName: String
  let accent: Color
  let size: CGFloat

  var body: some View {
    Group {
      if let image = VoiceLiveActivityBridge.loadIcon(fileName: fileName) {
        Image(uiImage: image)
          .resizable()
          .aspectRatio(contentMode: .fill)
      } else {
        Circle()
          .fill(accent.opacity(0.85))
      }
    }
    .frame(width: size, height: size)
    .clipShape(Circle())
    .overlay(
      Circle()
        .strokeBorder(Color.black.opacity(0.45), lineWidth: 1.5)
    )
  }
}

@available(iOS 16.2, *)
private struct VoiceChannelSpaceIcon: View {
  let state: VoiceChannelAttributes.ContentState
  let size: CGFloat

  private var monogram: String {
    let name = state.spaceName.trimmingCharacters(in: .whitespacesAndNewlines)
    if let first = name.first {
      return String(first).uppercased()
    }
    return "#"
  }

  var body: some View {
    Group {
      if let image = VoiceLiveActivityBridge.loadIcon(fileName: state.spaceIconFileName) {
        Image(uiImage: image)
          .resizable()
          .aspectRatio(contentMode: .fill)
      } else {
        ZStack {
          Circle()
            .fill(Color(hex: state.accentColor) ?? .cyan)
          Text(monogram)
            .font(.system(size: size * 0.45, weight: .bold))
            .foregroundStyle(.white)
        }
      }
    }
    .frame(width: size, height: size)
    .clipShape(Circle())
  }
}

@available(iOS 16.2, *)
private struct HeadphonesIcon: View {
  let deafened: Bool
  let color: Color
  let size: CGFloat

  var body: some View {
    Image(systemName: "headphones")
      .font(.system(size: size, weight: .semibold))
      .foregroundStyle(color)
      .overlay {
        if deafened {
          Capsule()
            .fill(color)
            .frame(width: size * 1.15, height: max(2, size * 0.12))
            .rotationEffect(.degrees(-45))
        }
      }
  }
}

@available(iOS 16.2, *)
private func micSymbol(state: VoiceChannelAttributes.ContentState) -> String {
  state.muted || state.deafened ? "mic.slash.fill" : "mic.fill"
}
