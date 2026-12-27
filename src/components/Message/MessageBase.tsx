import styled from "@emotion/native";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { MessageLike } from "@stores/objects/Message";
import { useScaledMessageInfoWidth } from "@utils/accessibilityLayout";
import { getMessageLayoutStyles } from "@utils/messageLayout";
import { useAppStore } from "@hooks/useStores";
import { calendarStrings } from "@mutualzz/client";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { TimerIcon } from "phosphor-react-native";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import type { ViewProps } from "react-native";

interface Props extends PropsWithChildren, ViewProps {
  header?: boolean;
  system?: boolean;
  highlight?: boolean | string | null;
}

export const MessageBase = observer(function MessageBase({
  header,
  system,
  highlight,
  style,
  ...props
}: Props) {
  const app = useAppStore();
  const { theme } = useTheme();
  const layoutStyles = getMessageLayoutStyles(
    app.settings?.messageDisplay ?? "default",
    app.settings?.uiDensity ?? "default",
  );
  const highlightColor =
    typeof highlight === "string" ? highlight : theme.colors.info;

  return (
    <Box
      style={[
        {
          flexDirection: system ? "row" : "column",
          paddingTop: layoutStyles.paddingYNative,
          paddingBottom: layoutStyles.paddingYNative,
          ...(header ? { marginTop: layoutStyles.headerMarginTopNative } : {}),
          ...(highlight
            ? {
                borderLeftWidth: 2,
                borderLeftColor: highlightColor,
                experimental_backgroundImage: `linear-gradient(135deg, ${formatColor(
                  highlightColor,
                  { alpha: 12, format: "hexa" },
                )} 0%, rgba(255, 255, 255, 0) 100%)`,
              }
            : {}),
        },
        style,
      ]}
      {...props}
    />
  );
});

export const MessageRow = styled(Box)<{ header?: boolean }>(({ header }) => ({
  flexDirection: "row",
  ...(!header ? { alignItems: "center" } : {}),
}));

export function MessageInfo({
  children,
  style,
  ...props
}: PropsWithChildren<ViewProps>) {
  const infoWidth = useScaledMessageInfoWidth();

  return (
    <Box
      style={[
        {
          width: infoWidth,
          flexShrink: 0,
          paddingTop: 2,
          flexDirection: "row",
          justifyContent: "center",
        },
        style,
      ]}
      {...props}
    >
      {children}
    </Box>
  );
}

export const MessageContent = styled(Box)(() => ({
  position: "relative",
  minWidth: 0,
  flex: 1,
  flexDirection: "column",
  justifyContent: "center",
  paddingRight: 48,
}));

export const ReplySection = styled(Box)(() => ({
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 8,
}));

export function ReplyConnectorArea({ children }: PropsWithChildren) {
  const infoWidth = useScaledMessageInfoWidth();

  return (
    <Box
      style={{
        width: infoWidth,
        flexShrink: 0,
        alignSelf: "stretch",
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "flex-end",
        paddingRight: 4,
      }}
    >
      {children}
    </Box>
  );
}

export function ReplyConnectorLine() {
  const { theme } = useTheme();

  return (
    <Box
      style={{
        width: 26,
        height: 14,
        borderLeftWidth: 2,
        borderTopWidth: 2,
        borderColor: theme.typography.colors.muted,
        borderTopLeftRadius: 6,
        opacity: 0.35,
      }}
    />
  );
}

export const ReplyContent = styled(Box)(() => ({
  flex: 1,
  minWidth: 0,
  flexDirection: "row",
  alignItems: "center",
  gap: 6,
  overflow: "hidden",
}));

export const ReplyAuthorName = styled(Box)(() => ({
  flexShrink: 0,
  flexDirection: "row",
  alignItems: "center",
  gap: 4,
}));

export const ReplyContentText = styled(Box)(() => ({
  flex: 1,
  minWidth: 0,
  overflow: "hidden",
}));

export const MessageContentText = styled(Box)<{
  sending?: boolean;
  failed?: boolean;
}>(({ theme, sending, failed }) => ({
  ...(sending && {
    opacity: 0.5,
  }),
  ...(failed && {
    color: theme.colors.danger,
  }),
  marginVertical: 2,
}));

export const DetailsBase = styled(Box)({
  flexShrink: 0,
  flexDirection: "row",
  alignItems: "center",
});

export const EditedIndicator = ({ updatedAt }: { updatedAt?: Date | null }) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const editedTime = updatedAt
    ? dayjs(updatedAt).format("dddd, MMMM D, YYYY h:mm A")
    : null;

  return (
    <Typography
      level="body-xs"
      textColor="muted"
      accessibilityRole={editedTime ? "button" : undefined}
      accessibilityHint={editedTime ?? undefined}
      onPress={editedTime ? () => app.toasts.info(editedTime) : undefined}
      style={{ marginLeft: 4 }}
    >
      {t("message.edited")}
    </Typography>
  );
};

export const MessageDetails = observer(
  ({ message }: { message: MessageLike }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("common");
    const { t: tSpace } = useTranslation("space");
    const timestampFormat = app.settings?.timestampFormat ?? "relative";
    const authorMember = message.member;
    const viewer = message.space?.members.me;
    const showTimeout =
      !!authorMember?.isTimedOut &&
      !!authorMember.timeoutUntil &&
      !!viewer?.hasPermission("ModerateMembers");

    return (
      <DetailsBase gap={0.75}>
        <Typography
          level="body-xs"
          textColor="muted"
          style={{ opacity: 0.6 }}
          accessibilityLabel={`${t("a11y.sent")} ${dayjs(message.createdAt).format("dddd, MMMM D, YYYY h:mm A")}`}
        >
          {timestampFormat === "absolute"
            ? dayjs(message.createdAt).format("h:mm A")
            : dayjs(message.createdAt).calendar(undefined, calendarStrings)}
        </Typography>
        {showTimeout ? (
          <Box
            accessible
            accessibilityLabel={tSpace("moderation.timedOutUntil", {
              date: dayjs(authorMember.timeoutUntil).format(
                "MMM D, YYYY h:mm A",
              ),
            })}
          >
            <TimerIcon size={14} weight="fill" color={theme.colors.danger} />
          </Box>
        ) : null}
      </DetailsBase>
    );
  },
);
