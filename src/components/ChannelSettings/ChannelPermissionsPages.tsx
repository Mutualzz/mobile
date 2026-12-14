import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { Button } from "@components/Button";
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
  toggleOverwriteState,
  type OverwriteState,
} from "@mutualzz/client";
import {
  channelPermissionGroups,
  type PermissionChannelKind,
} from "@mutualzz/i18n";
import { ChannelType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import {
  CheckIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  PlusIcon,
  ShieldIcon,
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
    const draft = drafts.drafts.get(targetKey);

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

    if (!draft) return null;

    const removeTarget = () => {
      void drafts.remove(targetKey);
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
                      const setState = (next: OverwriteState) =>
                        drafts.update(
                          targetKey,
                          toggleOverwriteState(draft, item.flag, next),
                        );

                      return (
                        <SheetRow
                          key={item.flag}
                          label={item.label}
                          description={item.description}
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
            <SheetSection>
              <SheetRow
                label={tCommon("remove")}
                icon={TrashIcon}
                danger
                onPress={removeTarget}
              />
            </SheetSection>
            <SaveError drafts={drafts} />
          </SheetSections>
        </ScrollView>
      </SheetPage>
    );
  },
);

const AddTargetPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const openEditor = useOverwriteEditorPage();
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
          !drafts.drafts.has(`r:${role.id}`) &&
          (!query ||
            markdownToPlainText(role.name).toLowerCase().includes(query)),
      ) ?? [];
    const members =
      space?.members.all.filter(
        (member) =>
          !drafts.drafts.has(`u:${member.id}`) &&
          (!query ||
            member.displayName.toLowerCase().includes(query) ||
            member.user?.username.toLowerCase().includes(query)),
      ) ?? [];

    const pick = (id: string, kind: "role" | "member") => {
      const key = drafts.add(id, kind);
      openEditor(drafts, key, "replace");
    };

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
                      onPress={() => pick(role.id, "role")}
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
                      onPress={() => pick(member.id, "member")}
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

const ChannelPermissionsPage = observer(
  ({ drafts }: { drafts: ChannelOverwriteDrafts }) => {
    const { t } = useTranslation("space");
    const page = useSheetPage();
    const openEditor = useOverwriteEditorPage();
    const targets = drafts.targets;

    const openAddTarget = () =>
      page.push(<AddTargetPage drafts={drafts} />, {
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
            {targets.map((target) => (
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
          {targets.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("channels.permissions.noOverwritesYet")}
            </Typography>
          ) : null}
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
          avatar: target ? (
            <TargetStart drafts={drafts} target={target} />
          ) : undefined,
          name: target?.label ?? targetKey,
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
