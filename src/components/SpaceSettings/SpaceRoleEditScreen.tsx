import type { RoleIconChange } from "@components/SpaceSettings/RoleIconPicker";
import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  pickEditable,
  type RoleEditable,
  toRoleUpdateBody,
} from "@components/SpaceSettings/roleEditable";
import {
  canAssignRole,
  getHierarchyContext,
} from "@components/SpaceSettings/roleHierarchy.utils";
import { useRoleMemberCounts } from "@components/SpaceSettings/roleMembers";
import { SpaceRoleEditDisplay } from "@components/SpaceSettings/SpaceRoleEditDisplay";
import { SpaceRoleEditManageMembers } from "@components/SpaceSettings/SpaceRoleEditManageMembers";
import { SpaceRoleEditPermissions } from "@components/SpaceSettings/SpaceRoleEditPermissions";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import {
  SettingsCard,
  SettingsTabs,
} from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError, normalizeJSON } from "@mutualzz/client";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import type { APIRole } from "@mutualzz/types";
import { formatColor, type ColorLike } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  LockIcon,
  RobotIcon,
  ShieldIcon,
  TrashIcon,
  UsersFourIcon,
} from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet } from "react-native";

type RoleTab = "display" | "permissions" | "members";

interface Props {
  space: Space;
  role: Role;
}

const RoleSwitcherIcon = observer(({ space, role }: Props) => {
  const { theme } = useTheme();

  return role.id === space.id ? (
    <UsersFourIcon
      weight="fill"
      size={18}
      color={formatColor(theme.typography.colors.primary)}
    />
  ) : (
    <ShieldIcon weight="fill" size={18} color={role.color} />
  );
});

