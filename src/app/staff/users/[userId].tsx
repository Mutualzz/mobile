import { Button } from "@components/Button";
import { StaffUserSkeleton } from "@components/Skeletons";
import { Screen } from "@components/Screen/Screen";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { UserAvatar } from "@components/User/UserAvatar";
import { useStaffUserSheets } from "@components/Staff/StaffUserPages";
import { describeStaffAction } from "@components/Staff/staffActionLabels";
import { StaffReportsSection } from "@components/Staff/StaffReportsSection";
import { StaffLinkSignalSection } from "@components/Staff/linkSignals/StaffLinkSignalSection";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import {
  staffToggleableUserFlags,
  type StaffToggleableUserFlag,
} from "@mutualzz/bitfield";
import type {
  APIPrivateUser,
  APIStaffAction,
  APIStaffNote,
  APIStaffSession,
  HttpException,
} from "@mutualzz/types";
import {
  Box,
  Divider,
  InputDefault,
  Switch,
  Typography,
} from "@mutualzz/ui-native";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";
import dayjs from "dayjs";
import { formatBytes } from "@utils/attachments";

const AUDIT_PAGE_LIMIT = 50;
const NOTES_PAGE_LIMIT = 50;

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Box
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <Typography level="body-xs" textColor="muted">
        {label}
      </Typography>
      <Typography level="body-xs">{value}</Typography>
    </Box>
  );
}

