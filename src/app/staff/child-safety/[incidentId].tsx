import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { ChildSafetyBadges } from "@components/Staff/childSafety/ChildSafetyBadges";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type {
  APIChildSafetyIncident,
  APIChildSafetyIncidentDetail,
  APIChildSafetyUser,
} from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { type Href, useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";

const formatDate = (date: Date | string | null) =>
  date ? dayjs(date).format("MMM D, YYYY h:mm A") : "-";

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Paper variant="plain" p={3} gap={2} style={{ borderRadius: 10 }}>
    <Typography level="title-sm">{title}</Typography>
    {children}
  </Paper>
);

const DetailRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <Box gap={0.5}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    <Typography level="body-sm" selectable>
      {value}
    </Typography>
  </Box>
);

const UserRow = ({
  user,
  extra,
}: {
  user: APIChildSafetyUser;
  extra?: string;
}) => {
  const { navigate } = useAppNavigation();
  const { t } = useTranslation("staff");

  return (
    <Box
      flexDirection="row"
      justifyContent="space-between"
      alignItems="center"
      gap={2}
    >
      <Box flex={1} gap={0.5}>
        <Typography level="body-sm">
          <Typography level="body-sm" weight={700}>
            {user.globalName || user.username}
          </Typography>{" "}
          @{user.username}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("childSafety.joined", {
            date: dayjs(user.createdAt).format("MMM D, YYYY"),
          })}
          {extra ? ` · ${extra}` : ""}
        </Typography>
      </Box>
      <Button
        size="sm"
        variant="soft"
        color="neutral"
        onPress={() => navigate(`/staff/users/${user.id}` as Href)}
      >
        {t("childSafety.viewAccount")}
      </Button>
    </Box>
  );
};

const UserList = ({
  title,
  rows,
}: {
  title: string;
  rows: { user: APIChildSafetyUser; extra?: string }[];
}) => {
  const { t } = useTranslation("staff");
  return (
    <Box gap={2}>
      <Typography level="body-xs" weight={700} textColor="muted">
        {title}
      </Typography>
      {rows.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("childSafety.none")}
        </Typography>
      ) : (
        rows.map((row) => (
          <UserRow key={row.user.id} user={row.user} extra={row.extra} />
        ))
      )}
    </Box>
  );
};

const IncidentList = ({
  title,
  incidents,
}: {
  title: string;
  incidents: APIChildSafetyIncident[];
}) => {
  const { navigate } = useAppNavigation();
  const { t } = useTranslation("staff");

  return (
    <Section title={title}>
      {incidents.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("childSafety.none")}
        </Typography>
      ) : (
        incidents.map((incident) => (
          <Pressable
            key={incident.id}
            accessibilityRole="button"
            onPress={() =>
              navigate(`/staff/child-safety/${incident.id}` as Href)
            }
          >
            <Box
              flexDirection="row"
              justifyContent="space-between"
              alignItems="flex-start"
              gap={2}
            >
              <Box flex={1} gap={0.5}>
                <Typography level="body-sm">
                  {t("childSafety.incidentTitle", { id: incident.id })}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {incident.user?.username ?? incident.userId}
                  {" · "}
                  {formatDate(incident.uploadedAt)}
                </Typography>
              </Box>
              <ChildSafetyBadges incident={incident} />
            </Box>
          </Pressable>
        ))
      )}
    </Section>
  );
};

