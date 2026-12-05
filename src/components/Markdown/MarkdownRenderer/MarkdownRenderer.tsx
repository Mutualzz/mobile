import { renderBlocks } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.helpers";
import type { MarkdownRendererProps } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.types";
import { brOnEmpty } from "@components/Markdown/MarkdownRenderer/plugins/brOnEmpty";
import { customEmojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/customEmoji";
import { escapedTextPlugin } from "@components/Markdown/MarkdownRenderer/plugins/escapedText";
import { effectPlugin } from "@components/Markdown/MarkdownRenderer/plugins/effect";
import { emojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/emoji";
import { emphasisPlugin } from "@components/Markdown/MarkdownRenderer/plugins/emphasis";
import { flattenFormatTokens } from "@components/Markdown/MarkdownRenderer/plugins/formatToken";
import { linkPlugin } from "@components/Markdown/MarkdownRenderer/plugins/links";
import { mentionPlugin } from "@components/Markdown/MarkdownRenderer/plugins/mention";
import { smallTextPlugin } from "@components/Markdown/MarkdownRenderer/plugins/smallText";
import { spoilerPlugin } from "@components/Markdown/MarkdownRenderer/plugins/spoiler";
import { channelLinkPlugin } from "@components/Markdown/MarkdownRenderer/plugins/channelLink";
import { colorPlugin } from "@components/Markdown/MarkdownRenderer/plugins/color";
import { strikethroughPlugin } from "@components/Markdown/MarkdownRenderer/plugins/strikethrough";
import { timestampPlugin } from "@components/Markdown/MarkdownRenderer/plugins/timestamp";
import { underlinePlugin } from "@components/Markdown/MarkdownRenderer/plugins/underline";
import { Paper } from "@components/Paper";
import { useTheme } from "@mutualzz/ui-native";
import { isEmojiOnlyMessage } from "@utils/emojis/isEmojiOnlyMessage";
import MarkdownIt from "markdown-it";
import { observer } from "mobx-react-lite";
import { useMemo } from "react";

export const MarkdownRenderer = observer(
  ({
    color = "neutral",
    textColor = "primary",
    variant = "plain",
    enlargeEmojiOnly = true,
    spaceId,
    value,
    textStyle,
    level,
    ...props
  }: MarkdownRendererProps) => {
    const { theme } = useTheme();

    const isEmojiOnly = useMemo(
      () => isEmojiOnlyMessage(value, enlargeEmojiOnly),
      [value, enlargeEmojiOnly],
    );

    const md = useMemo(() => {
      const instance = new MarkdownIt("default", {
        html: false,
        linkify: false,
        typographer: true,
        breaks: true,
      });

      instance.linkify.set({ fuzzyLink: false });

      instance.disable("emphasis");
      instance.disable("strikethrough");
      instance.disable("table");
      instance.disable("hr");
      instance.disable("image");

      instance.use(brOnEmpty);
      instance.use(smallTextPlugin);
      instance.use(spoilerPlugin);
      instance.use(colorPlugin);
      instance.use(effectPlugin);
      instance.use(mentionPlugin);
      instance.use(channelLinkPlugin);
      instance.use(timestampPlugin);
      instance.use(strikethroughPlugin);
      instance.use(emphasisPlugin);
      instance.use(underlinePlugin);
      instance.use(linkPlugin);
      instance.use(emojiPlugin);
      instance.use(customEmojiPlugin);
      instance.use(escapedTextPlugin);

      instance.core.ruler.push("flatten_format", (state) => {
        for (const token of state.tokens) {
          if (token.type === "inline" && token.children) {
            token.children = flattenFormatTokens(token.children);
          }
        }
      });

      return instance;
    }, []);

    const tokens = useMemo(() => {
      const raw = value ?? "";
      const capped = raw.length > 8_000 ? `${raw.slice(0, 8_000)}\n…` : raw;
      try {
        return md.parse(capped, {});
      } catch {
        return md.parse(capped.slice(0, 500), {});
      }
    }, [md, value]);

    return (
      <Paper
        color={color}
        variant={variant}
        style={{
          flexShrink: 1,
        }}
        {...props}
      >
        {renderBlocks(
          theme,
          tokens,
          isEmojiOnly,
          spaceId,
          textColor,
          textStyle,
          level,
        )}
      </Paper>
    );
  },
);