const StaffUserScreen = () => {
  const { t } = useTranslation("staff");
  const { t: tSettings } = useTranslation("settings");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const {
    openDisable,
    openForceLogout,
    openWarn,
    openRestrict,
    openDelete,
    openSetPassword,
  } = useStaffUserSheets();
  const queryClient = useQueryClient();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();

  const userQueryKey = ["staff-user", userId];

  const {
    data: privateUser,
    isLoading,
    isError,
  } = useQuery({
    queryKey: userQueryKey,
    enabled: isStaff && !!userId,
    queryFn: () => app.rest.get<APIPrivateUser>(`/staff/users/${userId}`),
  });

  useEffect(() => {
    if (!privateUser) return;
    if (app.users.has(privateUser.id)) app.users.update(privateUser);
    else app.users.add(privateUser);
  }, [privateUser, app.users]);

  const user = privateUser ? app.users.get(privateUser.id) : undefined;

  const [usernameDraft, setUsernameDraft] = useState("");
  const [globalNameDraft, setGlobalNameDraft] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!privateUser) return;
    setUsernameDraft(privateUser.username);
    setGlobalNameDraft(privateUser.globalName ?? "");
    setProfileError(null);
  }, [privateUser?.id, privateUser?.username, privateUser?.globalName]);

  const actionsQueryKey = ["staff-actions", userId];

  const {
    data: actionsData,
    isFetching: isFetchingActions,
    fetchNextPage: fetchNextActionsPage,
    hasNextPage: hasNextActionsPage,
    isFetchingNextPage: isFetchingNextActionsPage,
  } = useInfiniteQuery({
    queryKey: actionsQueryKey,
    enabled: isStaff && !!user,
    queryFn: ({ pageParam }) =>
      app.rest.get<APIStaffAction[]>(`/staff/users/${userId}/actions`, {
        ...(pageParam ? { before: pageParam } : {}),
        limit: AUDIT_PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === AUDIT_PAGE_LIMIT
        ? lastPage[lastPage.length - 1].id
        : undefined,
  });

  const actions = actionsData?.pages.flat() ?? [];

  const handleUpdated = (updated: APIPrivateUser) => {
    queryClient.setQueryData<APIPrivateUser>(userQueryKey, (previous) => ({
      ...updated,
      lastSeenAt: previous?.lastSeenAt ?? null,
      ageVerifiedAt: previous?.ageVerifiedAt ?? null,
      uploadQuota: previous?.uploadQuota,
    }));
    queryClient.invalidateQueries({ queryKey: actionsQueryKey });
  };

  const sessionsQueryKey = ["staff-sessions", userId];

  const { data: sessions = [] } = useQuery({
    queryKey: sessionsQueryKey,
    enabled: isStaff && !!user,
    queryFn: () =>
      app.rest.get<APIStaffSession[]>(`/staff/users/${userId}/sessions`),
  });

  const handleForcedLogout = () => {
    queryClient.invalidateQueries({ queryKey: actionsQueryKey });
    queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
  };

  const handleWarned = () => {
    queryClient.invalidateQueries({ queryKey: actionsQueryKey });
  };

  const handleHardDeleted = () => {
    queryClient.removeQueries({ queryKey: userQueryKey });
    queryClient.invalidateQueries({ queryKey: ["staff-all-actions"] });
    router.back();
  };

  const { mutate: liftRestriction, isPending: liftingRestriction } =
    useMutation({
      mutationKey: ["staff-lift-restriction", userId],
      mutationFn: () =>
        app.rest.delete<APIPrivateUser>(`/staff/users/${userId}/restrict`),
      onSuccess: handleUpdated,
    });

  const notesQueryKey = ["staff-notes", userId];

  const {
    data: notesData,
    isFetching: isFetchingNotes,
    fetchNextPage: fetchNextNotesPage,
    hasNextPage: hasNextNotesPage,
    isFetchingNextPage: isFetchingNextNotesPage,
  } = useInfiniteQuery({
    queryKey: notesQueryKey,
    enabled: isStaff && !!user,
    queryFn: ({ pageParam }) =>
      app.rest.get<APIStaffNote[]>(`/staff/users/${userId}/notes`, {
        ...(pageParam ? { before: pageParam } : {}),
        limit: NOTES_PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === NOTES_PAGE_LIMIT
        ? lastPage[lastPage.length - 1].id
        : undefined,
  });

  const notes = notesData?.pages.flat() ?? [];

  const [noteDraft, setNoteDraft] = useState("");

  const { mutate: addNote, isPending: addingNote } = useMutation({
    mutationKey: ["staff-add-note", userId],
    mutationFn: () =>
      app.rest.post<APIStaffNote>(`/staff/users/${userId}/notes`, {
        content: noteDraft.trim(),
      }),
    onSuccess: () => {
      setNoteDraft("");
      queryClient.invalidateQueries({ queryKey: notesQueryKey });
    },
  });

  const { mutate: revokeSession, isPending: revokingSession } = useMutation({
    mutationKey: ["staff-revoke-session", userId],
    mutationFn: (sessionId: string) =>
      app.rest.delete(`/staff/users/${userId}/sessions/${sessionId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
      queryClient.invalidateQueries({ queryKey: actionsQueryKey });
    },
  });

  const { mutate: setFlag, isPending: settingFlag } = useMutation({
    mutationKey: ["staff-set-flag", userId],
    mutationFn: ({
      flag,
      enabled,
    }: {
      flag: StaffToggleableUserFlag;
      enabled: boolean;
    }) =>
      app.rest.patch<APIPrivateUser>(`/staff/users/${userId}/flags/${flag}`, {
        enabled,
      }),
    onSuccess: handleUpdated,
  });

  const trimmedUsername = usernameDraft.trim();
  const trimmedGlobalName = globalNameDraft.trim();
  const usernameChanged = privateUser
    ? trimmedUsername !== privateUser.username
    : false;
  const globalNameChanged = privateUser
    ? trimmedGlobalName !== (privateUser.globalName ?? "")
    : false;

  const { mutate: saveProfile, isPending: savingProfile } = useMutation({
    mutationKey: ["staff-update-profile", userId],
    mutationFn: () =>
      app.rest.patch<APIPrivateUser>(`/staff/users/${userId}/profile`, {
        ...(usernameChanged ? { username: trimmedUsername } : {}),
        ...(globalNameChanged ? { globalName: trimmedGlobalName || null } : {}),
      }),
    onSuccess: (updated) => {
      setProfileError(null);
      handleUpdated(updated);
    },
    onError: (err: HttpException) => {
      setProfileError(err.message);
    },
  });

  const [reminderMessage, setReminderMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  const { mutate: sendVerifyReminder, isPending: sendingReminder } =
    useMutation({
      mutationKey: ["staff-verify-reminder", userId],
      mutationFn: () => app.rest.post(`/staff/users/${userId}/verify-reminder`),
      onSuccess: () =>
        setReminderMessage({
          text: t("user.info.verifyReminderSent"),
          error: false,
        }),
      onError: (err: HttpException) =>
        setReminderMessage({ text: err.message, error: true }),
    });

  if (!isStaff) return null;

  if (isLoading) {
    return (
      <Screen style={{ flexDirection: "column" }}>
        <StaffHeader title={t("title")} showBack />
        <StaffUserSkeleton label={t("home.loading")} />
      </Screen>
    );
  }

  if (isError || !user || !privateUser) {
    return (
      <Screen style={{ flexDirection: "column" }}>
        <StaffHeader title={t("title")} showBack />
        <Box
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography textColor="muted">
            {tSettings("profile.viewer.userNotFound")}
          </Typography>
        </Box>
      </Screen>
    );
  }

  const staffTarget = { userId: user.id, username: user.username };
  const isDisabled = user.flags.has("Disabled");
  const isDeleted = user.flags.has("Deleted");
  const isProtectedTarget =
    user.flags.has("Founder") && !app.account?.isFounder;
  const isRestricted =
    !!privateUser.restrictedUntil &&
    new Date(privateUser.restrictedUntil) > new Date();

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={user.displayName} showBack />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Box
          style={{
            flexDirection: "row",
            gap: 12,
            alignItems: "center",
          }}
        >
          <UserAvatar user={user} size="lg" />
          <Box style={{ gap: 2 }}>
            <Typography level="title-md">{user.displayName}</Typography>
            <Typography level="body-sm" textColor="muted">
              @{user.username} · {user.id}
            </Typography>
          </Box>
        </Box>

        <StaffLinkSignalSection subjectType="user" subjectId={user.id} />

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.info")}
          </Typography>
          {isProtectedTarget ? (
            <Typography level="body-sm" textColor="muted">
              {t("user.actions.founderProtectedBanner")}
            </Typography>
          ) : (
            <>
              <Box style={{ gap: 4 }}>
                <Typography level="body-xs" textColor="muted">
                  {t("user.info.username")}
                </Typography>
                <InputDefault
                  fullWidth
                  autoCapitalize="none"
                  value={usernameDraft}
                  onChangeText={setUsernameDraft}
                />
              </Box>
              <Box style={{ gap: 4 }}>
                <Typography level="body-xs" textColor="muted">
                  {t("user.info.displayName")}
                </Typography>
                <InputDefault
                  fullWidth
                  placeholder={t("user.info.noDisplayName")}
                  value={globalNameDraft}
                  onChangeText={setGlobalNameDraft}
                />
              </Box>
              {profileError && (
                <Typography level="body-sm" color="danger">
                  {profileError}
                </Typography>
              )}
              <Button
                color="primary"
                disabled={
                  savingProfile ||
                  !trimmedUsername ||
                  (!usernameChanged && !globalNameChanged)
                }
                onPress={() => saveProfile()}
              >
                {t("user.info.saveChanges")}
              </Button>
            </>
          )}

          <Box style={{ gap: 4, marginTop: 8 }}>
            <DetailRow label={t("user.info.email")} value={privateUser.email} />
            <Box
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Typography level="body-xs" textColor="muted">
                {t("user.info.emailVerified")}
              </Typography>
              {user.flags.has("Verified") ? (
                <Typography level="body-xs">{t("user.info.yes")}</Typography>
              ) : (
                <Button
                  size="sm"
                  color="primary"
                  variant="soft"
                  disabled={sendingReminder}
                  onPress={() => sendVerifyReminder()}
                >
                  {t("user.info.sendReminder")}
                </Button>
              )}
            </Box>
            {reminderMessage && (
              <Typography
                level="body-xs"
                color={reminderMessage.error ? "danger" : undefined}
                textColor={reminderMessage.error ? undefined : "muted"}
              >
                {reminderMessage.text}
              </Typography>
            )}
            <DetailRow label={t("user.info.userId")} value={privateUser.id} />
            <DetailRow
              label={t("user.info.dateOfBirth")}
              value={dayjs(privateUser.dateOfBirth).format("MMM D, YYYY")}
            />
            <DetailRow
              label={t("user.info.created")}
              value={dayjs(privateUser.createdAt).format("MMM D, YYYY h:mm A")}
            />
            <DetailRow
              label={t("user.info.ageVerified")}
              value={
                privateUser.ageVerifiedAt
                  ? dayjs(privateUser.ageVerifiedAt).format(
                      "MMM D, YYYY h:mm A",
                    )
                  : t("user.info.no")
              }
            />
            <DetailRow
              label={t("user.info.lastSeen")}
              value={
                privateUser.lastSeenAt
                  ? dayjs(privateUser.lastSeenAt).format("MMM D, YYYY h:mm A")
                  : t("user.info.never")
              }
            />
            {privateUser.uploadQuota && (
              <DetailRow
                label={t("user.info.uploadedToday")}
                value={
                  privateUser.uploadQuota.exempt
                    ? t("user.info.uploadedTodayExempt", {
                        used: formatBytes(privateUser.uploadQuota.used),
                      })
                    : t("user.info.uploadedTodayValue", {
                        used: formatBytes(privateUser.uploadQuota.used),
                        limit: formatBytes(privateUser.uploadQuota.limit),
                      })
                }
              />
            )}
            {isRestricted && (
              <DetailRow
                label={t("user.info.restrictedUntil")}
                value={dayjs(privateUser.restrictedUntil).format(
                  "MMM D, YYYY h:mm A",
                )}
              />
            )}
          </Box>
        </Box>

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.flags")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {user.flags.toArray().length
              ? user.flags.toArray().join(", ")
              : t("user.flags.none")}
          </Typography>
        </Box>

        {app.account?.isFounder && (
          <Box style={{ gap: 8 }}>
            <Typography level="body-md" weight={700}>
              {t("user.flags.manage")}
            </Typography>
            {staffToggleableUserFlags.map((flag, index) => (
              <Box key={flag} style={{ gap: 8 }}>
                <Pressable
                  onPress={() =>
                    setFlag({
                      flag,
                      enabled: !user.flags.has(flag),
                    })
                  }
                >
                  <Box
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <Typography level="body-sm">{flag}</Typography>
                    <Switch
                      checked={user.flags.has(flag)}
                      disabled={settingFlag}
                      onChange={() =>
                        setFlag({
                          flag,
                          enabled: !user.flags.has(flag),
                        })
                      }
                    />
                  </Box>
                </Pressable>
                {index < staffToggleableUserFlags.length - 1 && (
                  <Divider lineColor="muted" style={{ opacity: 0.25 }} />
                )}
              </Box>
            ))}
          </Box>
        )}

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.actions")}
          </Typography>
          {isProtectedTarget ? (
            <Typography level="body-sm" textColor="muted">
              {t("user.actions.founderProtectedBanner")}
            </Typography>
          ) : (
            <>
              {isDeleted && (
                <Typography level="body-sm" textColor="muted">
                  {t("user.actions.softDeletedBanner")}
                </Typography>
              )}
              {!isDeleted && (
                <>
                  <Button
                    color="danger"
                    onPress={() =>
                      openDisable(staffTarget, !isDisabled, handleUpdated)
                    }
                  >
                    {isDisabled
                      ? t("user.actions.enableAccount")
                      : t("user.actions.disableAccount")}
                  </Button>
                  <Button
                    color="danger"
                    onPress={() =>
                      openForceLogout(staffTarget, handleForcedLogout)
                    }
                  >
                    {t("user.actions.forceLogout")}
                  </Button>
                  <Button
                    color="warning"
                    onPress={() => openWarn(staffTarget, handleWarned)}
                  >
                    {t("user.actions.warnUser")}
                  </Button>
                  {isRestricted ? (
                    <Button
                      color="warning"
                      disabled={liftingRestriction}
                      onPress={() => liftRestriction()}
                    >
                      {t("user.actions.liftRestriction")}
                    </Button>
                  ) : (
                    <Button
                      color="warning"
                      onPress={() => openRestrict(staffTarget, handleUpdated)}
                    >
                      {t("user.actions.restrictUser")}
                    </Button>
                  )}
                  <Button
                    color="danger"
                    onPress={() =>
                      openDelete(staffTarget, {
                        isFounder: !!app.account?.isFounder,
                        onSoftDeleted: handleUpdated,
                        onHardDeleted: handleHardDeleted,
                      })
                    }
                  >
                    {t("user.actions.softDeleteAccount")}
                  </Button>
                </>
              )}
              {app.account?.isFounder && (
                <Button
                  color="danger"
                  onPress={() =>
                    openDelete(staffTarget, {
                      isFounder: true,
                      allowHardDeleteOnly: true,
                      onSoftDeleted: handleUpdated,
                      onHardDeleted: handleHardDeleted,
                    })
                  }
                >
                  {t("user.actions.hardDeleteAccount")}
                </Button>
              )}
              {app.account?.isFounder && (
                <Button
                  color="danger"
                  variant="soft"
                  onPress={() => openSetPassword(staffTarget)}
                >
                  {t("user.actions.setPassword")}
                </Button>
              )}
            </>
          )}
        </Box>

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.sessions")}
          </Typography>
          {isProtectedTarget && (
            <Typography level="body-sm" textColor="muted">
              {t("user.actions.founderProtectedBanner")}
            </Typography>
          )}
          {sessions.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("user.sessions.empty")}
            </Typography>
          ) : (
            <Box style={{ gap: 12 }}>
              {sessions.map((session) => (
                <Box
                  key={session.sessionId}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <Box style={{ gap: 2 }}>
                    <Typography level="body-sm">
                      {t("user.sessions.created", {
                        relative: dayjs(session.createdAt).fromNow(),
                      })}
                    </Typography>
                    <Typography level="body-xs" textColor="muted">
                      {t("user.sessions.lastUsed", {
                        relative: dayjs(session.lastUsedAt).fromNow(),
                      })}
                    </Typography>
                  </Box>
                  {!isProtectedTarget && (
                    <Button
                      size="sm"
                      color="danger"
                      variant="soft"
                      disabled={revokingSession}
                      onPress={() => revokeSession(session.sessionId)}
                    >
                      {t("user.sessions.revoke")}
                    </Button>
                  )}
                </Box>
              ))}
            </Box>
          )}
        </Box>

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.notes")}
          </Typography>
          <InputDefault
            fullWidth
            multiline
            placeholder={t("user.notes.placeholder")}
            value={noteDraft}
            onChangeText={setNoteDraft}
          />
          <Button
            color="primary"
            variant="soft"
            disabled={addingNote || !noteDraft.trim()}
            onPress={() => addNote()}
          >
            {addingNote ? t("user.notes.adding") : t("user.notes.add")}
          </Button>
          {!isFetchingNotes && notes.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("user.notes.empty")}
            </Typography>
          ) : (
            <Box style={{ gap: 12 }}>
              {notes.map((note) => (
                <Box key={note.id} style={{ gap: 2 }}>
                  <Typography level="body-sm">{note.content}</Typography>
                  <Typography level="body-xs" textColor="muted">
                    {note.author.globalName || note.author.username}
                    {" · "}
                    {dayjs(note.createdAt).format("MMM D, YYYY h:mm A")}
                  </Typography>
                </Box>
              ))}
              {hasNextNotesPage && (
                <Button
                  color="neutral"
                  variant="soft"
                  disabled={isFetchingNextNotesPage}
                  onPress={() => fetchNextNotesPage()}
                >
                  {isFetchingNextNotesPage
                    ? t("home.loading")
                    : t("home.loadMore")}
                </Button>
              )}
            </Box>
          )}
        </Box>

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("nav.reports")}
          </Typography>
          <StaffReportsSection target={{ userId: privateUser.id }} />
        </Box>

        <Divider lineColor="muted" style={{ opacity: 0.35 }} />

        <Box style={{ gap: 8 }}>
          <Typography level="body-md" weight={700}>
            {t("sections.audit")}
          </Typography>
          {!isFetchingActions && actions.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("user.audit.empty")}
            </Typography>
          ) : (
            <Box style={{ gap: 12 }}>
              {actions.map((entry) => (
                <Box key={entry.id} style={{ gap: 2 }}>
                  <Typography level="body-sm">
                    {entry.actor.globalName || entry.actor.username}{" "}
                    {describeStaffAction(entry.action, t)}
                  </Typography>
                  {entry.reason && (
                    <Typography level="body-sm" textColor="muted">
                      {entry.reason}
                    </Typography>
                  )}
                  <Typography level="body-xs" textColor="muted">
                    {dayjs(entry.createdAt).format("MMM D, YYYY h:mm A")}
                  </Typography>
                </Box>
              ))}
              {hasNextActionsPage && (
                <Button
                  color="neutral"
                  variant="soft"
                  disabled={isFetchingNextActionsPage}
                  onPress={() => fetchNextActionsPage()}
                >
                  {isFetchingNextActionsPage
                    ? t("home.loading")
                    : t("home.loadMore")}
                </Button>
              )}
            </Box>
          )}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffUserScreen);
