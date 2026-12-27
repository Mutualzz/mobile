import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import type {
  ChannelOverwriteDrafts,
  OverwriteTarget,
} from "@components/ChannelSettings/channelOverwriteDrafts";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { type PermissionFlag } from "@mutualzz/bitfield";
import {
  filterPermissionGroups,
  getOverwriteState,
  makeOverwriteKey,
  toggleOverwriteState,
  type ChannelAccessEntry,
  type OverwriteState,
} from "@mutualzz/client";
import {
  channelPermissionGroups,
  type PermissionChannelKind,
} from "@mutualzz/i18n";
import { ChannelType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import {
  ArrowsClockwiseIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  PlusIcon,
  ShieldIcon,
  SlidersHorizontalIcon,
  TrashIcon,
  XIcon,
  type IconProps,
} from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

const CHANNEL_TYPE_KIND: Partial<Record<ChannelType, PermissionChannelKind>> = {
  [ChannelType.Text]: "text",
  [ChannelType.Forum]: "text",
  [ChannelType.Voice]: "voice",
  [ChannelType.Category]: "category",
};

const MEMBER_PICKER_PAGE_SIZE = 50;
const JUMP_DELAY_MS = 50;
const TARGET_AVATAR_SIZE = 24;
const DIRTY_DOT_SIZE = 6;
const ACTIVE_ALPHA = 13;
const INACTIVE_ALPHA = 33;

const TargetStart = observer(
  ({
    drafts,
    target,
  }: {
    drafts: ChannelOverwriteDrafts;
    target: OverwriteTarget;
  }) => {
    const { theme } = useTheme();

    if (target.kind === "role") {
      return (
        <ShieldIcon
          size={20}
          weight="fill"
          color={target.color || theme.colors.info}
        />
      );
    }

    const member = drafts.channel.space?.members.get(target.id);
    return <UserAvatar user={member?.user} size={TARGET_AVATAR_SIZE} />;
  },
);

const DirtyDot = () => {
  const { theme } = useTheme();
  return (
    <View
      style={[styles.dirtyDot, { backgroundColor: theme.colors.warning }]}
    />
  );
};

const OverwriteFooter = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t: tCommon } = useTranslation("common");
    const { t } = useTranslation("space");

    return (
      <View style={styles.footerRow}>
        <Button
          color="neutral"
          variant="soft"
          expand
          disabled={drafts.saving}
          onPress={drafts.reset}
        >
          {tCommon("reset")}
        </Button>
        <Button
          color="primary"
          variant="solid"
          expand
          disabled={drafts.saving}
          onPress={() => void drafts.saveAll(t("profile.genericError"))}
        >
          {tCommon("save")}
        </Button>
      </View>
    );
  },
);

const SaveError = observer(({ drafts }: { drafts: ChannelOverwriteDrafts }) =>
  drafts.error ? (
    <Typography level="body-sm" color="danger" variant="plain">
      {drafts.error}
    </Typography>
  ) : null,
);

interface TrioButtonProps {
  state: OverwriteState;
  active: boolean;
  Icon: ComponentType<IconProps>;
  accessibilityLabel: string;
  onPress: () => void;
}

const TrioButton = ({
  state,
  active,
  Icon,
  accessibilityLabel,
  onPress,
}: TrioButtonProps) => {
  const { theme } = useTheme();
  const toggleSize = useScaledSquareSize(28);
  const color =
    state === "allow"
      ? theme.colors.success
      : state === "deny"
        ? theme.colors.danger
        : theme.typography.colors.muted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.trioButton,
        {
          width: toggleSize,
          height: toggleSize,
          borderColor: active
            ? color
            : formatColor(color, { alpha: INACTIVE_ALPHA, format: "hexa" }),
          backgroundColor: active
            ? formatColor(color, { alpha: ACTIVE_ALPHA, format: "hexa" })
            : "transparent",
        },
      ]}
    >
      <Icon size={14} weight="bold" color={active ? color : undefined} />
    </Pressable>
  );
};

