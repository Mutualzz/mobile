import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffAuditList } from "@components/Staff/StaffAuditList";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { StaffNotes } from "@components/Staff/StaffNotes";
import { StaffReportsSection } from "@components/Staff/StaffReportsSection";
import { SpaceAuditLogList } from "@components/SpaceAuditLog/SpaceAuditLogList";
import {
  type StaffSpaceActionMode,
  useStaffSpaceSheets,
} from "@components/Staff/StaffSpacePages";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import {
  BitField,
  canSpaceUseVanity,
  spaceFlags,
  staffToggleableSpaceFlags,
  type StaffToggleableSpaceFlag,
} from "@mutualzz/bitfield";
import type { APIStaffSpace } from "@mutualzz/types";
import { Divider, Switch, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { StaffLinkSignalSection } from "@components/Staff/linkSignals/StaffLinkSignalSection";

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <>
    <Divider lineColor="muted" style={styles.sectionDivider} />
    <View style={styles.section}>
      <Typography level="body-md" weight={700}>
        {title}
      </Typography>
      {children}
    </View>
  </>
);

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <View style={styles.detailRow}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {typeof children === "string" ? (
      <Typography level="body-xs" style={styles.detailValue}>
        {children}
      </Typography>
    ) : (
      children
    )}
  </View>
);

