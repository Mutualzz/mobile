import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelNameInText } from "@components/Channel/ChannelNameInText";
import { Button } from "@components/Button";
import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const ChannelDeletePage = ({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();

  const { mutate: deleteChannel, isPending } = useMutation({
    mutationKey: ["delete-channel", channel.id],
    mutationFn: () => channel.delete(false),
    onSuccess: () => {
      const wasActive = app.channels.active?.id === channel.id;
      void page.close();
      if (wasActive) navigate("/spaces");
    },
  });

  return (
    <SheetConfirmPage
      description={t("channels.delete.body", {
        name: markdownToPlainText(channel.name),
      })}
      descriptionNode={
        <ChannelNameInText
          name={channel.name}
          spaceId={channel.spaceId}
          level="body-sm"
          textColor="muted"
          format={(name) => t("channels.delete.body", { name })}
        />
      }
      confirmLabel={t("channels.delete.confirm")}
      pending={isPending}
      onConfirm={() => deleteChannel()}
    />
  );
};

const CategoryDeletePage = ({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const page = useSheetPage();

  const { mutate: deleteCategory, isPending } = useMutation({
    mutationKey: ["delete-category", channel.id],
    mutationFn: (parentOnly: boolean) => channel.delete(parentOnly),
    onSuccess: () => void page.close(),
  });

  useEffect(() => {
    page.setDismissible(!isPending);
  }, [isPending, page]);

  return (
    <SheetPage>
      <View style={styles.actions}>
        <View style={styles.row}>
          <Button
            color="danger"
            variant="solid"
            expand
            disabled={isPending}
            onPress={() => deleteCategory(true)}
          >
            {t("channels.deleteCategory.categoryOnly")}
          </Button>
          <Button
            color="danger"
            variant="soft"
            expand
            disabled={isPending}
            onPress={() => deleteCategory(false)}
          >
            {t("channels.deleteCategory.categoryAndChannels")}
          </Button>
        </View>
        <Button
          color="success"
          variant="solid"
          fullWidth
          disabled={isPending}
          onPress={page.pop}
        >
          {tCommon("cancel")}
        </Button>
      </View>
    </SheetPage>
  );
};

export function useChannelDeletePage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (channel: Channel) => {
      if (channel.isCategory && channel.hasChildren) {
        push(<CategoryDeletePage channel={channel} />, {
          key: `category-delete-${channel.id}`,
          title: t("channels.deleteCategory.title", {
            name: markdownToPlainText(channel.name),
          }),
          titleNode: (
            <ChannelNameInText
              name={channel.name}
              spaceId={channel.spaceId}
              level="body-lg"
              multiline={false}
              textStyle={{ fontWeight: "700" }}
              format={(name) => t("channels.deleteCategory.title", { name })}
            />
          ),
        });
        return;
      }
      push(<ChannelDeletePage channel={channel} />, {
        key: `channel-delete-${channel.id}`,
        title: t("channels.delete.title"),
      });
    },
    [push, t],
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
});
