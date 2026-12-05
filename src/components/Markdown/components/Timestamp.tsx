import { appStore } from "@hooks/useStores";
import { useNow } from "@hooks/useNow";
import { parseTimestamp } from "@mutualzz/client";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import {
  formatAbsoluteTimestamp,
  formatRelativeTimestamp,
  getRelativeTimestampInterval,
} from "@utils/formatTimestamp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

const RelativeTimestamp = ({
  seconds,
  locale,
}: {
  seconds: number;
  locale: string;
}) => {
  const [intervalMs, setIntervalMs] = useState(() =>
    getRelativeTimestampInterval(seconds, Date.now()),
  );
  const now = useNow(intervalMs);

  const nextIntervalMs = getRelativeTimestampInterval(seconds, now);
  if (nextIntervalMs !== intervalMs) setIntervalMs(nextIntervalMs);

  return formatRelativeTimestamp(seconds, now, locale);
};

export const Timestamp = ({ raw }: { raw: string }) => {
  const { theme } = useTheme();
  const { i18n } = useTranslation();
  const timestamp = parseTimestamp(raw);

  if (!timestamp) return raw;

  const { seconds, style } = timestamp;

  return (
    <Text
      accessibilityRole="button"
      accessibilityHint={formatAbsoluteTimestamp(seconds, "F", i18n.language)}
      onPress={() =>
        appStore.toasts.info(
          formatAbsoluteTimestamp(seconds, "F", i18n.language),
        )
      }
      style={{
        backgroundColor: formatColor(theme.typography.colors.muted, {
          alpha: 20,
          format: "hexa",
        }),
        borderRadius: 4,
      }}
    >
      {" "}
      {style === "R" ? (
        <RelativeTimestamp seconds={seconds} locale={i18n.language} />
      ) : (
        formatAbsoluteTimestamp(seconds, style, i18n.language)
      )}
      {" "}
    </Text>
  );
};
