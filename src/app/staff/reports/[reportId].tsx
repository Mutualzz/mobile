import { Button } from "@components/Button";
import { LICENSE_LABEL_KEYS } from "@components/FontPicker/useFonts";
import { ThemeRow } from "@components/Theme/ThemeList";
import { useGoogleFont } from "@hooks/useGoogleFont";
import { formatCustomFontIdRef } from "@mutualzz/ui-core";
import { ListSkeleton } from "@components/Skeletons";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { StaffReportSafetyActions } from "@components/Staff/StaffReportSafetyActions";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { reportReasonKeys } from "@mutualzz/i18n";
import type {
  APIReportContent,
  APIReportFontContent,
  APIReportDetail,
  ReportStatus,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import dayjs from "dayjs";

function getTakedownKey(targetType: string) {
  return targetType === "space"
    ? "report.actions.shutDownSpace"
    : "report.actions.takeDownContent";
}

function ReportedFont({ font, owner }: APIReportFontContent) {
  const { t } = useTranslation("staff");
  const { t: tSettings } = useTranslation("settings");
  const { fontFamily } = useGoogleFont(formatCustomFontIdRef(font.id));
  const ownerName =
    owner?.globalName || owner?.username || t("report.content.unknown");

  return (
    <Box style={{ gap: 4 }}>
      <Typography
        level="title-md"
        style={fontFamily ? { fontFamily } : undefined}
      >
        {font.displayName}
      </Typography>
      <Typography level="body-xs" textColor="muted">
        {t("report.content.byAuthor", { author: ownerName })} ·{" "}
        {tSettings(LICENSE_LABEL_KEYS[font.licenseKind])}
      </Typography>
    </Box>
  );
}

function ReportContentPreview({
  content,
  reportedMessageId,
}: {
  content: APIReportContent;
  reportedMessageId?: string;
}) {
  const { t } = useTranslation("staff");

  if (content.type === "unavailable") {
    return (
      <Typography level="body-sm" textColor="muted">
        {content.message}
      </Typography>
    );
  }

  if (content.type === "message") {
    return (
      <Box style={{ gap: 8 }}>
        <Typography level="body-xs" textColor="muted">
          {content.data.isDirectMessage
            ? t("report.content.dmContext")
            : t("report.content.messageContext")}
        </Typography>
        {content.data.context.map((message) => {
          const isReported = message.id === reportedMessageId;
          const authorName =
            message.author?.globalName ||
            message.author?.username ||
            t("report.content.unknown");

          return (
            <Paper
              key={message.id}
              variant="plain"
              style={{
                padding: 10,
                borderRadius: 8,
                gap: 4,
                borderWidth: isReported ? 1 : 0,
                borderColor: isReported ? "#e5484d" : undefined,
              }}
            >
              <Typography level="body-xs" weight={700}>
                {authorName}
                {isReported ? ` · ${t("report.content.reported")}` : ""}
              </Typography>
              <Typography level="body-sm">
                {message.content?.trim() || t("report.content.noText")}
              </Typography>
            </Paper>
          );
        })}
      </Box>
    );
  }

  if (content.type === "post") {
    const { post } = content.data;
    return (
      <Typography level="body-sm">
        {post.content?.trim() || t("report.content.noText")}
      </Typography>
    );
  }

  if (content.type === "comment") {
    const { comment } = content.data;
    return (
      <Typography level="body-sm">
        {comment.content?.trim() || t("report.content.noText")}
      </Typography>
    );
  }

  if (content.type === "user") {
    const { user } = content.data;
    return (
      <Typography level="body-sm" weight={700}>
        {user.globalName || user.username} (@{user.username})
      </Typography>
    );
  }

  if (content.type === "theme") {
    const reportedTheme = content.data.theme;
    const authorName =
      reportedTheme.author?.globalName ||
      reportedTheme.author?.username ||
      t("report.content.unknown");

    return (
      <Box style={{ gap: 8 }}>
        <ThemeRow
          name={reportedTheme.name}
          selected={false}
          onSelect={() => undefined}
          theme={reportedTheme}
        />
        <Typography level="body-xs" textColor="muted">
          {t("report.content.byAuthor", { author: authorName })}
        </Typography>
        {reportedTheme.description && (
          <Typography level="body-sm">{reportedTheme.description}</Typography>
        )}
      </Box>
    );
  }

  if (content.type === "font") {
    return <ReportedFont {...content.data} />;
  }

  if (content.type === "cosmetic") {
    const { cosmetic, author } = content.data;
    const authorName =
      author?.globalName || author?.username || t("report.content.unknown");

    return (
      <Box style={{ gap: 4 }}>
        <Typography level="body-sm" weight={700}>
          {cosmetic.name}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t(`report.content.cosmeticKinds.${cosmetic.kind}`)} ·{" "}
          {t("report.content.byAuthor", { author: authorName })}
        </Typography>
        {cosmetic.description && (
          <Typography level="body-sm">{cosmetic.description}</Typography>
        )}
      </Box>
    );
  }

  if (content.type === "space") {
    const { space } = content.data;
    const ownerName =
      space.owner?.globalName ||
      space.owner?.username ||
      t("report.content.unknown");

    return (
      <Box style={{ gap: 4 }}>
        <Typography level="body-sm" weight={700}>
          {space.name}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("report.content.membersOwnedBy", {
            count: space.memberCount,
            owner: ownerName,
          })}
        </Typography>
        {space.description && (
          <Typography level="body-sm">{space.description}</Typography>
        )}
      </Box>
    );
  }

  return null;
}