const OverwriteEditorPage = observer(
  ({
    drafts,
    targetKey,
  }: {
    drafts: ChannelOverwriteDrafts;
    targetKey: string;
  }) => {
    const { t } = useTranslation("space");
    const { t: tCommon } = useTranslation("common");
    const page = useSheetPage();
    const [search, setSearch] = useState("");
    const scrollRef = useRef<ScrollView>(null);
    const categoryOffsets = useRef<Record<string, number>>({});
    const draft = drafts.draft(targetKey);
    const canRemove =
      targetKey !== drafts.everyoneKey && drafts.drafts.has(targetKey);

    const permissionGroups = useMemo(() => {
      const kind = CHANNEL_TYPE_KIND[drafts.channel.type];
      if (!kind) return [];
      return channelPermissionGroups
        .filter((group) => group.channelTypes.includes(kind))
        .map((group) => ({
          id: group.id,
          title: t(group.titleKey),
          items: group.items.map((item) => ({
            flag: item.flag as PermissionFlag,
            label: t(item.labelKey),
            description: t(item.descriptionKey),
          })),
        }));
    }, [drafts.channel.type, t]);

    const filteredGroups = filterPermissionGroups(permissionGroups, search);

    const jumpToCategory = (categoryId: string) => {
      setSearch("");
      setTimeout(() => {
        const offset = categoryOffsets.current[categoryId];
        if (offset === undefined) return;
        scrollRef.current?.scrollTo({ y: Math.max(offset - 8, 0) });
      }, JUMP_DELAY_MS);
    };

    const removeTarget = () => {
      drafts.remove(targetKey);
      page.pop();
    };

    return (
      <SheetPage
        scrollable={false}
        footer={
          drafts.isDirty ? <OverwriteFooter drafts={drafts} /> : undefined
        }
      >
        <View style={styles.editorControls}>
          <InputDefault
            fullWidth
            value={search}
            onChangeText={setSearch}
            placeholder={t("roles.permissions.searchPlaceholder")}
            accessibilityLabel={t("roles.permissions.searchPlaceholder")}
            startDecorator={<MagnifyingGlassIcon size={16} />}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {permissionGroups.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              accessibilityLabel={t("roles.permissions.jumpToCategory")}
              contentContainerStyle={styles.jumpChips}
            >
              {permissionGroups.map((group) => (
                <Button
                  key={group.id}
                  size="sm"
                  variant="soft"
                  color="neutral"
                  onPress={() => jumpToCategory(group.id)}
                >
                  {group.title}
                </Button>
              ))}
            </ScrollView>
          ) : null}
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.editorScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <SheetSections>
            {filteredGroups.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("roles.permissions.emptySearch")}
              </Typography>
            ) : (
              filteredGroups.map((group) => (
                <View
                  key={group.id}
                  onLayout={(event) => {
                    categoryOffsets.current[group.id] =
                      event.nativeEvent.layout.y;
                  }}
                >
                  <SheetSection label={group.title}>
                    {group.items.map((item) => {
                      const current = getOverwriteState(draft, item.flag);
                      const inherited = drafts.inheritedState(
                        targetKey,
                        item.flag,
                      );
                      const showInherited =
                        current === "neutral" && inherited !== "neutral";
                      const setState = (next: OverwriteState) =>
                        drafts.update(
                          targetKey,
                          toggleOverwriteState(draft, item.flag, next),
                        );

                      return (
                        <SheetRow
                          key={item.flag}
                          label={item.label}
                          descriptionNode={
                            <Box gap={0.5}>
                              <Typography level="body-xs" textColor="muted">
                                {item.description}
                              </Typography>
                              {showInherited ? (
                                <Typography
                                  level="body-xs"
                                  variant="plain"
                                  color={
                                    inherited === "allow" ? "success" : "danger"
                                  }
                                >
                                  {t(
                                    inherited === "allow"
                                      ? "channels.permissions.inheritedAllow"
                                      : "channels.permissions.inheritedDeny",
                                  )}
                                </Typography>
                              ) : null}
                            </Box>
                          }
                          end={
                            <View style={styles.trio}>
                              <TrioButton
                                state="allow"
                                active={current === "allow"}
                                Icon={CheckIcon}
                                accessibilityLabel={tCommon(
                                  "a11y.allowPermission",
                                  { label: item.label },
                                )}
                                onPress={() => setState("allow")}
                              />
                              <TrioButton
                                state="neutral"
                                active={current === "neutral"}
                                Icon={MinusIcon}
                                accessibilityLabel={tCommon(
                                  "a11y.neutralPermission",
                                  { label: item.label },
                                )}
                                onPress={() => setState("neutral")}
                              />
                              <TrioButton
                                state="deny"
                                active={current === "deny"}
                                Icon={XIcon}
                                accessibilityLabel={tCommon(
                                  "a11y.denyPermission",
                                  {
                                    label: item.label,
                                  },
                                )}
                                onPress={() => setState("deny")}
                              />
                            </View>
                          }
                        />
                      );
                    })}
                  </SheetSection>
                </View>
              ))
            )}
            {canRemove ? (
              <SheetSection>
                <SheetRow
                  label={tCommon("remove")}
                  icon={TrashIcon}
                  danger
                  onPress={removeTarget}
                />
              </SheetSection>
            ) : null}
            <SaveError drafts={drafts} />
          </SheetSections>
        </ScrollView>
      </SheetPage>
    );
  },
);

const AddTargetPage = observer(
  ({
    drafts,
    existingKeys,
    onPick,
  }: {
    drafts: ChannelOverwriteDrafts;
    existingKeys: Set<string>;
    onPick: (id: string, kind: "role" | "member") => void;
  }) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const [search, setSearch] = useState("");
    const space = drafts.channel.space;

    useEffect(() => {
      space?.members.requestSome(MEMBER_PICKER_PAGE_SIZE);
    }, [space]);

    useEffect(() => {
      space?.members.search(search);
    }, [space, search]);

    const query = search.trim().toLowerCase();
    const roles =
      space?.roles.assignable.filter(
        (role) =>
          !existingKeys.has(makeOverwriteKey(role.id, "role")) &&
          (!query ||
            markdownToPlainText(role.name).toLowerCase().includes(query)),
      ) ?? [];
    const members =
      space?.members.all.filter(
        (member) =>
          !existingKeys.has(makeOverwriteKey(member.id, "member")) &&
          (!query ||
            member.displayName.toLowerCase().includes(query) ||
            member.user?.username.toLowerCase().includes(query)),
      ) ?? [];

    return (
      <SheetPage scrollable={false}>
        <View style={styles.addTargetBody}>
          <InputDefault
            value={search}
            onChangeText={setSearch}
            placeholder={t("channels.searchTargets")}
          />
          <ScrollView
            style={styles.addTargetList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <SheetSections>
              {roles.length > 0 ? (
                <SheetSection label={t("channels.permissions.roles")}>
                  {roles.map((role) => (
                    <SheetRow
                      key={role.id}
                      label={markdownToPlainText(role.name)}
                      labelNode={
                        <RoleName name={role.name} spaceId={role.spaceId} />
                      }
                      start={
                        <ShieldIcon
                          size={20}
                          weight="fill"
                          color={role.color || theme.colors.info}
                        />
                      }
                      onPress={() => onPick(role.id, "role")}
                    />
                  ))}
                </SheetSection>
              ) : null}
              {members.length > 0 ? (
                <SheetSection label={t("channels.permissions.members")}>
                  {members.map((member) => (
                    <SheetRow
                      key={member.id}
                      label={member.displayName}
                      description={
                        member.user ? `@${member.user.username}` : undefined
                      }
                      start={
                        <UserAvatar
                          user={member.user}
                          size={TARGET_AVATAR_SIZE}
                        />
                      }
                      onPress={() => onPick(member.id, "member")}
                    />
                  ))}
                </SheetSection>
              ) : null}
              {roles.length === 0 && members.length === 0 ? (
                <Typography level="body-sm" textColor="muted">
                  {t("channels.permissions.noResults")}
                </Typography>
              ) : null}
            </SheetSections>
          </ScrollView>
        </View>
      </SheetPage>
    );
  },
);

const AddOverwriteTargetPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const openEditor = useOverwriteEditorPage();

    return (
      <AddTargetPage
        drafts={drafts}
        existingKeys={new Set([drafts.everyoneKey, ...drafts.drafts.keys()])}
        onPick={(id, kind) =>
          openEditor(drafts, drafts.add(id, kind), "replace")
        }
      />
    );
  },
);

const AddAccessTargetPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const page = useSheetPage();
    const ownerId = drafts.channel.space?.ownerId;

    return (
      <AddTargetPage
        drafts={drafts}
        existingKeys={
          new Set([
            drafts.everyoneKey,
            ...(ownerId ? [makeOverwriteKey(ownerId, "member")] : []),
            ...drafts.access.entries.map((entry) => entry.key),
          ])
        }
        onPick={(id, kind) => {
          drafts.grant(id, kind);
          page.pop();
        }}
      />
    );
  },
);

