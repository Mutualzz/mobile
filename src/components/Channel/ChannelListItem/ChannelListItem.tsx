import { useVoiceSheet } from "@components/Voice/VoiceSheetPage";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { IconButton } from "@components/IconButton";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { Paper } from "@components/Paper";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { VoiceChannelMemberRow } from "@components/Channel/VoiceChannelMemberRow";
import {
  CaretRightIcon,
  LockIcon,
  LockSimpleIcon,
  PlusIcon,
} from "phosphor-react-native";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useAppStore } from "@hooks/useStores";
import { getChannelOccupiedAt } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import {
  Box,
  type PaperProps,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { type Channel } from "@stores/objects/Channel";
import { type Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";

const CHANNEL_ICON_SIZE = 16;

interface Props extends PaperProps {
  space: Space;
  channel: Channel;
  isCategory: boolean;
  active: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: (channelId: string) => void;
  onCreateInCategory?: () => void;
  onLongPress?: () => void;
  canManageChannels?: boolean;
}

export const ChannelListItem = observer(
  ({
    channel,
    isCategory,
    active,
    isCollapsed,
    space,
    onToggleCollapse,
    onCreateInCategory,
    onLongPress,
    canManageChannels = false,
    ...props
  }: Props) => {
    const { t } = useTranslation("common");
    const { t: tChat } = useTranslation("chat");
    const { theme } = useTheme();
    const { navigate } = useAppNavigation();
    const app = useAppStore();
    const openVoiceSheet = useVoiceSheet();

    const isVoice = channel.type === ChannelType.Voice;
    const readState = app.readStates.get(channel.id);
    const isUnread = readState?.isUnread ?? false;
    const mentionCount = readState?.displayMentionCount ?? 0;
    const isChannelNotificationMuted =
      readState?.isChannelNotificationMuted ?? false;

    const voiceStates = isVoice
      ? app.voiceStates.getAllByChannel(channel.id)
      : [];
    const channelElapsed = useElapsedClock(getChannelOccupiedAt(voiceStates));
    const isActiveVoiceChannel =
      isVoice && app.voice.currentChannelId === channel.id;
    const canConnect =
      isVoice && !!space.members.me?.canConnectToVoice(channel);
    const isDisabled = isVoice && !canConnect;

    const handlePress = () => {
      if (isDisabled) return;

      if (isCategory) {
        onToggleCollapse?.(channel.id);
        return;
      }

      Keyboard.dismiss();

      if (isVoice) {
        openVoiceSheet(channel.id);
        return;
      }

      app.setChatPanel("spaces", "chat");
      app.channels.setActive(channel.id);
      app.channels.setMostRecentChannelForSpace(space.id, channel.id);

      if (channel.isTextChannel || channel.isForum) {
        navigate(`/spaces/channel/${channel.id}`);
      }
    };

    const plainName = markdownToPlainText(channel.name);
    const accessibilityLabel = isCategory
      ? plainName || undefined
      : [
          plainName,
          channelElapsed
            ? tChat("voice.channelOccupied", { time: channelElapsed })
            : null,
          mentionCount > 0
            ? tChat("a11y.mentionsCount", { value: mentionCount })
            : isUnread
              ? tChat("a11y.unread")
              : null,
          isChannelNotificationMuted ? tChat("voice.controls.muted") : null,
        ]
          .filter(Boolean)
          .join(", ");

    const secondaryColor = theme.typography.colors.secondary;

    const renderLeadingIcon = () => {
      if (isDisabled)
        return (
          <LockIcon
            size={CHANNEL_ICON_SIZE}
            weight="fill"
            color={secondaryColor}
          />
        );

      if (channel.iconUrl)
        return (
          <Image
            source={{ uri: channel.iconUrl }}
            style={[
              styles.customIcon,
              {
                borderRadius: channel.flags.has("RoundedIcon")
                  ? CHANNEL_ICON_SIZE / 2
                  : 4,
              },
            ]}
            contentFit="cover"
          />
        );

      return (
        <ChannelIcon type={channel.type} voiceActive={isActiveVoiceChannel} />
      );
    };

    return (
      <View
        style={{
          marginLeft: isCategory ? 2 : channel.parent ? 14 : 8,
          marginRight: isCategory ? 12 : 16,
          marginTop: isCategory ? 6 : 1,
          marginBottom: 1,
          borderLeftWidth:
            isActiveVoiceChannel && voiceStates.length > 0 ? 2 : 0,
          borderLeftColor: theme.colors.success,
          borderTopLeftRadius: 6,
          borderBottomLeftRadius: 6,
          opacity: isDisabled ? 0.5 : 1,
        }}
      >
        <Pressable
          onPress={handlePress}
          onLongPress={onLongPress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{
            selected: active,
            disabled: isDisabled,
            expanded: isCategory ? !isCollapsed : undefined,
          }}
        >
          <Paper
            style={{
              paddingHorizontal: 8,
              paddingVertical: isCategory ? 4 : 6,
              borderRadius: 6,
              alignItems: "center",
              justifyContent: "space-between",
              flexDirection: "row",
              minHeight: isCategory ? 28 : 34,
              opacity:
                !isCategory && isChannelNotificationMuted && !active ? 0.4 : 1,
            }}
            key={channel.id}
            variant={active ? "soft" : "plain"}
            surfaceRole={
              active && theme.backgroundImageUrl ? "card" : undefined
            }
            {...props}
            color={active ? theme.typography.colors.primary : props.color}
            elevation={0}
          >
            <Box
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: isCategory ? 4 : 6,
                flex: 1,
                minWidth: 0,
              }}
            >
              {!isCategory && renderLeadingIcon()}
              <MarkdownRenderer
                role="label"
                level={isCategory ? "label-xs" : "label-sm"}
                textColor="secondary"
                textStyle={{
                  fontWeight: isCategory
                    ? "400"
                    : isUnread || active
                      ? "700"
                      : "600",
                  letterSpacing: isCategory ? 0.5 : 0,
                }}
                value={channel.name ?? ""}
                spaceId={space.id}
              />
              {channel.isNsfwLocked && (
                <LockSimpleIcon
                  size={12}
                  weight="fill"
                  color={secondaryColor}
                />
              )}
              {isCategory && (
                <CaretRightIcon
                  size={12}
                  color={secondaryColor}
                  weight="bold"
                  style={{
                    transform: [{ rotate: isCollapsed ? "90deg" : "0deg" }],
                  }}
                />
              )}
            </Box>
            {!isCategory && (
              <Box style={styles.trailing}>
                {channelElapsed ? (
                  <Typography
                    level="label-xs"
                    textColor="muted"
                    style={styles.elapsed}
                  >
                    {channelElapsed}
                  </Typography>
                ) : null}
                <UnreadIndicator
                  mentionCount={mentionCount}
                  unread={isUnread && !active}
                />
              </Box>
            )}
            {isCategory && canManageChannels && (
              <IconButton
                size={14}
                variant="plain"
                accessibilityLabel={t("a11y.createChannelInCategory")}
                style={{ borderRadius: 9999 }}
                onPress={() => onCreateInCategory?.()}
              >
                <PlusIcon size={12} weight="bold" />
              </IconButton>
            )}
          </Paper>
        </Pressable>
        {voiceStates.length > 0 && (
          <Box style={styles.voiceMembers}>
            {voiceStates.map((voiceState) => (
              <VoiceChannelMemberRow
                key={voiceState.sessionId ?? voiceState.userId}
                space={space}
                state={voiceState}
              />
            ))}
          </Box>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  customIcon: {
    width: CHANNEL_ICON_SIZE,
    height: CHANNEL_ICON_SIZE,
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 20,
    justifyContent: "flex-end",
  },
  elapsed: {
    flexShrink: 0,
    fontVariant: ["tabular-nums"],
  },
  voiceMembers: {
    marginTop: 4,
    marginBottom: 2,
    paddingLeft: 16,
  },
});
