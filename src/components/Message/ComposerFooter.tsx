import { TypingIndicator } from "@components/TypingIndicator";
import {
  SlowmodeNotice,
  slowmodeAppliesTo,
} from "@components/Message/SlowmodeNotice";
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
    const slowmodeVisible =
      showSlowmode && !!channel && slowmodeAppliesTo(app, channel);

    return (
      <View
        style={{
          backgroundColor: hasWallpaper ? "transparent" : theme.colors.surface,
        }}
      >
        {(showTyping || slowmodeVisible) && (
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
