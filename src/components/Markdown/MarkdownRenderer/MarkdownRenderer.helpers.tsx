import { Blockquote } from "@components/Markdown/components/Blockquote";
import { CustomEmoji } from "@components/Markdown/components/CustomEmoji";
import { Emoji } from "@components/Markdown/components/Emoji";
import { AppLink } from "@components/Markdown/components/mention/AppLink";
import { CommandMention } from "@components/Markdown/components/mention/CommandMention";
import { ChannelLink } from "@components/Markdown/components/mention/ChannelLink";
import { DefaultMention } from "@components/Markdown/components/mention/DefaultMention";
import { RoleMention } from "@components/Markdown/components/mention/RoleMention";
import { UserMention } from "@components/Markdown/components/mention/UserMention";
import { Spoiler } from "@components/Markdown/components/Spoiler";
import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { TextEffect } from "@components/Markdown/components/TextEffect";
import { Timestamp } from "@components/Markdown/components/Timestamp";
import {
  resolveShadowStyle,
  shimmerFill,
  type NameFill,
} from "@components/User/UserDisplayName";
import type { DisplayNameEffect, MarkdownTextAnimation } from "@mutualzz/types";
import type { Theme } from "@emotion/react";
import type { TypographyColor, TypographyLevel } from "@mutualzz/ui-core";
import type { ColorLike } from "@mutualzz/ui-core";
import type { Snowflake } from "@mutualzz/types";
import {
  CodeBlock,
  monospaceFontFamily,
} from "@components/Markdown/components/CodeBlock";
import { Box, Typography } from "@mutualzz/ui-native";
import { parseAppUrl } from "@utils/appUrl";
import { ESCAPED_LINK_ATTRIBUTE } from "@mutualzz/client";
import { openExternalLink } from "@utils/openExternalLink";
import { appStore } from "@hooks/useStores";
import type { ReactElement, ReactNode } from "react";
import {
  isInlineRole,
  type RendererRole,
} from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.types";
import { isValidElement } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

const inlineRowStyle = {
  flexDirection: "row" as const,
  flexWrap: "wrap" as const,
  alignItems: "center" as const,
};

const singleLineRowStyle = {
  flexDirection: "row" as const,
  flexWrap: "nowrap" as const,
  alignItems: "center" as const,
  overflow: "hidden" as const,
  minWidth: 0,
};

interface BlockStackFrame {
  token: any;
  children: ReactNode[];
  inlineLevel?: TypographyLevel;
  inlineWeight?: 700;
  inlineTextColor?: TypographyColor;
  itemCount?: number;
  listMarker?: string;
}

const nextListMarker = (listFrame: BlockStackFrame | undefined) => {
  if (!listFrame) return "•";
  const itemIndex = listFrame.itemCount ?? 0;
  listFrame.itemCount = itemIndex + 1;
  if (listFrame.token.type !== "ordered_list_open") return "•";
  const start = Number(listFrame.token.attrGet?.("start") ?? 1);
  return `${(Number.isFinite(start) ? start : 1) + itemIndex}.`;
};

const headingTypographyLevel = (tag: string): TypographyLevel => {
  switch (tag) {
    case "h1":
      return "h3";
    case "h2":
      return "h4";
    case "h3":
      return "h5";
    case "h4":
      return "h6";
    case "h5":
      return "body-lg";
    default:
      return "body-md";
  }
};

type RunSegment = string | ReactElement;

interface FormatFrame {
  segments: RunSegment[];
  textProps: {
    weight?: "bold" | 700;
    textColor?: TypographyColor | ColorLike | "inherit";
    style?: TextStyle;
  };
  fill?: NameFill;
  animation?: MarkdownTextAnimation;
}

const isTypographyElement = (node: ReactNode) =>
  isValidElement(node) && node.type === Typography;

const DEFAULT_INLINE_EMOJI_SIZE = 22;

const OWN_VIEW_TOKENS = new Set([
  "mention",
  "channel_link",
  "command_mention",
  "link",
  "spoiler",
  "spoiler_open",
]);

