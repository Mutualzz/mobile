import { Button } from "@components/Button";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { useWhatsNewSheet } from "@components/Changelog/WhatsNewPage";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog } from "@mutualzz/types";
import { Box, Input, Typography, useTheme } from "@mutualzz/ui-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { ImageIcon, XIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const PAGE_LIMIT = 25;

interface ChangelogImage {
  uri: string;
  mime: string;
  name: string;
}

const extensionForMime = (mime: string) => {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
};

const PREVIEW_CHANGELOG_ID = "changelog-preview";

function buildPreviewChangelog(partial: {
  title?: string;
  body?: string;
  imageUrl?: string | null;
  desktopVersion?: string | null;
  desktopRustVersion?: string | null;
  mobileVersion?: string | null;
  publishedAt?: Date;
}): APIChangelog {
  const now = new Date();
  return {
    id: PREVIEW_CHANGELOG_ID,
    title: partial.title?.trim() || "What’s new in this release",
    body:
      partial.body?.trim() ||
      "## Highlights\n- Something shiny\n- Something fixed\n\nThanks for updating!",
    imageUrl: partial.imageUrl?.trim() || null,
    authorId: "0",
    desktopVersion: partial.desktopVersion?.trim() || null,
    desktopRustVersion: partial.desktopRustVersion?.trim() || null,
    mobileVersion: partial.mobileVersion?.trim() || "3.13.0",
    publishedAt: partial.publishedAt ?? now,
    createdAt: now,
    updatedAt: now,
  };
}

const StaffChangelogsScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const isDeveloper = !!app.account?.isDeveloper;

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<ChangelogImage | null>(null);
  const [desktopVersion, setDesktopVersion] = useState("");
  const [desktopRustVersion, setDesktopRustVersion] = useState("");
  const [mobileVersion, setMobileVersion] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { preview: previewChangelog } = useWhatsNewSheet();

  useEffect(() => {
    if (isStaff && !isDeveloper) {
      router.replace("/staff");
    }
  }, [isStaff, isDeveloper, router]);

  const { data, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["staff-changelogs"],
      queryFn: ({ pageParam }) =>
        app.rest.get<APIChangelog[]>("/staff/changelogs", {
          ...(pageParam ? { before: pageParam } : {}),
          limit: PAGE_LIMIT,
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].id
          : undefined,
      enabled: isStaff && isDeveloper,
    });

  const changelogs = data?.pages.flat() ?? [];

  const chooseImage = () => {
    ImagePicker.openPicker({ mediaType: "photo" })
      .then((picked) => {
        const mime = picked.mime ?? "image/jpeg";
        setImage({
          uri: picked.path,
          mime,
          name: picked.filename ?? `changelog.${extensionForMime(mime)}`,
        });
      })
      .catch(() => undefined);
  };

  const publishMutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("body", body.trim());
      if (desktopVersion.trim())
        formData.append("desktopVersion", desktopVersion.trim());
      if (desktopRustVersion.trim())
        formData.append("desktopRustVersion", desktopRustVersion.trim());
      if (mobileVersion.trim())
        formData.append("mobileVersion", mobileVersion.trim());
      if (image)
        formData.append("image", {
          uri: image.uri,
          type: image.mime,
          name: image.name,
        } as unknown as Blob);
      return app.rest.postFormData<APIChangelog>("/staff/changelogs", formData);
    },
    onSuccess: async () => {
      setTitle("");
      setBody("");
      setImage(null);
      setDesktopVersion("");
      setDesktopRustVersion("");
      setMobileVersion("");
      setError(null);
      app.toasts.success(t("changelogs.published"));
      await queryClient.invalidateQueries({ queryKey: ["staff-changelogs"] });
    },
    onError: () => setError(t("changelogs.errors.publish")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => app.rest.delete(`/staff/changelogs/${id}`),
    onSuccess: async () => {
      app.toasts.success(t("changelogs.deleted"));
      await queryClient.invalidateQueries({ queryKey: ["staff-changelogs"] });
    },
    onError: () => setError(t("changelogs.errors.delete")),
  });

  if (!isStaff || !isDeveloper) return null;

  const canPublish =
    title.trim().length > 0 &&
    body.trim().length > 0 &&
    (!!desktopVersion.trim() ||
      !!desktopRustVersion.trim() ||
      !!mobileVersion.trim()) &&
    !publishMutation.isPending;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("pages.changelogs")} showBack backHref={"/staff"} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        <Typography level="body-sm" textColor="muted">
          {t("changelogs.description")}
        </Typography>

        <Box style={{ gap: 10 }}>
          <Input
            value={title}
            onChangeText={setTitle}
            placeholder={t("changelogs.titlePlaceholder")}
          />
          <Input
            value={body}
            onChangeText={setBody}
            placeholder={t("changelogs.bodyPlaceholder")}
            multiline
            style={{ minHeight: 120, textAlignVertical: "top" }}
          />
          <Typography level="body-xs" textColor="muted">
            {t("changelogs.imageLabel")}
          </Typography>
          <Box flexDirection="row" alignItems="center" gap={1}>
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              startDecorator={
                <ImageIcon size={16} color={theme.typography.colors.primary} />
              }
              onPress={chooseImage}
            >
              {t("changelogs.chooseImage")}
            </Button>
            {image ? (
              <>
                <Typography
                  level="body-sm"
                  textColor="muted"
                  truncate="single"
                  style={{ flexShrink: 1, minWidth: 0 }}
                >
                  {image.name}
                </Typography>
                <Button
                  size="sm"
                  variant="plain"
                  color="neutral"
                  startDecorator={
                    <XIcon size={16} color={theme.typography.colors.primary} />
                  }
                  onPress={() => setImage(null)}
                >
                  {t("changelogs.removeImage")}
                </Button>
              </>
            ) : null}
          </Box>
          <Typography level="body-xs" textColor="muted">
            {t("changelogs.desktopVersion")}
          </Typography>
          <Input
            value={desktopVersion}
            onChangeText={setDesktopVersion}
            placeholder={t("changelogs.versionPlaceholder")}
            autoCapitalize="none"
          />
          <Typography level="body-xs" textColor="muted">
            {t("changelogs.desktopRustVersion")}
          </Typography>
          <Input
            value={desktopRustVersion}
            onChangeText={setDesktopRustVersion}
            placeholder={t("changelogs.versionPlaceholder")}
            autoCapitalize="none"
          />
          <Typography level="body-xs" textColor="muted">
            {t("changelogs.mobileVersion")}
          </Typography>
          <Input
            value={mobileVersion}
            onChangeText={setMobileVersion}
            placeholder={t("changelogs.versionPlaceholder")}
            autoCapitalize="none"
          />
          {error ? (
            <Typography level="body-sm" color="danger">
              {error}
            </Typography>
          ) : null}
          <Box style={{ flexDirection: "row", gap: 8 }}>
            <Button
              variant="soft"
              color="neutral"
              onPress={() =>
                previewChangelog(
                  buildPreviewChangelog({
                    title,
                    body,
                    imageUrl: image?.uri ?? null,
                    desktopVersion,
                    desktopRustVersion,
                    mobileVersion,
                  }),
                )
              }
            >
              {t("changelogs.preview")}
            </Button>
            <Button
              variant="solid"
              color="primary"
              disabled={!canPublish}
              onPress={() => {
                if (
                  !desktopVersion.trim() &&
                  !desktopRustVersion.trim() &&
                  !mobileVersion.trim()
                ) {
                  setError(t("changelogs.errors.versionRequired"));
                  return;
                }
                publishMutation.mutate();
              }}
            >
              {publishMutation.isPending
                ? t("changelogs.publishing")
                : t("changelogs.publish")}
            </Button>
          </Box>
        </Box>

        <Box style={{ gap: 8 }}>
          {changelogs.length === 0 && !isFetching ? (
            <Typography level="body-sm" textColor="muted">
              {t("changelogs.empty")}
            </Typography>
          ) : null}

          {changelogs.map((entry) => (
            <Paper
              key={entry.id}
              variant="plain"
              style={{ padding: 12, borderRadius: 10, gap: 8 }}
            >
              <Box
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <Box style={{ flex: 1, gap: 2 }}>
                  <Typography level="body-sm" weight={700}>
                    {entry.title}
                  </Typography>
                  <Typography level="body-xs" textColor="muted">
                    {dayjs(entry.publishedAt).format("MMM D, YYYY")}
                    {entry.desktopVersion
                      ? ` · ${t("changelogs.desktop", { version: entry.desktopVersion })}`
                      : ""}
                    {entry.desktopRustVersion
                      ? ` · ${t("changelogs.desktopRust", { version: entry.desktopRustVersion })}`
                      : ""}
                    {entry.mobileVersion
                      ? ` · ${t("changelogs.mobile", { version: entry.mobileVersion })}`
                      : ""}
                  </Typography>
                </Box>
                <Box style={{ flexDirection: "row", gap: 6 }}>
                  <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    onPress={() => previewChangelog(entry)}
                  >
                    {t("changelogs.preview")}
                  </Button>
                  <Button
                    size="sm"
                    variant="soft"
                    color="danger"
                    disabled={deleteMutation.isPending}
                    onPress={() => deleteMutation.mutate(entry.id)}
                  >
                    {t("changelogs.delete")}
                  </Button>
                </Box>
              </Box>
              <MarkdownRenderer value={entry.body} />
            </Paper>
          ))}

          {hasNextPage ? (
            <Button
              variant="soft"
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? t("working") : t("home.loadMore")}
            </Button>
          ) : null}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffChangelogsScreen);
