import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import {
  channelLinkRegex,
  commandMentionRegex,
  parseTimestamp,
  timestampRegex,
} from "@mutualzz/client";
import { stripMarkdown } from "@mutualzz/validators";
import type { AppStore } from "@stores/App.store";
import type { TFunction } from "i18next";
import {
  formatAbsoluteTimestamp,
  formatRelativeTimestamp,
} from "./formatTimestamp";

export const plainMessagePreview = (
  content: string,
  app: AppStore,
  t: TFunction,
  locale: string,
) => {
  const channelLabel = (channelId: string) => {
    const channel = app.channels.get(channelId);
    const canView = channel?.space?.members.me?.canViewChannel(channel);
    return channel?.name && canView
      ? `#${markdownToPlainText(channel.name)}`
      : `#${t("chat:mentions.channelNoAccess")}`;
  };

  const timestampLabel = (raw: string) => {
    const timestamp = parseTimestamp(raw);
    if (!timestamp) return raw;

    const { seconds, style } = timestamp;
    return style === "R"
      ? formatRelativeTimestamp(seconds, Date.now(), locale)
      : formatAbsoluteTimestamp(seconds, style, locale);
  };

  return stripMarkdown(content, (text, protect) =>
    text
      .replace(channelLinkRegex, (_match, channelId: string) =>
        protect(channelLabel(channelId)),
      )
      .replace(commandMentionRegex, (_match, name: string) =>
        protect(`/${name}`),
      )
      .replace(timestampRegex, (raw: string) => protect(timestampLabel(raw))),
  );
};
