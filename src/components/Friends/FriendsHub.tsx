import { FriendRow } from "@components/Friends/FriendRow";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import type { Relationship } from "@stores/objects/Relationship";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

export type FriendsTab = "online" | "all" | "pending";

interface Props {
  tab: FriendsTab;
}

const FriendGroup = ({
  label,
  relationships,
}: {
  label: string;
  relationships: Relationship[];
}) => {
  if (relationships.length === 0) return null;

  return (
    <View style={styles.group}>
      <Typography>{label}</Typography>
      {relationships.map((relationship) => (
        <FriendRow key={relationship.id} relationship={relationship} />
      ))}
    </View>
  );
};

export const FriendsHub = observer(({ tab }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");

  useEffect(() => {
    void app.relationships.resolveAll();
  }, [app.relationships]);

  const online = app.relationships.online;
  const friends = app.relationships.friends;
  const incoming = app.relationships.getIncoming();
  const outgoing = app.relationships.getOutgoing();

  const isEmpty =
    tab === "online"
      ? online.length === 0
      : tab === "all"
        ? friends.length === 0
        : incoming.length === 0 && outgoing.length === 0;

  if (isEmpty) {
    const emptyKey =
      tab === "online"
        ? "friends.emptyOnline"
        : tab === "all"
          ? "friends.emptyAll"
          : "friends.emptyPending";

    return (
      <View style={styles.empty}>
        <Typography level="body-lg" textColor="muted" style={styles.emptyText}>
          {t(emptyKey)}
        </Typography>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.list}>
      {tab === "online" && (
        <FriendGroup
          label={t("friends.onlineCount", { count: online.length })}
          relationships={online}
        />
      )}
      {tab === "all" && (
        <FriendGroup
          label={t("friends.allCount", { count: friends.length })}
          relationships={friends}
        />
      )}
      {tab === "pending" && (
        <>
          <FriendGroup
            label={t("friends.receivedCount", { count: incoming.length })}
            relationships={incoming}
          />
          <FriendGroup
            label={t("friends.sentCount", { count: outgoing.length })}
            relationships={outgoing}
          />
        </>
      )}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  list: {
    gap: 10,
    paddingBottom: 24,
  },
  group: {
    gap: 10,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emptyText: {
    textAlign: "center",
  },
});
