import {
  MESSAGE_LONG_PRESS_DELAY,
  useMessageLongPress,
} from "@contexts/MessageLongPress.context";
import { Paper } from "@components/Paper";
import { Box, Typography } from "@mutualzz/ui-native";
import { type PropsWithChildren, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

type Props = PropsWithChildren<{
  borderRadius?: number;
  label?: string;
  labelColor?: "warning" | "danger";
}>;

export const SafetyReviewCover = ({
  borderRadius = 8,
  label,
  labelColor = "warning",
  children,
}: Props) => {
  const { t } = useTranslation("chat");
  const [revealed, setRevealed] = useState(false);
  const onLongPress = useMessageLongPress();

  if (revealed) return <>{children}</>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("nsfwMedia.reveal")}
      onPress={() => setRevealed(true)}
      onLongPress={onLongPress}
      delayLongPress={MESSAGE_LONG_PRESS_DELAY}
      style={[styles.frame, { borderRadius }]}
    >
      <View pointerEvents="none" style={styles.hidden}>
        {children}
      </View>
      <Box
        pointerEvents="none"
        style={[styles.cover, { borderRadius }]}
        alignItems="center"
        justifyContent="center"
        gap={2}
      >
        <Paper
          variant="solid"
          color={labelColor}
          px={3}
          py={1}
          style={styles.pill}
        >
          <Typography level="label-sm" weight={700}>
            {label ?? t("safetyFilter.underReview")}
          </Typography>
        </Paper>
        <Paper variant="soft" px={3} py={1} style={styles.pill}>
          <Typography level="body-xs">{t("nsfwMedia.reveal")}</Typography>
        </Paper>
      </Box>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  frame: {
    alignSelf: "flex-start",
    overflow: "hidden",
  },
  hidden: {
    opacity: 0,
  },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(127,127,127,0.85)",
  },
  pill: {
    borderRadius: 6,
  },
});
