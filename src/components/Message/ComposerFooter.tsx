import { TypingIndicator } from "@components/TypingIndicator";
import {
  SlowmodeNotice,
  slowmodeAppliesTo,
} from "@components/Message/SlowmodeNotice";
import {
  TimeoutNotice,
  timedOutUntilIn,
  verificationBlockIn,
} from "@components/Message/TimeoutNotice";
import { VerifyEmailNotice } from "@components/Message/VerifyEmailNotice";
import { RulesNotice } from "@components/Message/RulesNotice";
import {
  ChannelPreviewNotice,
  previewTargetIn,
} from "@components/Message/ChannelPreviewNotice";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren } from "react";
import { View } from "react-native";

interface Props extends PropsWithChildren {
  channelId?: Snowflake;
  showSlowmode?: boolean;
}

export const ComposerFooter = observer(
  ({ channelId, showSlowmode = false, children }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const hasWallpaper = Boolean(theme.backgroundImageUrl);
    const channel = channelId ? app.channels.get(channelId) : undefined;

    const showTyping =
      !!channelId &&
      app.settings?.showTypingIndicators !== false &&
      app.typing.areTyping(channelId);
    const timeoutUntil = showSlowmode ? timedOutUntilIn(app, channel) : null;
    const verificationBlock = showSlowmode
      ? verificationBlockIn(app, channel)
      : null;
    const verificationEndsAt = verificationBlock?.endsAt
      ? new Date(verificationBlock.endsAt)
      : null;
    const needsEmail = verificationBlock?.reason === "email";
    const rulesSpace =
      verificationBlock?.reason === "rules" && channel?.spaceId
        ? app.spaces.get(channel.spaceId)
        : undefined;
    const previewTarget =
      showSlowmode && !timeoutUntil && !verificationBlock
        ? previewTargetIn(app, channel)
        : null;
    const slowmodeVisible =
      !timeoutUntil &&
      !verificationBlock &&
      !previewTarget &&
      showSlowmode &&
      !!channel &&
      slowmodeAppliesTo(app, channel);

    return (
      <View
        style={{
          backgroundColor: hasWallpaper ? "transparent" : theme.colors.surface,
        }}
      >
        {(showTyping ||
          slowmodeVisible ||
          timeoutUntil ||
          verificationEndsAt ||
          needsEmail ||
          rulesSpace ||
          previewTarget) && (
          <Box
            flexDirection="row"
            alignItems="center"
            gap={2}
            px={2}
            py={0.75}
            style={{ flexShrink: 0 }}
          >
            {showTyping && channelId ? (
              <TypingIndicator channelId={channelId} />
            ) : null}
            {timeoutUntil ? (
              <TimeoutNotice timeoutUntil={timeoutUntil} />
            ) : null}
            {verificationEndsAt ? (
              <TimeoutNotice timeoutUntil={verificationEndsAt} verification />
            ) : null}
            {rulesSpace ? <RulesNotice space={rulesSpace} /> : null}
            {needsEmail ? <VerifyEmailNotice /> : null}
            {previewTarget ? (
              <ChannelPreviewNotice channel={previewTarget} />
            ) : null}
            {slowmodeVisible && channel ? (
              <SlowmodeNotice channel={channel} />
            ) : null}
          </Box>
        )}
        {children}
      </View>
    );
  },
);
