import type { APIAttachment } from "@mutualzz/types";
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

const safeFileName = (attachment: APIAttachment) => {
  const name = attachment.filename?.trim() || attachment.id;
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
};

export async function shareAttachment(
  app: AppStore,
  attachment: APIAttachment,
) {
  try {
    const directory = new Directory(Paths.cache, "attachments");
    if (!directory.exists) directory.create({ intermediates: true });

    const destination = new File(
      directory,
      `${attachment.id}-${safeFileName(attachment)}`,
    );
    const file = destination.exists
      ? destination
      : await File.downloadFileAsync(attachment.url, destination, {
          idempotent: true,
        });

    await Sharing.shareAsync(file.uri, {
      mimeType: attachment.contentType,
      dialogTitle: attachment.filename,
    });
  } catch {
    app.toasts.error(i18n.t("common:media.downloadFailed"));
  }
}