export default observer(function StaffSpaceScreen() {
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate, back } = useAppNavigation();
  const queryClient = useQueryClient();
  const { openAction, openVanity } = useStaffSpaceSheets();
  const { spaceId = "" } = useLocalSearchParams<{ spaceId: string }>();
  const spaceQueryKey = ["staff-space", spaceId];

  const {
    data: space,
    isLoading,
    error,
  } = useQuery({
    queryKey: spaceQueryKey,
    queryFn: async () => {
      const ack = await app.gateway.getStaffSpace(spaceId);
      if (!ack.ok) throw new Error(ack.message);
      return ack.space;
    },
    enabled: isStaff && !!spaceId,
  });

  const invalidateLists = () => {
    void queryClient.invalidateQueries({ queryKey: ["staff-spaces"] });
    void queryClient.invalidateQueries({ queryKey: ["staff-all-actions"] });
    void queryClient.invalidateQueries({
      queryKey: ["staff-space-actions", spaceId],
    });
  };

  const handleUpdated = (updated: APIStaffSpace) => {
    queryClient.setQueryData<APIStaffSpace>(spaceQueryKey, updated);
    invalidateLists();
  };

  const handleDeleted = () => {
    invalidateLists();
    back();
  };

  const { mutate: setFlag, isPending: settingFlag } = useMutation({
    mutationKey: ["staff-set-space-flag", spaceId],
    mutationFn: async ({
      flag,
      enabled,
    }: {
      flag: StaffToggleableSpaceFlag;
      enabled: boolean;
    }) => {
      const ack = await app.gateway.setStaffSpaceFlag(spaceId, flag, enabled);
      if (!ack.ok) throw new Error(ack.message);
      return ack;
    },
    onSuccess: (ack) => space && handleUpdated({ ...space, flags: ack.flags }),
    onError: (exception) =>
      app.toasts.error(exception.message || t("spaces.updateError")),
  });

  const { mutate: setNsfw, isPending: settingNsfw } = useMutation({
    mutationKey: ["staff-set-space-nsfw", spaceId],
    mutationFn: (change: { nsfw: boolean; locked: boolean }) =>
      app.rest.put<{ spaceId: string; nsfw: boolean; flags: string }>(
        `/staff/spaces/${spaceId}/nsfw`,
        change,
      ),
    onSuccess: (result) =>
      space &&
      handleUpdated({
        ...space,
        nsfw: result.nsfw,
        flags: BigInt(result.flags),
      }),
    onError: (exception) =>
      app.toasts.error(exception.message || t("spaces.updateError")),
  });

  if (!isStaff) return null;

  const renderBody = () => {
    if (isLoading) return <ListSkeleton label={t("home.loading")} count={4} />;

    if (!space || error)
      return (
        <Typography level="body-sm" textColor="muted">
          {error?.message || t("space.notFound")}
        </Typography>
      );

    const flags = BitField.fromString(spaceFlags, space.flags.toString());
    const isLockedDown = flags.has("Lockdown");
    const nsfwLocked = space.nsfw && flags.has("NsfwLocked");
    const nsfwRows = [
      {
        key: "marked",
        label: t("spaces.nsfw.marked"),
        checked: space.nsfw,
        disabled: settingNsfw,
        toggle: () =>
          setNsfw({ nsfw: !space.nsfw, locked: !space.nsfw && nsfwLocked }),
      },
      {
        key: "locked",
        label: t("spaces.nsfw.locked"),
        checked: nsfwLocked,
        disabled: settingNsfw || !space.nsfw,
        toggle: () => setNsfw({ nsfw: true, locked: !nsfwLocked }),
      },
    ];
    const ownerName =
      space.owner?.globalName || space.owner?.username || space.ownerId;
    const vanityUrl = space.vanityCode ? `/invite/${space.vanityCode}` : null;
    const vanityLabel = !vanityUrl
      ? t("space.info.none")
      : canSpaceUseVanity(space.flags)
        ? vanityUrl
        : t("space.info.vanityInactive", { url: vanityUrl });
    const actionHandlers = {
      onUpdated: handleUpdated,
      onDeleted: handleDeleted,
    };
    const runAction = (mode: StaffSpaceActionMode) =>
      openAction(space, mode, actionHandlers);

    return (
      <>
        <View style={styles.hero}>
          <SpaceIcon space={space} size={56} />
          <View style={styles.heroText}>
            <View style={styles.nameRow}>
              <Typography
                level="title-md"
                truncate="single"
                style={styles.shrink}
              >
                {space.name}
              </Typography>
              <SpaceBadge flags={space.flags} size={18} />
            </View>
            <Typography level="body-sm" textColor="muted" truncate="single">
              {space.id}
            </Typography>
          </View>
        </View>

        <StaffLinkSignalSection subjectType="space" subjectId={space.id} />

        <Section title={t("sections.info")}>
          <DetailRow label={t("space.info.spaceId")}>{space.id}</DetailRow>
          <DetailRow label={t("space.info.owner")}>
            <Button
              size="sm"
              variant="soft"
              onPress={() =>
                navigate({
                  pathname: "/staff/users/[userId]",
                  params: { userId: space.ownerId },
                })
              }
            >
              {ownerName}
            </Button>
          </DetailRow>
          <DetailRow label={t("space.info.members")}>
            {space.memberCount.toLocaleString()}
          </DetailRow>
          <DetailRow label={t("user.info.created")}>
            {dayjs(space.createdAt).format("MMM D, YYYY h:mm A")}
          </DetailRow>
          <DetailRow label={tSpace("vanity.title")}>{vanityLabel}</DetailRow>
          <DetailRow label={t("space.info.lockedDown")}>
            {isLockedDown ? t("user.info.yes") : t("user.info.no")}
          </DetailRow>
          <Typography level="body-xs" textColor="muted">
            {t("space.info.description")}
          </Typography>
          <Typography level="body-sm">
            {space.description || t("space.info.none")}
          </Typography>
        </Section>

        <Section title={t("sections.flags")}>
          <Typography level="body-sm" textColor="muted">
            {flags.toArray().length
              ? flags.toArray().join(", ")
              : t("user.flags.none")}
          </Typography>
          <Typography level="body-sm" weight={600}>
            {t("spaces.nsfw.title")}
          </Typography>
          {nsfwRows.map((row, index) => (
            <Fragment key={row.key}>
              <Pressable
                disabled={row.disabled}
                accessibilityRole="switch"
                accessibilityState={{
                  checked: row.checked,
                  disabled: row.disabled,
                }}
                onPress={row.toggle}
                style={styles.flagRow}
              >
                <Typography level="body-sm">{row.label}</Typography>
                <Switch
                  checked={row.checked}
                  disabled={row.disabled}
                  onChange={row.toggle}
                />
              </Pressable>
              {index < nsfwRows.length - 1 ? (
                <Divider lineColor="muted" style={styles.rowDivider} />
              ) : null}
            </Fragment>
          ))}
          {app.account?.isFounder ? (
            <>
              <Typography level="body-sm" weight={600}>
                {t("user.flags.manage")}
              </Typography>
              {staffToggleableSpaceFlags.map((flag, index) => (
                <Fragment key={flag}>
                  <Pressable
                    disabled={settingFlag}
                    accessibilityRole="switch"
                    accessibilityState={{
                      checked: flags.has(flag),
                      disabled: settingFlag,
                    }}
                    onPress={() => setFlag({ flag, enabled: !flags.has(flag) })}
                    style={styles.flagRow}
                  >
                    <Typography level="body-sm">{flag}</Typography>
                    <Switch
                      checked={flags.has(flag)}
                      disabled={settingFlag}
                      onChange={() =>
                        setFlag({ flag, enabled: !flags.has(flag) })
                      }
                    />
                  </Pressable>
                  {index < staffToggleableSpaceFlags.length - 1 ? (
                    <Divider lineColor="muted" style={styles.rowDivider} />
                  ) : null}
                </Fragment>
              ))}
            </>
          ) : null}
        </Section>

        <Section title={t("sections.actions")}>
          <View style={styles.actions}>
            {isLockedDown ? (
              <Button
                color="success"
                variant="soft"
                onPress={() => runAction("lift")}
              >
                {t("space.actions.liftLockdown")}
              </Button>
            ) : (
              <Button
                color="warning"
                variant="soft"
                onPress={() => runAction("lockdown")}
              >
                {t("report.actions.lockDownSpace")}
              </Button>
            )}
            <Button
              variant="soft"
              onPress={() => openVanity(space, handleUpdated)}
            >
              {t("space.actions.changeVanity")}
            </Button>
            <Button
              color="danger"
              variant="soft"
              onPress={() => runAction("delete")}
            >
              {t("report.actions.shutDownSpace")}
            </Button>
          </View>
        </Section>

        <Section title={t("sections.notes")}>
          <StaffNotes
            queryKey={["staff-space-notes", space.id]}
            loadPage={async (before) => {
              const ack = await app.gateway.listStaffSpaceNotes(
                space.id,
                before,
              );
              if (!ack.ok) throw new Error(ack.message);
              return { notes: ack.notes, hasMore: ack.hasMore };
            }}
            addNote={async (content) => {
              const ack = await app.gateway.addStaffSpaceNote(
                space.id,
                content,
              );
              if (!ack.ok) throw new Error(ack.message);
            }}
          />
        </Section>

        <Section title={t("nav.reports")}>
          <StaffReportsSection target={{ spaceId: space.id }} />
        </Section>

        <Section title={t("sections.spaceLog")}>
          <SpaceAuditLogList spaceId={space.id} />
        </Section>

        <Section title={t("sections.audit")}>
          <StaffAuditList
            queryKey={["staff-space-actions", space.id]}
            loadPage={async (before) => {
              const ack = await app.gateway.listStaffSpaceActions(
                space.id,
                before,
              );
              if (!ack.ok) throw new Error(ack.message);
              return { actions: ack.actions, hasMore: ack.hasMore };
            }}
          />
        </Section>
      </>
    );
  };

  return (
    <Screen style={styles.screen}>
      <StaffHeader title={space?.name ?? t("nav.spaces")} showBack />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {renderBody()}
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  heroText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shrink: {
    flexShrink: 1,
  },
  sectionDivider: {
    opacity: 0.35,
  },
  section: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  detailValue: {
    flexShrink: 1,
    textAlign: "right",
  },
  flagRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowDivider: {
    opacity: 0.25,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
