import { DMChannelItem } from "@components/DMChannel/DMChannelItem";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { FlashList } from "@shopify/flash-list";
import { observer } from "mobx-react-lite";
import { PlusIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useDMChannelCreateSheet } from "./DMRecipientPages";

export const DMChannelList = observer(() => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const openCreateDM = useDMChannelCreateSheet();
  const dms = app.channels.dms;

  const renderItem = useCallback(
    ({ item }: { item: Channel }) => <DMChannelItem channel={item} />,
    [],
  );

  const keyExtractor = useCallback((channel: Channel) => channel.id, []);

  return (
    <View style={styles.container}>
      <Box style={styles.header}>
        <Typography level="label-xs">{t("dm.title")}</Typography>
        <IconButton
          accessibilityLabel={t("dm.newMessage")}
          onPress={openCreateDM}
          variant="plain"
          padding={0}
          size="sm"
          hitSlop={10}
        >
          <PlusIcon weight="bold" />
        </IconButton>
      </Box>

      {dms.length === 0 ? (
        <Typography level="body-sm" textColor="secondary" style={styles.empty}>
          {t("dm.empty")}
        </Typography>
      ) : (
        <View style={styles.list}>
          <FlashList
            data={dms}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            drawDistance={250}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
          />
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  empty: {
    textAlign: "center",
    marginTop: 16,
    paddingHorizontal: 12,
  },
  list: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
});