const createTextRunBuilder = (
  textProps: {
    level: TypographyLevel;
    textColor: TypographyColor | ColorLike | "inherit";
    weight?: 700;
    style?: StyleProp<TextStyle>;
    numberOfLines?: number;
  },
  theme: Theme,
  flushTo: (node: ReactNode) => void,
  inlineEmojiSize?: number,
) => {
  let segments: RunSegment[] = [];
  const formatStack: FormatFrame[] = [];
  let linkStack: { href: string; segments: RunSegment[] } | null = null;

  const activeSegments = () =>
    linkStack?.segments ??
    formatStack[formatStack.length - 1]?.segments ??
    segments;

  const flush = (key: string) => {
    if (segments.length === 0) return;
    flushTo(
      <Typography key={key} {...textProps}>
        {segments}
      </Typography>,
    );
    segments = [];
  };

  const renderFrames = (
    key: string,
    frameSegments: RunSegment[],
    frames: FormatFrame[],
  ) => {
    let weight = textProps.weight as FormatFrame["textProps"]["weight"];
    let textColor = textProps.textColor;
    let fill: NameFill | undefined;
    for (const frame of frames) {
      weight = frame.textProps.weight ?? weight;
      textColor = frame.textProps.textColor ?? textColor;
      fill = frame.fill ?? fill;
    }
    const style = [
      textProps.style,
      ...frames.map((frame) => frame.textProps.style),
    ];

    if (fill) {
      return (
        <TextEffect
          key={key}
          fill={fill}
          level={textProps.level}
          textColor={textColor}
          weight={weight}
          style={style}
        >
          {frameSegments}
        </TextEffect>
      );
    }

    return (
      <Typography
        key={key}
        {...textProps}
        weight={weight}
        textColor={textColor}
        style={style}
      >
        {frameSegments}
      </Typography>
    );
  };

  const pushFormatted = (
    key: string,
    frameSegments: RunSegment[],
    frameProps: FormatFrame["textProps"],
  ) => {
    if (frameSegments.length === 0) return;
    activeSegments().push(
      <Typography
        key={key}
        {...textProps}
        {...frameProps}
        style={[textProps.style, frameProps.style]}
      >
        {frameSegments}
      </Typography>,
    );
  };

  return {
    pushText(text: string) {
      if (text) activeSegments().push(text);
    },
    pushNewline() {
      activeSegments().push("\n");
    },
    pushEmoji(
      unicode: string | undefined,
      name: string | undefined,
      isEmojiOnly: boolean,
      key: string,
    ) {
      if (!unicode) return;
      activeSegments().push(
        <Emoji
          key={key}
          unicode={unicode}
          name={name}
          url=""
          inline={!isEmojiOnly}
          isEmojiOnly={isEmojiOnly}
          size={inlineEmojiSize}
        />,
      );
    },
    pushCustomEmoji(raw: string | undefined, key: string) {
      if (!raw) return;
      activeSegments().push(
        <CustomEmoji key={key} raw={raw} inline size={inlineEmojiSize} />,
      );
    },
    pushLink(content: string, href: string, key: string) {
      activeSegments().push(
        <Text
          key={key}
          style={{ color: theme.colors.info }}
          onPress={() => href && void openExternalLink(appStore, href)}
        >
          {content}
        </Text>,
      );
    },
    pushTimestamp(raw: string, key: string) {
      activeSegments().push(<Timestamp key={key} raw={raw} />);
    },
    pushCode(content: string, key: string) {
      activeSegments().push(
        <Text key={key} style={{ fontFamily: monospaceFontFamily }}>
          {content}
        </Text>,
      );
    },
    openStrong() {
      formatStack.push({
        segments: [],
        textProps: { weight: "bold", style: { fontWeight: "700" } },
      });
    },
    closeStrong(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      pushFormatted(key, frame.segments, frame.textProps);
    },
    openEm() {
      formatStack.push({
        segments: [],
        textProps: { style: { fontStyle: "italic" } },
      });
    },
    closeEm(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      pushFormatted(key, frame.segments, frame.textProps);
    },
    openUnderline() {
      formatStack.push({
        segments: [],
        textProps: { style: { textDecorationLine: "underline" } },
      });
    },
    closeUnderline(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      pushFormatted(key, frame.segments, frame.textProps);
    },
    openStrike() {
      formatStack.push({
        segments: [],
        textProps: { style: { textDecorationLine: "line-through" } },
      });
    },
    closeStrike(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      pushFormatted(key, frame.segments, frame.textProps);
    },
    openColor(hex: string) {
      formatStack.push({
        segments: [],
        textProps: { style: { color: hex } },
      });
    },
    closeColor(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      pushFormatted(key, frame.segments, frame.textProps);
    },
    openEffect(effect: DisplayNameEffect | null) {
      let inheritedColor: string | undefined;
      for (let i = formatStack.length - 1; i >= 0; i -= 1) {
        const color = formatStack[i].textProps.style?.color;
        if (color) {
          inheritedColor = String(color);
          break;
        }
      }
      const effectColor = inheritedColor ?? String(theme.colors.primary);
      const fill: NameFill | undefined =
        effect === "rainbow"
          ? { kind: "rainbow" }
          : effect === "shimmer"
            ? shimmerFill(
                inheritedColor ?? String(theme.typography.colors.primary),
                effectColor,
              )
            : undefined;
      formatStack.push({
        segments: [],
        textProps: {
          style: effect
            ? (resolveShadowStyle(effect, effectColor) ?? undefined)
            : undefined,
        },
        fill,
      });
    },
    closeEffect(key: string) {
      const frame = formatStack.pop();
      if (!frame) return;
      if (!frame.fill) {
        pushFormatted(key, frame.segments, frame.textProps);
        return;
      }
      if (linkStack || formatStack.some((outer) => outer.animation)) {
        activeSegments().push(renderFrames(key, frame.segments, [frame]));
        return;
      }
      flush(`${key}-before`);
      formatStack.forEach((outerFrame, index) => {
        if (outerFrame.segments.length > 0) {
          flushTo(
            renderFrames(
              `${key}-outer-${index}`,
              outerFrame.segments,
              formatStack.slice(0, index + 1),
            ),
          );
        }
        outerFrame.segments = [];
      });
      flushTo(renderFrames(key, frame.segments, [...formatStack, frame]));
    },
    openAnimation(animation: MarkdownTextAnimation | null) {
      formatStack.push({
        segments: [],
        textProps: {},
        ...(animation ? { animation } : null),
      });
    },
    closeAnimation(key: string) {
      const frame = formatStack.pop();
      if (!frame || frame.segments.length === 0) return;
      if (!frame.animation) {
        pushFormatted(key, frame.segments, frame.textProps);
        return;
      }

      const frames = [...formatStack, frame];
      let weight = textProps.weight as FormatFrame["textProps"]["weight"];
      let textColor = textProps.textColor;
      for (const outer of frames) {
        weight = outer.textProps.weight ?? weight;
        textColor = outer.textProps.textColor ?? textColor;
      }
      const animated = (
        <TextAnimation
          key={key}
          animation={frame.animation}
          level={textProps.level}
          textColor={textColor}
          weight={weight}
          style={[
            textProps.style,
            ...frames.map((outer) => outer.textProps.style),
          ]}
        >
          {frame.segments}
        </TextAnimation>
      );

      if (
        linkStack ||
        formatStack.some((outer) => outer.fill || outer.animation)
      ) {
        activeSegments().push(animated);
        return;
      }

      flush(`${key}-before`);
      formatStack.forEach((outerFrame, index) => {
        if (outerFrame.segments.length > 0) {
          flushTo(
            renderFrames(
              `${key}-outer-${index}`,
              outerFrame.segments,
              formatStack.slice(0, index + 1),
            ),
          );
        }
        outerFrame.segments = [];
      });
      flushTo(animated);
    },
    openLink(href: string) {
      linkStack = { href, segments: [] };
    },
    closeLink(key: string) {
      if (!linkStack) return;
      const { href, segments: linkSegments } = linkStack;
      linkStack = null;
      activeSegments().push(
        <Text
          key={key}
          style={{ color: theme.colors.info }}
          onPress={() => href && void openExternalLink(appStore, href)}
        >
          {linkSegments}
        </Text>,
      );
    },
    flush,
    hasContent: () => segments.length > 0,
    isFormatting: () => formatStack.length > 0 || !!linkStack,
  };
};

