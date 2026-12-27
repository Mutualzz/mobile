import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { Paper } from "@components/Paper";
import { ReorderableVerticalList } from "@components/Reorder/ReorderableVerticalList";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { flattenChannels, reorderChannelInList } from "@utils/channelReorder";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  space: Space;
}

interface RowProps {
  channel: Channel;
  first: boolean;
  dragging: boolean;
}

const CategoryRow = observer(({ channel, first, dragging }: RowProps) => {
  const { theme } = useTheme();
  const mutedColor = theme.typography.colors.muted;

  return (
    <View style={[styles.categoryRow, !first && styles.categorySpacing]}>
      <Paper
        variant={dragging ? "elevation" : "plain"}
        elevation={dragging ? 4 : 0}
        style={[
          styles.categoryInner,
          dragging && {
            borderWidth: 1,
            borderColor: formatColor(theme.colors.primary, {
              alpha: 40,
              format: "hexa",
            }),
          },
        ]}
      >
        <ChannelInlineIcon channel={channel} size={14} color={mutedColor} />
        <ChannelName
          uppercase
          name={channel.name}
          spaceId={channel.spaceId}
          level="label-xs"
          textColor="muted"
          textStyle={{ letterSpacing: 0.6, fontWeight: "700" }}
        />
      </Paper>
    </View>
  );
});

const ChannelRow = observer(({ channel, dragging }: RowProps) => {
  const { theme } = useTheme();

  return (
    <Paper
      variant={dragging ? "elevation" : "soft"}
      elevation={dragging ? 4 : 0}
      style={[
        styles.channelRow,
        dragging && {
          borderWidth: 1,
          borderColor: formatColor(theme.colors.primary, {
            alpha: 40,
            format: "hexa",
          }),
        },
      ]}
    >
      <ChannelEntityIcon channel={channel} />
      <ChannelName
        name={channel.name}
        spaceId={channel.spaceId}
        level="body-md"
        textStyle={{ fontWeight: "600" }}
      />
    </Paper>
  );
});

export const SpaceChannelsSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");

  const flatChannels = flattenChannels(space.channels);

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    const nextOrder = reorderChannelInList(flatChannels, fromIndex, toIndex);
    if (!nextOrder) return;

    try {
      await app.channels.setChannelOrder(space.id, nextOrder);
    } catch (error) {
      app.toasts.error(formatRestError(error, tCommon("errors.unknown")));
    }
  };

  if (flatChannels.length === 0) {
    return (
      <Box style={styles.emptyWrap}>
        <SettingsCard>
          <Typography level="body-sm" textColor="muted" style={styles.empty}>
            {t("channels.empty")}
          </Typography>
        </SettingsCard>
      </Box>
    );
  }

  return (
    <Box style={styles.list}>
      <Typography level="body-xs" textColor="muted" style={styles.hint}>
        {t("channels.reorderHint")}
      </Typography>
      <ReorderableVerticalList
        items={flatChannels}
        onReorder={(fromIndex, toIndex) =>
          void handleReorder(fromIndex, toIndex)
        }
        enabled={flatChannels.length > 1}
        dragTarget="handle"
        scrollable
        rowGap={6}
        estimatedRowHeight={52}
        style={styles.list}
        contentContainerStyle={styles.content}
        renderItem={(channel: Channel, index: number, { isDragging }) =>
          channel.type === ChannelType.Category ? (
            <CategoryRow
              channel={channel}
              first={index === 0}
              dragging={isDragging}
            />
          ) : (
            <ChannelRow
              channel={channel}
              first={index === 0}
              dragging={isDragging}
            />
          )
        }
      />
    </Box>
  );
});

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
  },
  hint: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  emptyWrap: {
    padding: 16,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 16,
  },
  categoryRow: {
    paddingTop: 4,
  },
  categorySpacing: {
    paddingTop: 14,
  },
  categoryInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 8,
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 0,
  },
});
