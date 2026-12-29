import type { APIAttachment, APIAttachmentOriginal } from "@mutualzz/types";
import type { Theme } from "@emotion/react";
import type { AppStore } from "@stores/App.store";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import i18n from "../i18n";

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function extensionForAttachmentMime(mime: string, isVideo: boolean) {
  if (isVideo) {
    if (mime.includes("quicktime")) return "mov";
    return "mp4";
  }
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("jxl")) return "jxl";
  if (mime.includes("heic") || mime.includes("heif")) return "heic";
  return "jpg";
}

export function resolvePickedAttachmentName(
  fileName: string | null | undefined,
  mime: string,
  isVideo: boolean,
) {
  const trimmed = fileName?.trim();
  if (trimmed) return trimmed;
  return `attachment.${extensionForAttachmentMime(mime, isVideo)}`;
}

export function formatMediaTime(seconds: number) {
  if (!isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export const getAttachmentTypeColor = (contentType: string, theme: Theme) => {
  if (contentType.startsWith("audio/")) return theme.colors.warning;
  if (contentType.includes("pdf")) return theme.colors.danger;
  return theme.colors.info;
};

export type DownloadableAttachment = Pick<APIAttachment, "id" | "original"> &
  APIAttachmentOriginal;

const safeFileName = (filename: string, fallback: string) => {
  const name = filename?.trim() || fallback;
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
};

export async function shareAttachment(
  app: AppStore,
  attachment: DownloadableAttachment,
) {
  const source = attachment.original ?? attachment;

  try {
    const directory = new Directory(Paths.cache, "attachments");
    if (!directory.exists) directory.create({ intermediates: true });

    const destination = new File(
      directory,
      `${attachment.id}-${safeFileName(source.filename, attachment.id)}`,
    );
    const file = destination.exists
      ? destination
      : await File.downloadFileAsync(source.url, destination, {
          idempotent: true,
        });

    await Sharing.shareAsync(file.uri, {
      mimeType: source.contentType,
      dialogTitle: source.filename,
    });
  } catch {
    app.toasts.error(i18n.t("common:media.downloadFailed"));
  }
}

export const MAX_ATTACHMENT_SIZE = 100 * 1024 * 1024;