export const renderBlocks = (
  theme: Theme,
  tokens: any[],
  isEmojiOnly: boolean,
  spaceId?: Snowflake | null,
  textColor: TypographyColor | ColorLike | "inherit" = "primary",
  textStyle?: StyleProp<TextStyle>,
  baseLevel?: TypographyLevel,
  role: RendererRole = "chat",
  singleLine = isInlineRole(role),
) => {
  const out: ReactNode[] = [];
  const stack: BlockStackFrame[] = [];

  const currentInlineStyle = () => {
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      const frame = stack[i];
      if (frame.inlineLevel) {
        return {
          level: frame.inlineLevel,
          weight: frame.inlineWeight,
          textColor: frame.inlineTextColor,
        };
      }
    }
    return undefined;
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (t.type.endsWith("_open")) {
      stack.push({
        token: t,
        children: [],
        ...(t.type === "heading_open"
          ? {
              inlineLevel: headingTypographyLevel(t.tag),
              inlineWeight: 700 as const,
            }
          : null),
        ...(t.type === "small_open"
          ? {
              inlineLevel: "body-xs" as const,
              inlineTextColor: "muted" as const,
            }
          : null),
        ...(t.type === "list_item_open"
          ? { listMarker: nextListMarker(stack[stack.length - 1]) }
          : null),
      });
      continue;
    }
    if (t.type.endsWith("_close")) {
      const node = stack.pop();
      if (!node) continue;
      const el = renderBlockNode(
        theme,
        node.token,
        node.children,
        i,
        node.listMarker,
      );
      if (stack.length) stack[stack.length - 1].children.push(el);
      else out.push(el);
      continue;
    }

    if (t.type === "inline") {
      const inlineStyle = currentInlineStyle();
      const inline = renderInline(
        theme,
        t.children ?? [],
        isEmojiOnly,
        spaceId,
        inlineStyle?.textColor ?? textColor,
        inlineStyle?.level ?? baseLevel,
        inlineStyle?.weight,
        textStyle,
        role,
        singleLine,
      );
      if (stack.length) stack[stack.length - 1].children.push(inline);
      else out.push(inline);
      continue;
    }

    if (t.type === "blank_line") {
      const blankLine = (
        <Typography key={`blank-line-${i}`} level="body-sm">
          {" "}
        </Typography>
      );
      if (stack.length) stack[stack.length - 1].children.push(blankLine);
      else out.push(blankLine);
      continue;
    }

    if (t.type === "fence" || t.type === "code_block") {
      const language = t.info?.trim().split(/\s+/)[0] || null;
      const codeBlock = (
        <CodeBlock
          key={`code-block-${i}`}
          code={t.content.replace(/\n$/, "")}
          language={language}
        />
      );
      if (stack.length) stack[stack.length - 1].children.push(codeBlock);
      else out.push(codeBlock);
      continue;
    }

    const inlineStyle = currentInlineStyle();
    const leaf = renderInline(
      theme,
      [t],
      isEmojiOnly,
      spaceId,
      textColor,
      inlineStyle?.level ?? baseLevel,
      inlineStyle?.weight,
      textStyle,
      role,
      singleLine,
    );
    if (stack.length) stack[stack.length - 1].children.push(leaf);
    else out.push(leaf);
  }

  return out;
};

