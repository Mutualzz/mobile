import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { PinnedMessageCard } from "@components/Channel/PinnedMessageCard";
import { SheetPage } from "@components/Sheet/SheetPage";
import { MessageListSkeleton } from "@components/Skeletons";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APIMessage } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { PushPinIcon } from "phosphor-react-native";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const EMPTY_ICON_OPACITY = 0.4;

const ChannelPinsPage = observer(({ channel }: { channel: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");

  const { data, isLoading } = useQuery({
    queryKey: ["channel-pins", channel.id],
    queryFn: () =>
      app.rest.get<APIMessage[]>(`channels/${channel.id}/messages/pins`),
  });

  const pins = useMemo(() => [...(data ?? [])].reverse(), [data]);

  const jump = async (message: APIMessage) => {
    await page.close();
    app.requestJumpToMessage(channel.id, message.id);
  };

  return (
    <SheetPage>
      {isLoading ? (
        <MessageListSkeleton label={t("loading")} count={2} />
      ) : pins.length === 0 ? (
        <View style={styles.empty}>
          <PushPinIcon
            size={28}
            weight="fill"
            color={theme.typography.colors.primary}
            style={{ opacity: EMPTY_ICON_OPACITY }}
          />
          <Typography
            textColor="muted"
            level="body-sm"
            style={styles.emptyText}
          >
            {t("pins.empty")}
          </Typography>
        </View>
      ) : (
        <View style={styles.list}>
          {pins.map((message, index) => (
            <PinnedMessageCard
              key={message.id}
              message={message}
              space={channel.space}
              first={index === 0}
              onJump={() => void jump(message)}
            />
          ))}
        </View>
      )}
    </SheetPage>
  );
});

export function useChannelPinsSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (channel: Channel) =>
      show(<ChannelPinsPage channel={channel} />, {
        key: `channel-pins-${channel.id}`,
        title: t("header.pins"),
        subtitle: channel.name
          ? `#${markdownToPlainText(channel.name)}`
          : undefined,
        subtitleNode: (
          <ChannelName
            hash
            name={channel.name}
            spaceId={channel.spaceId}
            level="body-xs"
            textColor="muted"
          />
        ),
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    textAlign: "center",
  },
  list: {
    marginHorizontal: -16,
  },
});
