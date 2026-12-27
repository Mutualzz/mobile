import { formatSlowmodeCountdown } from "@mutualzz/client";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { TimerIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function timedOutUntilIn(app: AppStore, channel?: Channel) {
  if (!channel?.spaceId) return null;
  const me = app.spaces.get(channel.spaceId)?.members.me;
  return me?.isTimedOut ? me.timeoutUntil : null;
}

export function verificationBlockIn(app: AppStore, channel?: Channel) {
  if (!channel?.spaceId) return null;
  const me = app.spaces.get(channel.spaceId)?.members.me;
  if (!me || me.isTimedOut) return null;
  return me.verificationBlock;
}

export const TimeoutNotice = observer(
  ({
    timeoutUntil,
    verification = false,
  }: {
    timeoutUntil: Date;
    verification?: boolean;
  }) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const endsAt = timeoutUntil.getTime();
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
      if (endsAt <= Date.now()) return;
      setNow(Date.now());
      const interval = setInterval(() => {
        const currentTime = Date.now();
        setNow(currentTime);
        if (currentTime >= endsAt) clearInterval(interval);
      }, 1000);
      return () => clearInterval(interval);
    }, [endsAt]);

    const remainingSeconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
    if (remainingSeconds <= 0) return null;

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        gap={0.75}
        ml="auto"
        style={{ flexShrink: 0 }}
      >
        <TimerIcon size={14} weight="fill" color={theme.colors.danger} />
        <Typography level="body-xs" textColor="muted">
          {t(
            verification
              ? "composer.verificationEndsIn"
              : "composer.timeoutEndsIn",
            { time: formatSlowmodeCountdown(remainingSeconds) },
          )}
        </Typography>
      </Box>
    );
  },
);
