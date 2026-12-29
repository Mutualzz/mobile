import { renderBlocks } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.helpers";
import { MarkdownChannelContext } from "@components/Markdown/MarkdownRenderer/MarkdownChannel.context";
import { getMarkdown } from "@components/Markdown/MarkdownRenderer/markdownParser";
import {
  isInlineRole,
  type MarkdownRendererProps,
} from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.types";
import { Paper } from "@components/Paper";
import { useTheme } from "@mutualzz/ui-native";
import { isEmojiOnlyMessage } from "@utils/emojis/isEmojiOnlyMessage";
import { observer } from "mobx-react-lite";
import { useMemo } from "react";

export const MarkdownRenderer = observer(
  ({
    color = "neutral",
    textColor = "primary",
    variant = "plain",
    enlargeEmojiOnly = true,
    spaceId,
    channelId,
    value,
    textStyle,
    level,
    role = "chat",
    multiline = false,
    ...props
  }: MarkdownRendererProps) => {
    const { theme } = useTheme();
    const isInline = isInlineRole(role);
    const singleLine = isInline && !multiline;

    const isEmojiOnly = useMemo(
      () => !isInline && isEmojiOnlyMessage(value, enlargeEmojiOnly),
      [value, enlargeEmojiOnly, isInline],
    );

    const tokens = useMemo(() => {
      const md = getMarkdown(role);
      const raw = isInline
        ? (value ?? "").replace(/\s*\n\s*/g, " ")
        : (value ?? "");
      const capped = raw.length > 8_000 ? `${raw.slice(0, 8_000)}\n…` : raw;
      try {
        return md.parse(capped, {});
      } catch {
        return md.parse(capped.slice(0, 500), {});
      }
    }, [value, role, isInline]);

    return (
      <Paper
        color={color}
        variant={variant}
        style={
          singleLine
            ? {
                flexShrink: 1,
                minWidth: 0,
                flexDirection: "row",
                alignItems: "center",
                overflow: "hidden",
              }
            : { flexShrink: 1 }
        }
        {...props}
      >
        <MarkdownChannelContext value={channelId}>
          {renderBlocks(
            theme,
            tokens,
            isEmojiOnly,
            spaceId,
            textColor,
            textStyle,
            level,
            role,
            singleLine,
          )}
        </MarkdownChannelContext>
      </Paper>
    );
  },
);
