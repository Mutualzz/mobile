import { formatColor } from "@mutualzz/ui-core";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { CHANGELOG_PLATFORM, changelogVersionFor } from "./changelogPlatform";

interface ChangelogVersionPillsProps {
  changelog: APIChangelog;
  platforms?: ChangelogPlatform[];
}

export const ChangelogVersionPills = ({
  changelog,
  platforms = [CHANGELOG_PLATFORM],
}: ChangelogVersionPillsProps) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const showPlatformName = platforms.length > 1;

  return platforms.map((platform) => {
    const version = changelogVersionFor(changelog, platform);
    if (!version) return null;

    return (
      <View
        key={platform}
        style={[
          styles.pill,
          {
            backgroundColor: formatColor(theme.colors.neutral, {
              alpha: 12,
              format: "hexa",
            }),
          },
        ]}
      >
        <Typography level="body-xs" textColor="muted" weight={600}>
          {showPlatformName
            ? t(`changelog.platforms.${platform}`, { version })
            : `v${version}`}
        </Typography>
      </View>
    );
  });
};

const styles = StyleSheet.create({
  pill: {
    flexShrink: 0,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
