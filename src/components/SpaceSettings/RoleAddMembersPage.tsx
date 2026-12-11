import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import { invalidateRoleMembers } from "@components/SpaceSettings/roleMembers";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const MAX_BULK_MEMBERS = 30;
const MEMBER_AVATAR_SIZE = 32;

const RoleAddMembersPage = observer(({ role }: { role: Role }) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const page = useSheetPage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [userIds, setUserIds] = useState<string[]>([]);
  const space = role.space;
  const me = space?.members.me;

  useEffect(() => {
    space?.members.requestRole(space.id);
  }, [space]);

  useEffect(() => {
    space?.members.search(search);
  }, [space, search]);

  const eligibleMembers =
    space?.members.all.filter(
      (member) =>
        !member.roles.has(role.id) &&
        (me?.canManageMember(member, "ManageRoles") ?? false),
    ) ?? [];

  const query = search.trim().toLowerCase();
  const members = query
    ? eligibleMembers.filter(
        (member) =>
          member.displayName.toLowerCase().includes(query) ||
          member.user?.username.toLowerCase().includes(query),
      )
    : eligibleMembers;

  const atSelectionLimit = userIds.length >= MAX_BULK_MEMBERS;

  const toggleUserId = (id: string) =>
    setUserIds((previous) => {
      if (previous.includes(id))
        return previous.filter((selectedId) => selectedId !== id);
      if (previous.length >= MAX_BULK_MEMBERS) return previous;
      return [...previous, id];
    });

  const { mutate: addMembers, isPending } = useMutation({
    mutationKey: ["add-role-members-bulk", role.id, userIds],
    mutationFn: () => role.addMembers(userIds),
    onSuccess: () => {
      void invalidateRoleMembers(queryClient, role.spaceId, role.id);
      app.toasts.success(
        t("roles.members.addSuccess", {
          count: userIds.length,
          roleName: markdownToPlainText(role.name),
        }),
      );
      void page.close();
    },
    onError: () => app.toasts.error(t("roles.members.addFailed")),
  });

  return (
    <SheetPage
      scrollable={false}
      footer={
        <SheetFooter
          label={
            userIds.length > 0
              ? t("actions.addMembersCount", { count: userIds.length })
              : tCommon("add")
          }
          pending={isPending}
          disabled={userIds.length === 0}
          onPress={() => addMembers()}
        />
      }
    >
      <View style={styles.body}>
        <InputDefault
          value={search}
          onChangeText={setSearch}
          placeholder={t("roles.members.searchPlaceholder")}
          autoCapitalize="none"
        />
        {userIds.length > 0 ? (
          <Typography level="body-xs" textColor="muted">
            {t("roles.members.selectedCount", {
              selected: userIds.length,
              max: MAX_BULK_MEMBERS,
            })}
          </Typography>
        ) : null}
        <ScrollView
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SheetSections>
            {eligibleMembers.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("roles.members.noEligible")}
              </Typography>
            ) : members.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("roles.members.emptySearch")}
              </Typography>
            ) : (
              <SheetSection>
                {members.map((member) => {
                  const selected = userIds.includes(member.id);
                  return (
                    <SheetRow
                      key={member.id}
                      label={member.displayName}
                      description={
                        member.user ? `@${member.user.username}` : undefined
                      }
                      start={
                        <UserAvatar
                          user={member.user}
                          size={MEMBER_AVATAR_SIZE}
                        />
                      }
                      selectionRole="checkbox"
                      checked={selected}
                      disabled={!selected && atSelectionLimit}
                      onPress={() => toggleUserId(member.id)}
                    />
                  );
                })}
              </SheetSection>
            )}
          </SheetSections>
        </ScrollView>
      </View>
    </SheetPage>
  );
});

export function useRoleAddMembersSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("space");

  return useCallback(
    (role: Role) =>
      show(<RoleAddMembersPage role={role} />, {
        key: `add-role-members-${role.id}`,
        title: t("actions.addMembers"),
        subtitle: t("roles.members.addDescription", {
          max: MAX_BULK_MEMBERS,
          roleName: markdownToPlainText(role.name),
        }),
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
});
