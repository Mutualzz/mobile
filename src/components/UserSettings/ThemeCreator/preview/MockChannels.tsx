import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { AppLogo } from "@components/Logo/AppLogo";
import { Paper } from "@components/Paper";
import {
  SIDEBAR_RAIL_ITEM_SIZE,
  SidebarRailSlot,
} from "@components/SidebarPill";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { CaretDownIcon, CaretRightIcon } from "phosphor-react-native";
import { StyleSheet, View } from "react-native";
import { PreviewAvatar, PreviewName } from "./PreviewParts";
import type { PreviewChannelRow } from "./usePreviewData";

const ChannelRow = ({ row }: { row: PreviewChannelRow }) => {
  const { theme } = useTheme();
  const hasWallpaper = Boolean(theme.backgroundImageUrl);

  return (
    <View>
      <Paper
        variant={row.active ? "soft" : "plain"}
        surfaceRole={row.active && hasWallpaper ? "card" : undefined}
        elevation={0}
        style={[
          styles.channelRow,
          {
            marginLeft: row.category ? 2 : row.nested ? 14 : 8,
            marginRight: row.category ? 12 : 16,
            marginTop: row.category ? 6 : 1,
            minHeight: row.category ? 32 : 34,
          },
        ]}
      >
        <Box style={styles.channelLabel}>
          {row.category ? (
            <CaretRightIcon
              size={12}
              weight="bold"
              color={formatColor(theme.typography.colors.secondary)}
              style={{ transform: [{ rotate: "90deg" }] }}
            />
          ) : (
            <ChannelIcon type={row.type} />
          )}
          <Typography
            textColor={row.category ? "primary" : "secondary"}
            truncate="single"
            style={{
              flexShrink: 1,
              fontSize: row.category ? 12 : 14,
              letterSpacing: row.category ? 0.4 : 0,
              fontWeight: row.category
                ? "600"
                : row.unread || row.active
                  ? "700"
                  : "500",
            }}
          >
            {row.name}
          </Typography>
        </Box>
        {row.mentionCount > 0 ? (
          <View
            style={[
              styles.mentionBadge,
              { backgroundColor: theme.colors.danger },
            ]}
          >
            <Typography level="body-xs" style={styles.mentionText}>
              {row.mentionCount}
            </Typography>
          </View>
        ) : null}
        {row.unread && row.mentionCount === 0 && !row.active ? (
          <View
            style={[
              styles.unreadDot,
              { backgroundColor: theme.typography.colors.primary },
            ]}
          />
        ) : null}
      </Paper>
      {row.voiceMembers.map((voiceMember) => (
        <View key={voiceMember.person.key} style={styles.voiceMember}>
          <PreviewAvatar
            person={voiceMember.person}
            size={20}
            speaking={voiceMember.speaking}
          />
          <PreviewName
            person={voiceMember.person}
            level="body-sm"
            textColor="secondary"
          />
        </View>
      ))}
    </View>
  );
};

interface Props {
  embossed: boolean;
  railSpaces: Space[];
  spaceName: string;
  channelRows: PreviewChannelRow[];
}

export const MockChannels = observer(
  ({ embossed, railSpaces, spaceName, channelRows }: Props) => {
    const { theme } = useTheme();
    const hasWallpaper = Boolean(theme.backgroundImageUrl);
    const elevation = embossed ? 2 : 0;
    const surfaceVariant = embossed ? "elevation" : "outlined";

    return (
      <View style={styles.container}>
        <Paper
          variant={surfaceVariant}
          elevation={elevation}
          style={styles.rail}
        >
          <SidebarRailSlot type="none" style={styles.logoSlot}>
            <AppLogo size={SIDEBAR_RAIL_ITEM_SIZE} />
          </SidebarRailSlot>
          {railSpaces.map((space, index) => (
            <SidebarRailSlot
              key={space.id}
              type={index === 0 ? "active" : index === 1 ? "unread" : "none"}
            >
              <SpaceIcon
                space={space}
                selected={index === 0}
                size={SIDEBAR_RAIL_ITEM_SIZE}
              />
            </SidebarRailSlot>
          ))}
        </Paper>
        <Paper
          surfaceRole={hasWallpaper ? "chrome" : undefined}
          variant={surfaceVariant}
          elevation={hasWallpaper ? 0 : elevation}
          style={styles.list}
        >
          <View
            style={[
              styles.listHeader,
              {
                borderBottomColor: formatColor(theme.typography.colors.muted, {
                  alpha: 25,
                  format: "hexa",
                }),
              },
            ]}
          >
            <Typography level="body-lg" truncate="single" style={styles.flex}>
              {spaceName}
            </Typography>
            <CaretDownIcon
              size={12}
              weight="bold"
              color={formatColor(theme.typography.colors.primary)}
            />
          </View>
          <View style={styles.rows}>
            {channelRows.map((row) => (
              <ChannelRow key={row.id} row={row} />
            ))}
          </View>
        </Paper>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
  },
  rail: {
    width: 76,
    paddingHorizontal: 8,
    paddingTop: 12,
    gap: 12,
    alignItems: "center",
    borderWidth: 0,
    borderRadius: 0,
  },
  logoSlot: {
    marginBottom: 4,
  },
  list: {
    flex: 1,
    overflow: "hidden",
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rows: {
    paddingTop: 6,
    overflow: "hidden",
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 1,
    borderRadius: 6,
  },
  channelLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  mentionBadge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  mentionText: {
    color: "#fff",
    fontWeight: "600",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
  },
  voiceMember: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 36,
    marginRight: 16,
    paddingVertical: 3,
  },
  flex: {
    flex: 1,
  },
});
