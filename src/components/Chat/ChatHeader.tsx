import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { IconButton } from "@components/IconButton";
import { ScreenHeader } from "@components/Screen/Screen";
import { useChatPanels } from "@contexts/ChatPanels.context";
import { useAppStore } from "@hooks/useStores";
import {
  Box,
  type IconButtonProps,
  scaledLayoutSize,
  Typography,
  useFontScale,
  useTheme,
} from "@mutualzz/ui-native";
import type { ChatPanelScope } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { ArrowLeftIcon } from "phosphor-react-native";
import { forwardRef, type ReactElement, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Image, View } from "react-native";

const CHANNEL_ICON_SIZE = 16;
const UNREAD_DOT_SIZE = 8;
const ACTION_PADDING = 6;

interface ChatHeaderActionProps extends Omit<IconButtonProps, "children"> {
  label: string;
  icon: ReactElement;
}

export const ChatHeaderAction = forwardRef<View, ChatHeaderActionProps>(
  ({ label, icon, ...props }, ref) => (
    <IconButton
      ref={ref}
      padding={ACTION_PADDING}
      accessibilityLabel={label}
      {...props}
    >
      {icon}
    </IconButton>
  ),
);

ChatHeaderAction.displayName = "ChatHeaderAction";

export function useChatHeaderIconSize() {
  const fontScale = useFontScale();
  return scaledLayoutSize(CHANNEL_ICON_SIZE, fontScale, 1.35);
}

function useResolvedScope(): ChatPanelScope {
  const app = useAppStore();
  const chatPanels = useChatPanels();
  if (chatPanels) return chatPanels.scope;
  return app.mode === "@me" ? "@me" : "spaces";
}

function useHasUnreadElsewhere(scope: ChatPanelScope) {
  const app = useAppStore();
  const currentSpaceId = scope === "spaces" ? app.spaces.activeId : undefined;
  const currentChannelId = app.channels.activeId;

  const spaceUnread = app.spaces.positioned.some(
    (space) =>
      space.id !== currentSpaceId &&
      (space.hasUnread() || app.bridgeChat.hasUnreadForSpace(space.id)),
  );
  if (spaceUnread) return true;

  return app.channels.dms.some(
    (directMessage) =>
      directMessage.id !== currentChannelId &&
      Boolean(app.readStates.get(directMessage.id)?.isUnread),
  );
}

interface ChatHeaderPanelButtonProps {
  onPress?: () => void;
}

const ChatHeaderPanelButton = observer(
  ({ onPress }: ChatHeaderPanelButtonProps) => {
    const app = useAppStore();
    const chatPanels = useChatPanels();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const scope = useResolvedScope();
    const unreadElsewhere = useHasUnreadElsewhere(scope);
    const expanded = app.chatPanels[scope] === "channels";

    const baseLabel =
      scope === "@me" ? t("header.openMessages") : t("header.openChannelList");
    const label = unreadElsewhere
      ? `${baseLabel}, ${t("a11y.unread")}`
      : baseLabel;

    return (
      <View style={{ position: "relative" }}>
        <IconButton
          ref={chatPanels?.registerHeaderButton}
          padding={ACTION_PADDING}
          accessibilityLabel={label}
          aria-expanded={expanded}
          onPress={onPress ?? (() => app.setChatPanel(scope, "channels"))}
        >
          <ArrowLeftIcon weight="bold" />
        </IconButton>
        {unreadElsewhere && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 4,
              right: 4,
              width: UNREAD_DOT_SIZE,
              height: UNREAD_DOT_SIZE,
              borderRadius: UNREAD_DOT_SIZE / 2,
              backgroundColor: theme.colors.warning,
            }}
          />
        )}
      </View>
    );
  },
);

interface ChatHeaderBackButtonProps {
  label: string;
  onPress: () => void;
}

export const ChatHeaderBackButton = ({
  label,
  onPress,
}: ChatHeaderBackButtonProps) => (
  <ChatHeaderAction
    label={label}
    onPress={onPress}
    icon={<ArrowLeftIcon weight="bold" />}
  />
);

interface ChatHeaderChannelIconProps {
  channel: Channel;
}

export const ChatHeaderChannelIcon = observer(
  ({ channel }: ChatHeaderChannelIconProps) => {
    const iconSize = useChatHeaderIconSize();

    if (channel.icon && channel.iconUrl) {
      return (
        <Image
          source={{ uri: channel.iconUrl }}
          accessibilityIgnoresInvertColors
          style={{
            width: iconSize,
            height: iconSize,
            borderRadius: channel.flags.has("RoundedIcon")
              ? iconSize / 2
              : iconSize / 4,
          }}
        />
      );
    }

    return (
      <ChannelIcon
        type={channel.type}
        isForumPost={channel.isForumPost}
        size={iconSize}
      />
    );
  },
);

interface ChatHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  subtitleAccessibilityLabel?: string;
  icon?: ReactNode;
  leading?: ReactNode;
  onOpenPanel?: () => void;
  actions?: ReactNode;
}

export const ChatHeader = observer(
  ({
    title,
    subtitle,
    subtitleAccessibilityLabel,
    icon,
    leading,
    onOpenPanel,
    actions,
  }: ChatHeaderProps) => {
    const fontScale = useFontScale();
    const gap = scaledLayoutSize(8, fontScale, 1.25);

    return (
      <ScreenHeader
        plain
        safeHorizontal={false}
        style={{
          zIndex: 1,
          paddingLeft: ACTION_PADDING,
          paddingRight: ACTION_PADDING,
          gap: 4,
        }}
      >
        {leading ?? <ChatHeaderPanelButton onPress={onOpenPanel} />}

        <Box
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
            gap,
          }}
        >
          {icon ? (
            <View
              style={{ flexShrink: 0 }}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {icon}
            </View>
          ) : null}
          <Box
            style={{ flex: 1, minWidth: 0, gap: 2 }}
            accessible
            accessibilityRole="header"
          >
            {typeof title === "string" ? (
              <Typography
                level="label-sm"
                weight="bold"
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {title}
              </Typography>
            ) : (
              title
            )}
            {subtitle && typeof subtitle !== "string" ? (
              subtitle
            ) : subtitle ? (
              <Typography
                level="body-xs"
                textColor="muted"
                numberOfLines={1}
                ellipsizeMode="tail"
                accessibilityLabel={subtitleAccessibilityLabel}
              >
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Box>

        {actions ? (
          <Box
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            {actions}
          </Box>
        ) : null}
      </ScreenHeader>
    );
  },
);
