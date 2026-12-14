import { useAppStore } from "@hooks/useStores";
import { formatSlowmodeCountdown } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { AppStore } from "@stores/App.store";
import { observer } from "mobx-react-lite";
import { ClockIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function slowmodeAppliesTo(app: AppStore, channel?: Channel) {
  if (!channel || channel.rateLimitPerUser <= 0) return false;
  if (channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM)
    return false;
  if (channel.messages.all.some((message) => message.editing)) return false;
  const space = channel.spaceId ? app.spaces.get(channel.spaceId) : undefined;
  return !space?.members.me?.canBypassSlowmode(channel);
}

export const SlowmodeNotice = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const slowmodeEndsAt = channel.slowmodeEndsAt;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (slowmodeEndsAt <= Date.now()) return;
    setNow(Date.now());
    const interval = setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= slowmodeEndsAt) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [slowmodeEndsAt]);

  const remainingSeconds = Math.max(
    0,
    Math.ceil((slowmodeEndsAt - now) / 1000),
  );

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={0.75}
      ml="auto"
      style={{ flexShrink: 0 }}
    >
      <ClockIcon size={14} color={theme.typography.colors.muted} />
      <Typography level="body-xs" textColor="muted">
        {remainingSeconds > 0
          ? t("composer.slowmodeWait", {
              time: formatSlowmodeCountdown(remainingSeconds),
            })
          : t("composer.slowmodeOn")}
      </Typography>
    </Box>
  );
});