const RoleSwitcherPage = observer(({ space, role }: Props) => {
  const { t } = useTranslation("space");
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const switchableRoles = [
    ...space.roles.byHierarchy.filter((option) => option.id !== space.id),
    ...(space.roles.everyone ? [space.roles.everyone] : []),
  ];

  const switchRole = async (roleId: string) => {
    await page.close();
    if (roleId === role.id) return;
    navigate(`/(tabs)/spaces/${space.id}/settings/roles/${roleId}`, {
      replace: true,
    });
  };

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {switchableRoles.map((option) => (
            <SheetRow
              key={option.id}
              label={
                option.id === space.id
                  ? t("roles.defaultPermissions")
                  : markdownToPlainText(option.name)
              }
              labelNode={
                option.id === space.id ? undefined : (
                  <RoleName
                    name={option.name}
                    spaceId={space.id}
                    textColor={option.color as ColorLike}
                  />
                )
              }
              start={<RoleSwitcherIcon space={space} role={option} />}
              selectionRole="radio"
              checked={option.id === role.id}
              onPress={() => void switchRole(option.id)}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

const draftChanged = (base: RoleEditable, draft: RoleEditable) =>
  (Object.keys(base) as (keyof RoleEditable)[]).some(
    (key) => base[key] !== draft[key],
  );

const draftDiff = (base: RoleEditable, draft: RoleEditable) =>
  Object.fromEntries(
    (Object.keys(base) as (keyof RoleEditable)[])
      .filter((key) => base[key] !== draft[key])
      .map((key) => [key, draft[key]]),
  ) as Partial<RoleEditable>;

export const SpaceRoleEditScreen = observer(({ space, role }: Props) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const { show } = useSheet();
  const isEveryone = role.id === space.id;
  const [tab, setTab] = useState<RoleTab>(
    isEveryone ? "permissions" : "display",
  );
  const [base, setBase] = useState<RoleEditable>(() => pickEditable(role));
  const [draft, setDraft] = useState<RoleEditable>(() => pickEditable(role));
  const { data: memberCounts } = useRoleMemberCounts(space.id);

  const hierarchyContext = getHierarchyContext(space, space.members.me);
  const canEdit =
    hierarchyContext.canManageRoles && canAssignRole(hierarchyContext, role);
  const [iconChange, setIconChange] = useState<RoleIconChange | null>(null);
  const dirty = draftChanged(base, draft) || iconChange !== null;
  const memberCount = memberCounts ? (memberCounts[role.id] ?? 0) : undefined;

  const saveIcon = (nextIcon: RoleIconChange) => {
    const iconPath = `/spaces/${space.id}/roles/${role.id}/icon`;

    if (nextIcon.type === "remove") return app.rest.delete<APIRole>(iconPath);

    if (nextIcon.type === "upload") {
      const formData = new FormData();
      formData.append("icon", {
        uri: nextIcon.uri,
        type: nextIcon.mime,
        name: `role-icon.${nextIcon.mime.split("/")[1] ?? "png"}`,
      } as unknown as Blob);
      return app.rest.putFormData<APIRole>(iconPath, formData);
    }

    if (nextIcon.type === "unicode")
      return app.rest.put<APIRole>(iconPath, { unicodeEmoji: nextIcon.emoji });

    return app.rest.put<APIRole>(iconPath, { emojiId: nextIcon.emojiId });
  };

  const { mutate: updateRole, isPending: updatingRole } = useMutation({
    mutationKey: ["update-role", role.id],
    mutationFn: async () => {
      const changes = draftDiff(base, draft);
      let latest: APIRole | null = null;

      if (Object.keys(changes).length > 0)
        latest = await app.rest.patch<APIRole>(
          `/spaces/${space.id}/roles/${role.id}`,
          normalizeJSON(toRoleUpdateBody(changes, draft)),
        );

      if (iconChange) latest = await saveIcon(iconChange);

      return latest;
    },
    onSuccess: (data) => {
      if (data) space.roles.update(data);
      setIconChange(null);
      const next = pickEditable(space.roles.get(role.id) ?? role);
      setBase(next);
      setDraft(next);
    },
    onError: () => app.toasts.error(t("roles.saveFailed")),
  });

  const change = (changes: Partial<RoleEditable>) =>
    setDraft((previous) => ({ ...previous, ...changes }));

  const confirmDelete = async () => {
    const confirmed = await app.dialogs.confirm({
      title: t("roles.delete.title"),
      description: t("roles.delete.confirm", {
        name: markdownToPlainText(role.name),
      }),
      confirmLabel: t("actions.deleteRole"),
      danger: true,
    });
    if (!confirmed) return;

    try {
      await role.delete();
      router.back();
    } catch (error) {
      app.toasts.error(formatRestError(error, tCommon("errors.unknown")));
    }
  };

  const openSwitcher = () =>
    show(<RoleSwitcherPage space={space} role={role} />, {
      key: `role-switcher-${space.id}`,
      title: t(spacePageTitleKeys.roles),
      size: "tall",
    });

  const membersLabel = t("roles.tabs.members");
  const tabs: { id: RoleTab; label: string }[] = [
    { id: "display", label: t("roles.tabs.display") },
    { id: "permissions", label: t("roles.tabs.permissions") },
    {
      id: "members",
      label:
        memberCount === undefined
          ? membersLabel
          : `${membersLabel} (${memberCount})`,
    },
  ];

  return (
    <SpaceSettingsScreen
      title={t(spacePageTitleKeys.roles)}
      contentStyle={{ flex: 1 }}
      headerRight={
        canEdit && !isEveryone && !role.botUserId ? (
          <IconButton
            size="sm"
            color="danger"
            variant="plain"
            accessibilityLabel={t("actions.deleteRole")}
            onPress={() => void confirmDelete()}
          >
            <TrashIcon weight="fill" />
          </IconButton>
        ) : undefined
      }
    >
      <SettingsDraft
        dirty={dirty}
        saving={updatingRole}
        canSave={draft.name.trim() !== ""}
        onSave={() => updateRole()}
        onReset={() => {
          setDraft(base);
          setIconChange(null);
        }}
      />

      <Box style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(spacePageTitleKeys.roles)}
          accessibilityValue={{
            text: isEveryone
              ? t("roles.defaultPermissions")
              : markdownToPlainText(role.name),
          }}
          onPress={openSwitcher}
        >
          <Paper variant="soft" style={styles.switcher}>
            <RoleSwitcherIcon space={space} role={role} />
            <Box style={styles.switcherLabel}>
              {isEveryone ? (
                <Typography level="body-md" weight={700} truncate="single">
                  {t("roles.defaultPermissions")}
                </Typography>
              ) : (
                <RoleName
                  name={role.name}
                  spaceId={space.id}
                  level="body-md"
                  textStyle={{ fontWeight: "700" }}
                />
              )}
            </Box>
            <CaretDownIcon
              size={14}
              weight="bold"
              color={theme.typography.colors.muted}
            />
          </Paper>
        </Pressable>

        {!canEdit ? (
          <SettingsCard style={styles.readOnly}>
            <LockIcon
              weight="fill"
              size={16}
              color={formatColor(theme.typography.colors.primary)}
            />
            <Typography level="body-sm" textColor="muted" style={styles.flex}>
              {t("roles.hierarchy.cantEditRole")}
            </Typography>
          </SettingsCard>
        ) : null}

        {role.botUserId ? (
          <SettingsCard style={styles.readOnly}>
            <RobotIcon
              weight="fill"
              size={16}
              color={formatColor(theme.typography.colors.primary)}
            />
            <Typography level="body-sm" textColor="muted" style={styles.flex}>
              {t("roles.botRole")}
            </Typography>
          </SettingsCard>
        ) : null}
      </Box>

      {!isEveryone ? (
        <SettingsTabs
          tabs={tabs}
          value={tab}
          onChange={(id) => setTab(id as RoleTab)}
        />
      ) : null}

      {tab === "display" ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <SpaceRoleEditDisplay
            role={role}
            changes={draft}
            iconChange={iconChange}
            disabled={!canEdit}
            onChange={change}
            onIconChange={setIconChange}
          />
        </ScrollView>
      ) : null}
      {tab === "permissions" ? (
        <SpaceRoleEditPermissions
          changes={draft}
          disabled={!canEdit}
          onChange={change}
        />
      ) : null}
      {tab === "members" ? (
        <SpaceRoleEditManageMembers
          space={space}
          role={role}
          canEdit={canEdit && !role.botUserId}
        />
      ) : null}
    </SpaceSettingsScreen>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  top: {
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  switcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  switcherLabel: {
    flex: 1,
    minWidth: 0,
  },
  readOnly: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
});