export const renderBlockNode = (
  theme: Theme,
  openToken: any,
  children: ReactNode[],
  key: number,
  listMarker = "•",
) => {
  switch (openToken.type) {
    case "paragraph_open":
    case "small_open":
      return (
        <Box key={key} style={{ flexShrink: 1, alignSelf: "stretch" }}>
          {children}
        </Box>
      );

    case "heading_open": {
      return (
        <Box
          key={key}
          style={{
            alignSelf: "stretch",
            marginTop: 12,
            marginBottom: 4,
            gap: 2,
          }}
        >
          {children}
        </Box>
      );
    }

    case "blockquote_open":
      return (
        <Blockquote key={key}>
          <Box
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {children}
          </Box>
        </Blockquote>
      );

    case "bullet_list_open":
    case "ordered_list_open":
      return (
        <Box
          key={key}
          style={{
            gap: 4,
            paddingLeft: 8,
            alignSelf: "stretch",
            marginVertical: 4,
          }}
        >
          {children}
        </Box>
      );

    case "list_item_open": {
      return (
        <Box
          key={key}
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 8,
            alignSelf: "stretch",
          }}
        >
          <Typography
            level="body-sm"
            textColor={theme.typography.colors.primary}
          >
            {listMarker}
          </Typography>
          <Box style={{ flex: 1, gap: 2 }}>{children}</Box>
        </Box>
      );
    }

    default:
      return (
        <Box
          key={key}
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {children}
        </Box>
      );
  }
};