const StaffChildSafetyIncidentScreen = () => {
  const { incidentId } = useLocalSearchParams<{ incidentId: string }>();
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const queryClient = useQueryClient();
  const [holdReason, setHoldReason] = useState("");

  const queryKey = ["staff-child-safety-incident", incidentId];

  const {
    data: detail,
    isLoading,
    error,
  } = useQuery({
    queryKey,
    queryFn: () =>
      app.rest.get<APIChildSafetyIncidentDetail>(
        `/staff/child-safety/${incidentId}`,
      ),
    enabled: isStaff && !!incidentId,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey });
    void queryClient.invalidateQueries({ queryKey: ["staff-child-safety"] });
    void queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
  };

  const { mutate: setLegalHold, isPending: savingHold } = useMutation({
    mutationKey: ["staff-child-safety-legal-hold", incidentId],
    mutationFn: (legalHold: boolean) =>
      app.rest.put(`/staff/child-safety/${incidentId}/legal-hold`, {
        legalHold,
        reason: holdReason,
      }),
    onSuccess: () => {
      setHoldReason("");
      refresh();
      app.toasts.success(t("childSafety.holdUpdated"));
    },
    onError: (exception) =>
      app.toasts.error(
        exception instanceof Error
          ? exception.message
          : t("childSafety.errorUpdate"),
      ),
  });

  const { mutate: retryReport, isPending: retrying } = useMutation({
    mutationKey: ["staff-child-safety-retry", incidentId],
    mutationFn: () =>
      app.rest.post(`/staff/child-safety/${incidentId}/retry`, {}),
    onSuccess: () => {
      refresh();
      app.toasts.success(t("childSafety.retried"));
    },
    onError: (exception) =>
      app.toasts.error(
        exception instanceof Error
          ? exception.message
          : t("childSafety.errorUpdate"),
      ),
  });

  if (!isStaff) return null;

  const incident = detail?.incident;
  const review = detail?.spaceReview;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader
        title={t("nav.childSafety")}
        showBack
        backHref="/staff/child-safety"
      />
      <ScrollView keyboardShouldPersistTaps="handled">
        <Box p={4} gap={3}>
          {isLoading && (
            <ListSkeleton label={t("home.loading")} count={3} lines={3} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("childSafety.errorLoad")}
            </Typography>
          )}

          {incident && detail && (
            <>
              <Box
                flexDirection="row"
                justifyContent="space-between"
                alignItems="center"
                gap={2}
              >
                <Typography level="title-md" style={{ flex: 1 }}>
                  {t("childSafety.incidentTitle", { id: incident.id })}
                </Typography>
                <ChildSafetyBadges incident={incident} />
              </Box>

              <Typography level="body-sm" textColor="muted">
                {t("childSafety.metadataNotice")}
              </Typography>

              <Section title={t("childSafety.uploader")}>
                {incident.user ? (
                  <UserRow user={incident.user} />
                ) : (
                  <Typography level="body-sm">{incident.userId}</Typography>
                )}
              </Section>

              <Section title={t("childSafety.details")}>
                <DetailRow
                  label={t("childSafety.uploadedAt")}
                  value={formatDate(incident.uploadedAt)}
                />
                <DetailRow
                  label={t("childSafety.filename")}
                  value={incident.filename}
                />
                <DetailRow
                  label={t("childSafety.fileType")}
                  value={incident.mimeType}
                />
                <DetailRow
                  label={t("childSafety.sha256")}
                  value={incident.sha256}
                />
                <DetailRow
                  label={t("childSafety.ipAddress")}
                  value={incident.ipAddress}
                />
                <DetailRow
                  label={t("childSafety.uploadPath")}
                  value={incident.route}
                />
                {incident.spaceId && (
                  <DetailRow
                    label={t("childSafety.space")}
                    value={incident.spaceId}
                  />
                )}
                {incident.channelId && (
                  <DetailRow
                    label={t("childSafety.channel")}
                    value={incident.channelId}
                  />
                )}
                {incident.postId && (
                  <DetailRow
                    label={t("childSafety.post")}
                    value={incident.postId}
                  />
                )}
              </Section>

              <Section title={t("childSafety.cyberTipline")}>
                <DetailRow
                  label={t("childSafety.reportId")}
                  value={incident.ncmecReportId ?? "-"}
                />
                <DetailRow
                  label={t("childSafety.attempts")}
                  value={String(incident.ncmecAttempts)}
                />
                <DetailRow
                  label={t("childSafety.submittedAt")}
                  value={formatDate(incident.ncmecSubmittedAt)}
                />
                {incident.lastError && (
                  <DetailRow
                    label={t("childSafety.lastError")}
                    value={incident.lastError}
                  />
                )}
                {incident.ncmecStatus === "failed" && incident.quarantined && (
                  <Button
                    size="sm"
                    variant="soft"
                    color="warning"
                    disabled={retrying}
                    onPress={() => retryReport()}
                  >
                    {t("childSafety.retry")}
                  </Button>
                )}
              </Section>

              <Section title={t("childSafety.legalHold")}>
                <Typography level="body-sm">
                  {incident.legalHold
                    ? t("childSafety.legalHoldActive", {
                        reason: incident.legalHoldReason ?? "",
                      })
                    : t("childSafety.legalHoldInactive")}
                </Typography>
                <InputDefault
                  fullWidth
                  multiline
                  placeholder={t("childSafety.holdReasonPlaceholder")}
                  value={holdReason}
                  onChangeText={setHoldReason}
                />
                <Button
                  size="sm"
                  variant="soft"
                  color={incident.legalHold ? "danger" : "primary"}
                  disabled={savingHold || holdReason.trim().length === 0}
                  onPress={() => setLegalHold(!incident.legalHold)}
                >
                  {incident.legalHold
                    ? t("childSafety.clearHold")
                    : t("childSafety.placeHold")}
                </Button>
              </Section>

              {incident.spaceId && (
                <Section title={t("childSafety.spaceReview")}>
                  {review?.space ? (
                    <Box
                      flexDirection="row"
                      justifyContent="space-between"
                      alignItems="center"
                      gap={2}
                    >
                      <Box flex={1} gap={0.5}>
                        <Typography level="body-sm" weight={700}>
                          {review.space.name}
                        </Typography>
                        <Typography
                          level="body-xs"
                          color={review.space.lockedDown ? "danger" : "neutral"}
                        >
                          {review.space.lockedDown
                            ? t("childSafety.lockedDown")
                            : t("childSafety.notLockedDown")}
                        </Typography>
                      </Box>
                      <Button
                        size="sm"
                        variant="soft"
                        color="neutral"
                        onPress={() =>
                          navigate(
                            `/staff/spaces/${review.space?.id ?? ""}` as Href,
                          )
                        }
                      >
                        {t("childSafety.viewSpace")}
                      </Button>
                    </Box>
                  ) : (
                    <Typography level="body-sm" textColor="muted">
                      {t("childSafety.spaceMissing")}
                    </Typography>
                  )}

                  {review && (
                    <>
                      <UserList
                        title={t("childSafety.owner")}
                        rows={review.owner ? [{ user: review.owner }] : []}
                      />
                      <UserList
                        title={t("childSafety.moderators")}
                        rows={review.moderators.map((user) => ({ user }))}
                      />
                      <UserList
                        title={t("childSafety.inviteCreators")}
                        rows={review.inviteCreators.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.inviteStats", {
                            invites: row.invites,
                            uses: row.uses,
                          }),
                        }))}
                      />
                      <UserList
                        title={t("childSafety.recentUploaders")}
                        rows={review.recentUploaders.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.messageStats", {
                            count: row.messages,
                          }),
                        }))}
                      />
                      <UserList
                        title={t("childSafety.membersWithIncidents")}
                        rows={review.membersWithIncidents.map((row) => ({
                          user: row.user,
                          extra: t("childSafety.incidentStats", {
                            count: row.incidents,
                          }),
                        }))}
                      />
                    </>
                  )}
                </Section>
              )}

              <IncidentList
                title={t("childSafety.otherIncidents")}
                incidents={detail.otherIncidentsFromUser}
              />
              <IncidentList
                title={t("childSafety.sameIp")}
                incidents={detail.sameIpIncidents}
              />
            </>
          )}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffChildSafetyIncidentScreen);
