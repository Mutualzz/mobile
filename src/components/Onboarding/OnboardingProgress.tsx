import type { OnboardingStep } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

export type OnboardingProgressStep = "account" | OnboardingStep;

interface Props {
  steps: OnboardingProgressStep[];
  current: OnboardingProgressStep;
}

export const OnboardingProgress = ({ steps, current }: Props) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const currentIndex = steps.indexOf(current);
  const typographyPrimary = theme.typography.colors.primary;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="list"
      accessibilityLabel={t("onboarding.progress", {
        current: currentIndex + 1,
        total: steps.length,
      })}
      contentContainerStyle={styles.row}
    >
      {steps.map((step, index) => {
        const isCurrent = index === currentIndex;
        return (
          <View
            key={step}
            accessibilityState={{ selected: isCurrent }}
            style={[
              styles.step,
              {
                borderBottomColor: isCurrent
                  ? String(theme.colors.primary)
                  : "transparent",
              },
            ]}
          >
            <Typography
              level="body-sm"
              weight={isCurrent ? 700 : 500}
              style={{
                color:
                  index <= currentIndex
                    ? String(typographyPrimary)
                    : formatColor(typographyPrimary, {
                        alpha: 45,
                        format: "hexa",
                      }),
              }}
            >
              {t(`onboarding.steps.${step}.title`)}
            </Typography>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexGrow: 1,
    justifyContent: "space-between",
    gap: 16,
  },
  step: {
    paddingBottom: 4,
    borderBottomWidth: 2,
  },
});