const StaffReportDetailScreen = () => {
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");
  const { isStaff } = useRequireStaffAccess();
  const { reportId } = useLocalSearchParams<{ reportId: string }>();
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const queryClient = useQueryClient();

  const queryKey = ["staff-report", reportId];

  const {
    data: report,
    isLoading,
    error,
  } = useQuery({
    queryKey,
    queryFn: () => app.rest.get<APIReportDetail>(`/staff/reports/${reportId}`),
    enabled: isStaff && !!reportId,
  });

  const { mutate: updateStatus, isPending: updatingStatus } = useMutation({
    mutationKey: ["staff-update-report-status", reportId],
    mutationFn: (status: ReportStatus) =>
      app.rest.patch(`/staff/reports/${reportId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["staff-reports"] });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
    },
    onError: (exception) =>
      app.toasts.error(
        exception instanceof Error
          ? exception.message
          : t("report.errors.update"),
      ),
  });

  const { mutate: takedownContent, isPending: takingDown } = useMutation({
    mutationKey: ["staff-report-takedown", reportId],
    mutationFn: () =>
      app.rest.post<{ report: APIReportDetail; contentRemoved: boolean }>(
        `/staff/reports/${reportId}/takedown`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["staff-reports"] });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      app.toasts.success(t("report.toasts.actionCompleted"));
    },
    onError: (exception) =>
      app.toasts.error(
        exception instanceof Error
          ? exception.message
          : t("report.errors.action"),
      ),
  });

  const { mutate: lockdownSpace, isPending: lockingDown } = useMutation({
    mutationKey: ["staff-report-lockdown", reportId],
    mutationFn: () =>
      app.rest.post<{ report: APIReportDetail; contentRemoved: boolean }>(
        `/staff/reports/${reportId}/lockdown`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["staff-reports"] });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      app.toasts.success(t("report.toasts.lockdownSuccess"));
    },
    onError: (exception) =>
      app.toasts.error(
        exception instanceof Error
          ? exception.message
          : t("report.errors.lockdown"),
      ),
  });

  const acting = takingDown || lockingDown;

  if (!isStaff) return null;

  const reasonKey = report && reportReasonKeys[report.reason];

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader
        title={t("report.detailsTitle")}
        showBack
        backHref="/staff/reports"
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {isLoading && (
          <ListSkeleton
            label={t("report.loadingReport")}
            count={3}
            lines={3}
            leading="avatar"
          />
        )}

        {error && (
          <Typography level="body-sm" color="danger">
            {t("report.loadFailed")}
          </Typography>
        )}

        {report && (
          <Paper
            variant="plain"
            style={{ padding: 14, borderRadius: 12, gap: 12 }}
          >
            <Box style={{ gap: 4 }}>
              <Typography level="body-md" weight={700}>
                {reasonKey ? tCommon(reasonKey) : report.reason}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {report.targetType} · {report.targetId}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("report.reportedBy", {
                  name: report.reporter.globalName || report.reporter.username,
                })}{" "}
                · {dayjs(report.createdAt).format("MMM D, YYYY h:mm A")}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t(`report.status.${report.status}`)}
              </Typography>
            </Box>

            {report.description && (
              <Box style={{ gap: 4 }}>
                <Typography level="body-xs" weight={700}>
                  {t("report.reporterNotes")}
                </Typography>
                <Typography level="body-sm">{report.description}</Typography>
              </Box>
            )}

            <Box style={{ gap: 6 }}>
              <Typography level="body-sm" weight={700}>
                {t("report.reportedContent")}
              </Typography>
              <ReportContentPreview
                content={report.content}
                reportedMessageId={
                  report.targetType === "message" ? report.targetId : undefined
                }
              />
            </Box>

            <StaffReportSafetyActions
              reportId={report.id}
              content={report.content}
            />

            {report.targetType === "user" && (
              <Button
                size="sm"
                color="neutral"
                variant="soft"
                onPress={() => navigate(`/staff/users/${report.targetId}`)}
              >
                {t("report.openUserPanel")}
              </Button>
            )}

            {report.targetType === "space" && (
              <Button
                size="sm"
                color="neutral"
                variant="soft"
                onPress={() =>
                  navigate({
                    pathname: "/staff/spaces/[spaceId]",
                    params: { spaceId: report.targetId },
                  })
                }
              >
                {t("report.openSpacePanel")}
              </Button>
            )}

            {report.status === "pending" && (
              <Box
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                {report.targetType === "space" && (
                  <Button
                    size="sm"
                    color="warning"
                    variant="solid"
                    disabled={acting || updatingStatus}
                    onPress={() => lockdownSpace()}
                  >
                    {lockingDown
                      ? t("working")
                      : t("report.actions.lockDownSpace")}
                  </Button>
                )}
                {report.targetType !== "user" && (
                  <Button
                    size="sm"
                    color="danger"
                    variant="solid"
                    disabled={acting || updatingStatus}
                    onPress={() => takedownContent()}
                  >
                    {takingDown
                      ? t("working")
                      : t(getTakedownKey(report.targetType))}
                  </Button>
                )}
                <Button
                  size="sm"
                  color="success"
                  variant="soft"
                  disabled={updatingStatus || acting}
                  onPress={() => updateStatus("reviewed")}
                >
                  {t("report.reviewedShort")}
                </Button>
                <Button
                  size="sm"
                  color="danger"
                  variant="soft"
                  disabled={updatingStatus || acting}
                  onPress={() => updateStatus("actioned")}
                >
                  {t("report.actionedShort")}
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  disabled={updatingStatus || acting}
                  onPress={() => updateStatus("dismissed")}
                >
                  {t("report.dismiss")}
                </Button>
              </Box>
            )}

            {report.status !== "pending" && report.reviewedBy && (
              <Typography level="body-xs" textColor="muted">
                {t("report.reviewedBy", {
                  status: t(
                    `report.status.${report.status}` as "report.status.pending",
                  ),
                  name:
                    report.reviewedBy.globalName || report.reviewedBy.username,
                })}
                {report.reviewedAt
                  ? ` · ${dayjs(report.reviewedAt).format("MMM D, YYYY h:mm A")}`
                  : ""}
              </Typography>
            )}
          </Paper>
        )}
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffReportDetailScreen);
