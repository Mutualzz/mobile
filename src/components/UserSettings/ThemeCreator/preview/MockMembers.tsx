import { Paper } from "@components/Paper";
import { useUserRowStyle } from "@components/userRowStyle";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { CaretDownIcon, CrownSimpleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { PreviewAvatar, PreviewName } from "./PreviewParts";
import type { PreviewPeople, PreviewPerson } from "./usePreviewData";

const isOnline = (person: PreviewPerson) =>
  person.status !== "offline" && person.status !== "invisible";

interface Props {
  embossed: boolean;
  people: PreviewPeople;
}

export const MockMembers = ({ embossed, people }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const rowStyle = useUserRowStyle();
  const hasWallpaper = Boolean(theme.backgroundImageUrl);

  const everyone = [people.alice, people.bob, people.charlie, people.dana];
  const groups = [
    { key: "online" as const, members: everyone.filter(isOnline) },
    {
      key: "offline" as const,
      members: everyone.filter((person) => !isOnline(person)),
    },
  ].filter((group) => group.members.length > 0);

  return (
    <Paper
      surfaceRole={hasWallpaper ? "chrome" : undefined}
      variant={embossed ? "elevation" : "outlined"}
      elevation={hasWallpaper ? 0 : embossed ? 2 : 0}
      style={styles.panel}
    >
      {groups.map((group) => (
        <View key={group.key}>
          <View style={styles.sectionHeader}>
            <Typography level="label-xs">
              {`${t(group.key)} - ${group.members.length}`}
            </Typography>
            <CaretDownIcon
              size={12}
              weight="bold"
              color={theme.typography.colors.primary}
            />
          </View>
          <View style={styles.rows}>
            {group.members.map((person) => (
              <Paper
                key={person.key}
                variant="plain"
                style={[rowStyle, isOnline(person) ? null : styles.offline]}
              >
                <PreviewAvatar person={person} size={36} badge />
                <Box style={styles.nameRow}>
                  <PreviewName
                    person={person}
                    level="body-sm"
                    style={styles.flex}
                    color={
                      (person.roleColor ??
                        theme.typography.colors.muted) as ColorLike
                    }
                  />
                  {person.isOwner ? (
                    <CrownSimpleIcon
                      size={14}
                      weight="fill"
                      color={theme.colors.warning}
                    />
                  ) : null}
                </Box>
              </Paper>
            ))}
          </View>
        </View>
      ))}
    </Paper>
  );
};

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    overflow: "hidden",
    borderWidth: 0,
    borderRadius: 0,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  rows: {
    paddingHorizontal: 8,
    gap: 4,
  },
  offline: {
    opacity: 0.5,
  },
  nameRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  flex: {
    flex: 1,
  },
});