const AccessRow = observer(
  ({
    drafts,
    entry,
    note,
  }: {
    drafts: ChannelOverwriteDrafts;
    entry: Pick<ChannelAccessEntry, "key" | "isAdministrator">;
    note?: string;
  }) => {
    const { t } = useTranslation("space");
    const target = drafts.target(entry.key);
    const removeLabel = t("channels.permissions.removeAccess");

    return (
      <SheetRow
        label={target.label}
        labelNode={
          target.roleName ? (
            <RoleName name={target.roleName} spaceId={drafts.channel.spaceId} />
          ) : undefined
        }
        description={note}
        start={<TargetStart drafts={drafts} target={target} />}
        end={
          note ? null : (
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              accessibilityLabel={`${removeLabel}, ${target.label}`}
              disabled={drafts.saving}
              onPress={() => drafts.revoke(entry.key)}
            >
              <XIcon weight="bold" />
            </IconButton>
          )
        }
      />
    );
  },
);

const AccessSections = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation(["space", "chat"]);
    const page = useSheetPage();
    const { channel, access } = drafts;
    const { space, isCategory } = channel;
    if (!space) return null;

    const roleEntries = access.entries
      .filter((entry) => entry.kind === "role")
      .sort(
        (first, second) =>
          (space.roles.get(second.id)?.position ?? 0) -
          (space.roles.get(first.id)?.position ?? 0),
      );
    const memberEntries = access.entries.filter(
      (entry) => entry.kind === "member" && entry.id !== space.ownerId,
    );

    const openAddAccess = () =>
      page.push(<AddAccessTargetPage drafts={drafts} />, {
        key: `channel-access-add-${channel.id}`,
        title: t("space:channels.permissions.addTargets"),
        subtitle: t("space:channels.permissions.selectTargetHint"),
        size: "tall",
      });

    return (
      <>
        <SheetSection>
          <SheetRow
            label={t(
              isCategory
                ? "space:channels.permissions.privateCategory"
                : "space:channels.permissions.private",
            )}
            description={t(
              isCategory
                ? "space:channels.permissions.privateCategoryHint"
                : "space:channels.permissions.privateHint",
            )}
            switchValue={access.isPrivate}
            disabled={drafts.saving}
            onPress={() => drafts.setPrivate(!access.isPrivate)}
          />
        </SheetSection>
        {access.isPrivate ? (
          <>
            <SheetSection label={t("space:channels.permissions.whoCanAccess")}>
              <SheetRow
                label={t("space:channels.permissions.addTargets")}
                icon={PlusIcon}
                disabled={drafts.saving}
                onPress={openAddAccess}
              />
            </SheetSection>
            <SheetSection label={t("space:channels.permissions.roles")}>
              {roleEntries.map((entry) => (
                <AccessRow
                  key={entry.key}
                  drafts={drafts}
                  entry={entry}
                  note={
                    entry.isAdministrator
                      ? t("space:roles.permissions.flags.Administrator.label")
                      : undefined
                  }
                />
              ))}
            </SheetSection>
            <SheetSection label={t("space:channels.permissions.members")}>
              <SheetRow
                label={
                  space.members.get(space.ownerId)?.displayName ??
                  space.owner?.displayName ??
                  space.ownerId
                }
                description={t("chat:owner")}
                start={
                  <UserAvatar
                    user={space.members.get(space.ownerId)?.user ?? space.owner}
                    size={TARGET_AVATAR_SIZE}
                  />
                }
              />
              {memberEntries.map((entry) => (
                <AccessRow key={entry.key} drafts={drafts} entry={entry} />
              ))}
            </SheetSection>
          </>
        ) : null}
      </>
    );
  },
);

const CategorySyncSection = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation("space");
    if (!drafts.category) return null;
    const category = markdownToPlainText(drafts.category.name ?? "");

    return (
      <SheetSection>
        <SheetRow
          label={t(
            drafts.isSynced
              ? "channels.permissions.synced"
              : "channels.permissions.notSynced",
            { category },
          )}
          description={t(
            drafts.isSynced
              ? "channels.permissions.syncedHint"
              : "channels.permissions.notSyncedHint",
          )}
        />
        {drafts.isSynced ? null : (
          <SheetRow
            label={t("channels.permissions.sync")}
            icon={ArrowsClockwiseIcon}
            disabled={drafts.saving}
            onPress={drafts.syncWithCategory}
          />
        )}
      </SheetSection>
    );
  },
);

const ChannelPermissionsPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation("space");
    const page = useSheetPage();

    const openAdvanced = () =>
      page.push(<AdvancedPermissionsPage drafts={drafts} />, {
        key: `channel-permissions-advanced-${drafts.channel.id}`,
        title: t("channels.permissions.advanced"),
        size: "tall",
      });

    return (
      <SheetPage
        footer={
          drafts.isDirty ? <OverwriteFooter drafts={drafts} /> : undefined
        }
      >
        <SheetSections>
          <CategorySyncSection drafts={drafts} />
          <AccessSections drafts={drafts} />
          <SheetSection>
            <SheetRow
              label={t("channels.permissions.advanced")}
              icon={SlidersHorizontalIcon}
              caret
              onPress={openAdvanced}
            />
          </SheetSection>
          <SaveError drafts={drafts} />
        </SheetSections>
      </SheetPage>
    );
  },
);

const AdvancedPermissionsPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation("space");
    const page = useSheetPage();
    const openEditor = useOverwriteEditorPage();

    const openAddTarget = () =>
      page.push(<AddOverwriteTargetPage drafts={drafts} />, {
        key: `channel-overwrite-add-${drafts.channel.id}`,
        title: t("channels.permissions.addOverwrite"),
        subtitle: t("channels.permissions.selectTargetHint"),
        size: "tall",
      });

    return (
      <SheetPage
        footer={
          drafts.isDirty ? <OverwriteFooter drafts={drafts} /> : undefined
        }
      >
        <SheetSections>
          <SheetSection label={t("channels.overwrites")}>
            {drafts.targets.map((target) => (
              <SheetRow
                key={target.key}
                label={target.label}
                labelNode={
                  target.roleName ? (
                    <RoleName
                      name={target.roleName}
                      spaceId={drafts.channel.spaceId}
                    />
                  ) : undefined
                }
                start={<TargetStart drafts={drafts} target={target} />}
                end={drafts.dirtyKeys.has(target.key) ? <DirtyDot /> : null}
                caret
                onPress={() => openEditor(drafts, target.key, "push")}
              />
            ))}
            <SheetRow
              label={t("channels.permissions.addOverwrite")}
              icon={PlusIcon}
              onPress={openAddTarget}
            />
          </SheetSection>
          <SaveError drafts={drafts} />
        </SheetSections>
      </SheetPage>
    );
  },
);

function useOverwriteEditorPage() {
  const { push, replace } = useSheetPage();

  return useCallback(
    (
      drafts: ChannelOverwriteDrafts,
      targetKey: string,
      mode: "push" | "replace",
    ) => {
      const target = drafts.target(targetKey);
      const open = mode === "push" ? push : replace;
      open(<OverwriteEditorPage drafts={drafts} targetKey={targetKey} />, {
        key: `channel-overwrite-${drafts.channel.id}-${targetKey}`,
        header: "entity",
        size: "tall",
        entity: {
          avatar: <TargetStart drafts={drafts} target={target} />,
          name: target.label,
        },
      });
    },
    [push, replace],
  );
}

export function useChannelPermissionsPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (drafts: ChannelOverwriteDrafts) =>
      push(<ChannelPermissionsPage drafts={drafts} />, {
        key: `channel-permissions-${drafts.channel.id}`,
        title: t("channels.pages.permissions"),
        subtitle: drafts.channel.isCategory
          ? markdownToPlainText(drafts.channel.name)
          : `#${markdownToPlainText(drafts.channel.name)}`,
        subtitleNode: (
          <ChannelName
            hash={!drafts.channel.isCategory}
            name={drafts.channel.name}
            spaceId={drafts.channel.spaceId}
            level="body-xs"
            textColor="muted"
          />
        ),
        size: "tall",
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  dirtyDot: {
    width: DIRTY_DOT_SIZE,
    height: DIRTY_DOT_SIZE,
    borderRadius: DIRTY_DOT_SIZE / 2,
  },
  footerRow: {
    flexDirection: "row",
    gap: 8,
  },
  trio: {
    flexDirection: "row",
    gap: 6,
  },
  trioButton: {
    borderRadius: 8,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  editorControls: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  jumpChips: {
    gap: 6,
  },
  editorScroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  addTargetBody: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  addTargetList: {
    flex: 1,
  },
});