export const renderInline = (
  theme: Theme,
  tokens: any[],
  isEmojiOnly: boolean,
  spaceId?: Snowflake | null,
  textColor: TypographyColor | ColorLike | "inherit" = "primary",
  level: TypographyLevel = "body-sm",
  weight?: 700,
  textStyle?: StyleProp<TextStyle>,
  role: RendererRole = "chat",
  singleLine = isInlineRole(role),
) => {
  const out: ReactNode[] = [];
  const stack: { type: string; attrs?: any; children: ReactNode[] }[] = [];
  const isInline = isInlineRole(role);
  const hasInlineEmoji = tokens.some(
    (token) => token.type === "emoji" || token.type === "customEmoji",
  );
  const textEmojiSize = Math.round(
    theme.typography.levels[level].fontSize * 1.2,
  );
  const inlineEmojiSize = singleLine
    ? textEmojiSize
    : Math.max(DEFAULT_INLINE_EMOJI_SIZE, textEmojiSize);

  const textProps = singleLine
    ? {
        level,
        textColor,
        weight,
        style: [
          textStyle,
          { flexShrink: 1 },
          hasInlineEmoji ? { lineHeight: undefined } : null,
        ],
        numberOfLines: 1,
      }
    : {
        level,
        textColor,
        weight,
        style: textStyle,
      };

  let flushTarget: (node: ReactNode) => void = (node) => {
    out.push(node);
  };

  const pushNode = (node: ReactNode) => {
    if (stack.length && stack[stack.length - 1].type !== "spoiler") {
      stack[stack.length - 1].children.push(node);
      return;
    }
    flushTarget(node);
  };

  const splitsLines = tokens.some(({ type }) => OWN_VIEW_TOKENS.has(type));
  const lineStarts = [0];

  const run = createTextRunBuilder(textProps, theme, pushNode, inlineEmojiSize);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (token.type === "emoji") {
      if (isEmojiOnly) {
        run.flush(`run-${i}`);
        pushNode(
          <Emoji
            key={`emoji-${i}`}
            name={token.attrGet?.("name")}
            url={token.attrGet?.("url")}
            unicode={token.attrGet?.("unicode")}
            isEmojiOnly
          />,
        );
      } else {
        run.pushEmoji(
          token.attrGet?.("unicode"),
          token.attrGet?.("name"),
          false,
          `emoji-${i}`,
        );
      }
      continue;
    }

    if (token.type === "customEmoji") {
      if (isEmojiOnly) {
        run.flush(`run-${i}`);
        pushNode(
          <CustomEmoji
            key={`custom-emoji-${i}`}
            raw={token.content}
            isEmojiOnly
          />,
        );
      } else {
        run.pushCustomEmoji(token.content, `custom-emoji-${i}`);
      }
      continue;
    }

    if (token.type === "mention") {
      run.flush(`run-${i}`);
      const type = token.attrGet?.("type");
      const id = token.attrGet?.("id") ?? "";

      if (type === "user") {
        pushNode(
          <UserMention
            key={`mention-user-${i}`}
            userId={id}
            spaceId={spaceId}
          />,
        );
      } else if (type === "role") {
        pushNode(
          <RoleMention
            key={`mention-role-${i}`}
            roleId={id}
            spaceId={spaceId}
          />,
        );
      } else if (
        (type === "everyone" || type === "here") &&
        role === "channel"
      ) {
        run.pushText(`@${type}`);
      } else if (type === "everyone" || type === "here") {
        pushNode(
          <DefaultMention key={`mention-default-${i}`} mentionId={id} />,
        );
      } else {
        run.pushText(token.content);
      }
      continue;
    }

    if (token.type === "timestamp") {
      run.pushTimestamp(token.content, `timestamp-${i}`);
      continue;
    }

    if (token.type === "channel_link") {
      run.flush(`run-${i}`);
      pushNode(
        <ChannelLink
          key={`channel-link-${i}`}
          channelId={token.attrGet?.("id") ?? ""}
        />,
      );
      continue;
    }

    if (token.type === "command_mention") {
      run.flush(`run-${i}`);
      pushNode(
        <CommandMention
          key={`command-mention-${i}`}
          name={token.attrGet?.("name") ?? ""}
          commandId={token.attrGet?.("id") ?? ""}
        />,
      );
      continue;
    }

    if (token.type === "link") {
      const href = token.attrGet?.("href") ?? token.content;
      const appLink =
        token.content === href && !token.attrGet?.(ESCAPED_LINK_ATTRIBUTE)
          ? parseAppUrl(href)
          : null;
      if (appLink) {
        run.flush(`run-${i}`);
        pushNode(<AppLink key={`app-link-${i}`} link={appLink} />);
        continue;
      }
      run.pushLink(
        token.content,
        token.attrGet?.("href") ?? token.content,
        `link-${i}`,
      );
      continue;
    }

    if (token.type === "spoiler") {
      run.flush(`run-${i}`);
      pushNode(<Spoiler key={`spoiler-${i}`}>{token.content}</Spoiler>);
      continue;
    }

    if (token.type === "text") {
      run.pushText(token.content);
      continue;
    }

    if (token.type === "code_inline") {
      run.pushCode(token.content, `code-${i}`);
      continue;
    }

    if (token.type === "softbreak" || token.type === "hardbreak") {
      if (isInline) run.pushText(" ");
      else if (splitsLines && stack.length === 0 && !run.isFormatting()) {
        run.flush(`run-${i}`);
        lineStarts.push(out.length);
      } else run.pushNewline();
      continue;
    }

    if (token.type === "strikethrough") {
      run.openStrike();
      run.pushText(token.content);
      run.closeStrike(`strikethrough-${i}`);
      continue;
    }

    if (token.type === "link_open") {
      run.openLink(token.attrGet("href"));
      continue;
    }

    if (token.type === "link_close") {
      run.closeLink(`a-${i}`);
      continue;
    }

    if (token.type === "strong") {
      run.openStrong();
      run.pushText(token.content);
      run.closeStrong(`strong-${i}`);
      continue;
    }

    if (token.type === "em") {
      run.openEm();
      run.pushText(token.content);
      run.closeEm(`em-${i}`);
      continue;
    }

    if (token.type === "underline") {
      run.openUnderline();
      run.pushText(token.content);
      run.closeUnderline(`u-${i}`);
      continue;
    }

    if (token.type === "strong_open") {
      run.openStrong();
      continue;
    }
    if (token.type === "strong_close") {
      run.closeStrong(`strong-${i}`);
      continue;
    }

    if (token.type === "em_open") {
      run.openEm();
      continue;
    }
    if (token.type === "em_close") {
      run.closeEm(`em-${i}`);
      continue;
    }

    if (token.type === "underline_open") {
      run.openUnderline();
      continue;
    }
    if (token.type === "underline_close") {
      run.closeUnderline(`u-${i}`);
      continue;
    }

    if (token.type === "spoiler_open") {
      run.flush(`run-${i}`);
      const spoilerChildren: ReactNode[] = [];
      stack.push({ type: "spoiler", children: spoilerChildren });
      flushTarget = (node) => {
        spoilerChildren.push(node);
      };
      continue;
    }
    if (token.type === "spoiler_close") {
      run.flush(`run-${i}`);
      const node = stack.pop()!;
      flushTarget = (node) => {
        out.push(node);
      };
      pushNode(<Spoiler key={`spoiler-${i}`}>{node.children}</Spoiler>);
      continue;
    }

    if (token.type === "effect_open") {
      run.openEffect(
        (token.attrGet?.("effect") as DisplayNameEffect | null) ?? null,
      );
      continue;
    }
    if (token.type === "effect_close") {
      run.closeEffect(`effect-${i}`);
      continue;
    }

    if (token.type === "anim_open") {
      run.openAnimation(
        (token.attrGet?.("anim") as MarkdownTextAnimation | null) ?? null,
      );
      continue;
    }
    if (token.type === "anim_close") {
      run.closeAnimation(`anim-${i}`);
      continue;
    }

    if (token.type === "color_open") {
      const hex = token.attrGet("color");
      if (hex) run.openColor(hex);
      continue;
    }
    if (token.type === "color_close") {
      run.closeColor(`color-${i}`);
      continue;
    }

    if (token.type === "s_open") {
      run.openStrike();
      continue;
    }
    if (token.type === "s_close") {
      run.closeStrike(`del-${i}`);
      continue;
    }
  }

  run.flush("run-final");

  while (stack.length) {
    const node = stack.pop()!;
    pushNode(
      <Box key={`unclosed-${stack.length}`} style={inlineRowStyle}>
        {node.children}
      </Box>,
    );
  }

  const needsInlineRow = out.some((node) => !isTypographyElement(node));

  if (lineStarts.length > 1)
    return (
      <Box
        key={`inline-${out.length}`}
        style={{ flexShrink: 1, alignSelf: "stretch" }}
      >
        {lineStarts.map((start, index) => {
          const line = out.slice(start, lineStarts[index + 1]);
          return (
            <Box key={`line-${index}`} style={inlineRowStyle}>
              {line.length > 0 ? (
                line
              ) : (
                <Typography {...textProps}> </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    );

  return (
    <Box
      key={`inline-${out.length}`}
      style={
        singleLine
          ? { ...singleLineRowStyle, flexShrink: 1 }
          : {
              ...(needsInlineRow ? inlineRowStyle : null),
              flexShrink: 1,
              alignSelf: "stretch",
            }
      }
    >
      {out}
    </Box>
  );
};
