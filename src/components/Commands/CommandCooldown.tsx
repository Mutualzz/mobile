import { formatSlowmodeCountdown } from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";

export const CommandCooldown = ({ seconds }: { seconds: number }) => {
  const { t } = useTranslation("chat");
  if (seconds === 0) return null;

  const time = formatSlowmodeCountdown(seconds);
  return (
    <Typography
      level="body-xs"
      textColor="muted"
      accessibilityLabel={t("commands.cooldown", { time })}
      style={{ fontVariant: ["tabular-nums"] }}
    >
      {time}
    </Typography>
  );
};
