import type { APISpaceGuide } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, LinearProgress, Typography, useTheme } from "@mutualzz/ui-native";
import { CaretRightIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { Pressable } from "react-native";
import { guideRulesTodo, spaceGuideProgress } from "./spaceGuide.utils";

interface Props {
  space: Space;
  guide: APISpaceGuide;
  onPress: () => void;
}

export const GuideGetStarted = observer(({ space, guide, onPress }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const progress = spaceGuideProgress(guide, guideRulesTodo(space));

  if (progress.total === 0 || progress.done === progress.total) return null;

  const progressLabel = t("guide.progress", {
    done: progress.done,
    total: progress.total,
  });

  return (
    <Box ml={1} mr={2}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t("guide.getStarted")}, ${progressLabel}`}
        onPress={onPress}
        style={({ pressed }) => ({
          borderRadius: 6,
          backgroundColor: pressed
            ? formatColor(theme.colors.neutral, { alpha: 8, format: "hexa" })
            : "transparent",
        })}
      >
        <Box gap={1.5} px={2} py={1.5}>
          <Box flexDirection="row" alignItems="center" gap={1}>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Typography level="label-sm" weight={700}>
                {t("guide.getStarted")}
              </Typography>
            </Box>
            <Typography level="body-xs" textColor="muted">
              {progressLabel}
            </Typography>
            <CaretRightIcon
              size={12}
              weight="bold"
              color={theme.typography.colors.primary}
            />
          </Box>
          <LinearProgress
            length="100%"
            thickness={4}
            determinate
            value={(progress.done / progress.total) * 100}
            color="success"
          />
        </Box>
      </Pressable>
    </Box>
  );
});
