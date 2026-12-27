import Foundation
import ActivityKit

public struct VoiceChannelAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    public var title: String
    public var channelEmoji: String
    public var channelIconFileName: String
    public var channelIconRounded: Bool
    public var audioOutput: String
    public var canShareScreen: Bool
    public var sharingScreen: Bool
    public var channelName: String
    public var spaceName: String
    public var muted: Bool
    public var deafened: Bool
    public var spaceIconFileName: String
    public var participantIconFileNames: [String]
    public var participantOverflow: Int
    public var accentColor: String
    public var textColor: String
    public var mutedTextColor: String
    public var dangerColor: String
    public var backgroundColor: String

    public init(
      title: String,
      channelEmoji: String = "",
      channelIconFileName: String = "",
      channelIconRounded: Bool = false,
      audioOutput: String = "",
      canShareScreen: Bool = false,
      sharingScreen: Bool = false,
      channelName: String,
      spaceName: String,
      muted: Bool,
      deafened: Bool,
      spaceIconFileName: String,
      participantIconFileNames: [String] = [],
      participantOverflow: Int = 0,
      accentColor: String,
      textColor: String,
      mutedTextColor: String,
      dangerColor: String,
      backgroundColor: String
    ) {
      self.title = title
      self.channelEmoji = channelEmoji
      self.channelIconFileName = channelIconFileName
      self.channelIconRounded = channelIconRounded
      self.audioOutput = audioOutput
      self.canShareScreen = canShareScreen
      self.sharingScreen = sharingScreen
      self.channelName = channelName
      self.spaceName = spaceName
      self.muted = muted
      self.deafened = deafened
      self.spaceIconFileName = spaceIconFileName
      self.participantIconFileNames = participantIconFileNames
      self.participantOverflow = participantOverflow
      self.accentColor = accentColor
      self.textColor = textColor
      self.mutedTextColor = mutedTextColor
      self.dangerColor = dangerColor
      self.backgroundColor = backgroundColor
    }
  }

  public var deepLinkUrl: String

  public init(deepLinkUrl: String) {
    self.deepLinkUrl = deepLinkUrl
  }
}
