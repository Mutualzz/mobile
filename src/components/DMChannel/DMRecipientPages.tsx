import { Button } from "@components/Button";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { User } from "@stores/objects/User";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon } from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const MAX_GROUP_RECIPIENTS = 10;
const MAX_NEW_MESSAGE_RECIPIENTS = 9;
const RECIPIENT_AVATAR_SIZE = 36;

function useRecipientSuggestions(search: string, excludedIds?: Set<string>) {
  const app = useAppStore();
  const mutualSearchVersion = app.mutualMemberSearchVersion;

  useEffect(() => {
    app.searchMutualMembers(search);
  }, [app, search]);

  return useMemo(() => {
    const query = search.trim().toLowerCase();
    return app
      .getSuggestedGroupDMRecipients()
      .filter((user) => !excludedIds?.has(user.id))
      .filter(
        (user) =>
          !query ||
          user.username.toLowerCase().includes(query) ||
          user.displayName.toLowerCase().includes(query),
      );
  }, [app, excludedIds, search, mutualSearchVersion]);
}

const SearchInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
}) => {
  const { theme } = useTheme();
  return (
    <InputDefault
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      accessibilityLabel={placeholder}
      autoCapitalize="none"
      returnKeyType="search"
      startDecorator={
        <MagnifyingGlassIcon size={16} color={theme.typography.colors.muted} />
      }
    />
  );
};

const RecipientRow = observer(
  ({
    user,
    checked,
    selectionRole,
    onPress,
  }: {
    user: User;
    checked: boolean;
    selectionRole: "radio" | "checkbox";
    onPress: () => void;
  }) => (
    <SheetRow
      label={user.displayName}
      description={`@${user.username}`}
      start={<UserAvatar user={user} size={RECIPIENT_AVATAR_SIZE} />}
      selectionRole={selectionRole}
      checked={checked}
      onPress={onPress}
    />
  ),
);

const GroupDMAddRecipientPage = observer(
  ({ channel }: { channel: Channel }) => {
    const { t } = useTranslation("chat");
    const { t: tSpace } = useTranslation("space");
    const app = useAppStore();
    const page = useSheetPage();
    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState<Snowflake | null>(null);
    const recipientIds = channel.recipientIds;
    const existingIds = useMemo(
      () => new Set(recipientIds ?? []),
      [recipientIds],
    );
    const isFull = existingIds.size >= MAX_GROUP_RECIPIENTS;
    const suggestions = useRecipientSuggestions(search, existingIds);

    const { mutate: addRecipient, isPending } = useMutation({
      mutationKey: ["add-group-dm-recipient", channel.id],
      mutationFn: (recipientId: Snowflake) =>
        app.channels.addGroupDMRecipient(channel.id, recipientId),
      onSuccess: () => void page.close(),
    });

    return (
      <SheetPage
        scrollable={false}
        footer={
          <SheetFooter
            label={t("header.dm.addToGroup")}
            pending={isPending}
            disabled={!selectedId || isFull}
            onPress={() => selectedId && addRecipient(selectedId)}
          />
        }
      >
        <View style={styles.body}>
          {isFull ? (
            <Typography level="body-sm" color="danger" variant="plain">
              {t("groupDm.groupFullCount", {
                current: existingIds.size,
                max: MAX_GROUP_RECIPIENTS,
              })}
            </Typography>
          ) : (
            <>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder={tSpace("invites.modal.searchFriends")}
              />
              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <SheetSections>
                  {suggestions.length === 0 ? (
                    <Typography level="body-sm" textColor="muted">
                      {search.trim()
                        ? tSpace("invites.modal.noResults")
                        : t("groupDm.noFriendsToAdd")}
                    </Typography>
                  ) : (
                    <SheetSection>
                      {suggestions.map((user) => (
                        <RecipientRow
                          key={user.id}
                          user={user}
                          selectionRole="radio"
                          checked={selectedId === user.id}
                          onPress={() =>
                            setSelectedId((previous) =>
                              previous === user.id ? null : user.id,
                            )
                          }
                        />
                      ))}
                    </SheetSection>
                  )}
                </SheetSections>
              </ScrollView>
            </>
          )}
        </View>
      </SheetPage>
    );
  },
);

const DMChannelCreatePage = observer(() => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<User[]>([]);
  const [groupName, setGroupName] = useState("");
  const suggestions = useRecipientSuggestions(search);
  const isGroup = selected.length > 1;
  const remaining = Math.max(0, MAX_NEW_MESSAGE_RECIPIENTS - selected.length);

  const toggleUser = (user: User) =>
    setSelected((previous) =>
      previous.some((entry) => entry.id === user.id)
        ? previous.filter((entry) => entry.id !== user.id)
        : [...previous, user],
    );

  const { mutate: create, isPending } = useMutation({
    mutationFn: () => {
      const recipientIds = selected.map((user) => user.id);
      return recipientIds.length === 1
        ? app.channels.openDM(recipientIds[0])
        : app.channels.openGroupDM({
            recipientIds,
            name: groupName.trim() || undefined,
          });
    },
    onSuccess: async (channel) => {
      await page.close();
      app.setDMDrawerOpen(false);
      navigate(`/@me/${channel.id}`);
    },
  });

  return (
    <SheetPage
      scrollable={false}
      footer={
        <View style={styles.footer}>
          {isGroup ? (
            <SheetField
              label={t("groupDm.manage.groupName")}
              value={groupName}
              onChangeText={setGroupName}
              autoCapitalize="sentences"
              placeholder={selected.map((user) => user.displayName).join(", ")}
            />
          ) : null}
          <Button
            color="primary"
            variant="solid"
            fullWidth
            disabled={
              isPending ||
              selected.length === 0 ||
              selected.length > MAX_NEW_MESSAGE_RECIPIENTS
            }
            onPress={() => create()}
          >
            {isGroup ? t("dm.createGroupMessage") : t("dm.createMessage")}
          </Button>
        </View>
      }
    >
      <View style={styles.body}>
        <Typography level="body-sm" textColor="muted">
          {t("dm.addFriendsHint", { count: remaining })}
        </Typography>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("dm.searchPeople")}
        />
        <ScrollView
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SheetSections>
            <SheetSection>
              {suggestions.map((user) => (
                <RecipientRow
                  key={user.id}
                  user={user}
                  selectionRole="checkbox"
                  checked={selected.some((entry) => entry.id === user.id)}
                  onPress={() => toggleUser(user)}
                />
              ))}
            </SheetSection>
          </SheetSections>
        </ScrollView>
      </View>
    </SheetPage>
  );
});

export function useGroupDMAddRecipientSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (channel: Channel) => {
      const remaining = Math.max(
        0,
        MAX_GROUP_RECIPIENTS - (channel.recipientIds?.length ?? 0),
      );
      show(<GroupDMAddRecipientPage channel={channel} />, {
        key: `group-dm-add-${channel.id}`,
        title: t("header.dm.addToGroup"),
        subtitle:
          remaining > 0
            ? t("groupDm.spotsRemaining", { count: remaining })
            : undefined,
        size: "tall",
      });
    },
    [show, t],
  );
}

export function useDMChannelCreateSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    () =>
      show(<DMChannelCreatePage />, {
        key: "dm-create",
        title: t("dm.createTitle"),
        size: "tall",
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  list: {
    flex: 1,
  },
  footer: {
    gap: 12,
  },
});
