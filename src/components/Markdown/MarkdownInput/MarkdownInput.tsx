import { useLatestRef } from "@hooks/useLatestRef";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Paper } from "@components/Paper";
import { ChannelAutocomplete } from "@components/Markdown/MarkdownInput/ChannelAutocomplete";
import { EmojiAutocomplete } from "@components/Markdown/MarkdownInput/EmojiAutocomplete";
import { MentionAutocomplete } from "@components/Markdown/MarkdownInput/MentionAutocomplete";
import { FormattingToolbar } from "@components/Markdown/MarkdownInput/FormattingToolbar";
import { TagAutocomplete } from "@components/Markdown/MarkdownInput/TagAutocomplete";
import { useAppStore } from "@hooks/useStores";
import type {
  MarkdownStyle,
  MarkdownTextInputProps,
} from "@expensify/react-native-live-markdown";
import { normalizeTypography } from "@mutualzz/ui-core";
import {
  ExpressionType,
  type MentionType,
  type Snowflake,
} from "@mutualzz/types";
import {
  type PaperProps,
  MAX_FONT_SCALE_MULTIPLIER,
  useFontScale,
  useNativeFontResolver,
  useTheme,
} from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import {
  detectChannelQuery,
  detectColonQuery,
  detectMentionQuery,
  detectTagQuery,
  formatMentionMarkdown,
  type MarkdownTagName,
} from "@utils/markdown/composerQueries";
import { applyEmojiTransforms } from "@utils/markdown/emojiTransforms";
import {
  buildDeduplicatedEmojiLabels,
  canUseCustomEmoji,
} from "@utils/expressions";
import {
  getActiveTagValue,
  getActiveWrappers,
  isQuoteActive,
  toggleQuote,
  toggleWrapper,
  wrapWithTag,
  type FormatWrapper,
  type FormattingResult,
} from "@utils/markdown/formatting";
import { liveMarkdownParser } from "@utils/markdown/liveMarkdownParser";
import { formatTimestampLabel } from "@utils/formatTimestamp";
import { parseAppUrl } from "@utils/appUrl";
import {
  resolveAppLinkLabel,
  resolveRawPillLabel,
} from "@utils/markdown/appLinkLabels";
import {
  convertTypedPills,
  escapeEntityAtCaret,
  shiftEntitiesForEdit,
  type MentionEntity,
} from "@utils/markdown/mentionEntities";
import { makeTextMetrics } from "@utils/markdown/metrics";
import { replaceRange } from "@utils/markdown/textUtils";
import { type Selection } from "@utils/markdown/types";
import type { Emoji } from "emojibase";
import { observer } from "mobx-react-lite";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type ReactNode,
  type RefAttributes,
} from "react";
import { useTranslation } from "react-i18next";
import { Text, View, type TextInput } from "react-native";

type MarkdownTextInputComponent = ForwardRefExoticComponent<
  MarkdownTextInputProps & RefAttributes<TextInput>
>;

const MarkdownTextInput: MarkdownTextInputComponent =
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@expensify/react-native-live-markdown/src/MarkdownTextInput").default;

interface Props extends Omit<PaperProps, "onChange"> {
  value: string;
  onChange: (next: string) => void;

  selection: Selection;
  onChangeSelection: (next: Selection) => void;

  entities?: MentionEntity[];
  onChangeEntities?: (next: MentionEntity[]) => void;

  channelId?: Snowflake;
  enableEmoticons?: boolean;
  enableMentions?: boolean;
  enableEmojiAutocomplete?: boolean;
  enableTagSuggestions?: boolean;
  formattingToolbarOpen?: boolean;

  paddingLeft?: number;
  paddingRight?: number;
  paddingTop?: number;
  paddingBottom?: number;

  placeholder?: string;
  editable?: boolean;
  endAdornment?: ReactNode;
  endAdornmentTop?: number;
  startAdornment?: ReactNode;
  autoFocus?: boolean;
  nativeID?: string;
  singleLine?: boolean;
  onSubmit?: () => void;
}

export const MarkdownInput = observer(
  ({
    value,
    onChange,
    selection,
    onChangeSelection,
    entities: controlledEntities,
    onChangeEntities: controlledOnChangeEntities,
    channelId,
    enableEmoticons: enableEmoticonsProp,
    enableMentions = true,
    enableEmojiAutocomplete = true,
    enableTagSuggestions = false,
    formattingToolbarOpen = false,
    placeholder,
    editable = true,
    endAdornment,
    endAdornmentTop,
    startAdornment,
    autoFocus = false,
    nativeID,
    singleLine = false,
    onSubmit,

    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,

    ...props
  }: Props) => {
    const app = useAppStore();
    const enableEmoticons =
      enableEmoticonsProp ?? app.settings?.convertEmoticons ?? true;
    const { theme } = useTheme();
    const { i18n } = useTranslation();
    const fontScale = useFontScale();
    const inputRef = useRef<TextInput>(null);

    const [uncontrolledEntities, setUncontrolledEntities] = useState<
      MentionEntity[]
    >([]);
    const entities = controlledEntities ?? uncontrolledEntities;
    const onChangeEntities =
      controlledOnChangeEntities ?? setUncontrolledEntities;

    const channel = channelId ? app.channels.get(channelId) : null;

    const customEmojiLabels = useMemo(() => {
      const me = channel?.spaceId
        ? app.spaces.get(channel.spaceId)?.members.me
        : null;
      const joinedSpaceIds = app.spaces.all.map((space) => space.id);
      const usableEmojis = app.expressions.all.filter(
        (expression) =>
          expression.type === ExpressionType.Emoji &&
          canUseCustomEmoji(
            app.account?.id ?? "",
            expression,
            me,
            channel,
            joinedSpaceIds,
          ),
      );
      const labels = buildDeduplicatedEmojiLabels(usableEmojis);
      return usableEmojis.map(
        (expression) => labels.get(expression) ?? expression.name,
      );
    }, [app.account?.id, app.expressions.all, app.spaces.all, channel]);

    const fontResolver = useNativeFontResolver();
    const metrics = useMemo(
      () =>
        makeTextMetrics({
          ...normalizeTypography(theme.typography.levels["body-md"]),
          fontFamily: fontResolver?.("400")?.fontFamily,
          paddingLeft,
          paddingRight,
          paddingTop,
          paddingBottom,
        }),
      [
        paddingBottom,
        paddingLeft,
        paddingRight,
        paddingTop,
        fontResolver,
        theme.typography.levels,
        fontScale,
      ],
    );

    const markdownStyle: MarkdownStyle = useMemo(
      () => ({
        syntax: { color: theme.typography.colors.muted },
        link: { color: theme.colors.info },
        emoji: { fontSize: metrics.fontSize, fontFamily: metrics.fontFamily },
        mentionUser: {
          color: theme.colors.primary,
          backgroundColor: `${theme.colors.primary}18`,
        },
        mentionHere: {
          color: theme.colors.primary,
          backgroundColor: `${theme.colors.primary}18`,
        },
        mentionReport: {
          color: theme.typography.colors.primary,
          backgroundColor: `${theme.typography.colors.muted}44`,
        },
        code: {
          fontFamily: "monospace",
          fontSize: metrics.fontSize,
          color: theme.typography.colors.primary,
          backgroundColor: `${theme.typography.colors.muted}22`,
        },
        pre: {
          fontFamily: "monospace",
          fontSize: metrics.fontSize,
          color: theme.typography.colors.primary,
          backgroundColor: `${theme.typography.colors.muted}22`,
        },
        h1: { fontSize: metrics.fontSize ? metrics.fontSize * 1.3 : 20 },
        blockquote: {
          borderColor: theme.typography.colors.muted,
          borderWidth: 2,
          marginLeft: 6,
          paddingLeft: 8,
        },
      }),
      [
        metrics.fontFamily,
        metrics.fontSize,
        theme.colors.info,
        theme.colors.primary,
        theme.typography.colors.muted,
        theme.typography.colors.primary,
      ],
    );

    const selectionRef = useLatestRef<Selection>(selection);

    const showPlaceholder = !value && !!placeholder;

    const mentionQuery = useMemo(() => {
      if (!enableMentions || !channel) return null;
      return detectMentionQuery(value, selection);
    }, [channel, enableMentions, selection, value]);

    const channelQuery = useMemo(() => {
      if (!enableMentions || !channel?.space || mentionQuery) return null;
      return detectChannelQuery(value, selection);
    }, [channel?.space, enableMentions, mentionQuery, selection, value]);

    const tagQuery = useMemo(() => {
      if (!enableTagSuggestions || mentionQuery || channelQuery) return null;
      return detectTagQuery(value, selection);
    }, [channelQuery, enableTagSuggestions, mentionQuery, selection, value]);

    const colonQuery = useMemo(() => {
      if (!enableEmojiAutocomplete || mentionQuery || channelQuery || tagQuery)
        return null;
      return detectColonQuery(value, selection);
    }, [
      channelQuery,
      enableEmojiAutocomplete,
      mentionQuery,
      selection,
      tagQuery,
      value,
    ]);

    const parser = useCallback(
      (text: string) => {
        "worklet";
        return liveMarkdownParser(text, entities, customEmojiLabels);
      },
      [entities, customEmojiLabels],
    );

    const applyReplacement = useCallback(
      (
        start: number,
        end: number,
        insert: string,
        trailingSpace = true,
        entity?: { type: MentionEntity["type"]; id: string },
        caretFromEnd = 0,
      ) => {
        const replacement = trailingSpace ? `${insert} ` : insert;
        const rep = replaceRange(value, start, end, replacement);
        const caret = start + replacement.length - caretFromEnd;

        let nextEntities = shiftEntitiesForEdit(entities, value, rep.text);
        if (entity) {
          nextEntities = [
            ...nextEntities,
            { start, end: start + insert.length, ...entity },
          ];
        }

        onChange(rep.text);
        onChangeEntities(nextEntities);
        onChangeSelection({ start: caret, end: caret });

        requestAnimationFrame(() => {
          inputRef.current?.setSelection(caret, caret);
        });
      },
      [entities, onChange, onChangeEntities, onChangeSelection, value],
    );

    const handleMentionSelect = useCallback(
      (type: MentionType, id: string, label: string) => {
        if (!mentionQuery) return;

        if (type === "user" || type === "role") {
          applyReplacement(
            mentionQuery.start,
            mentionQuery.end,
            `@${label}`,
            true,
            { type, id },
          );
          return;
        }

        applyReplacement(
          mentionQuery.start,
          mentionQuery.end,
          formatMentionMarkdown(type, id),
        );
      },
      [applyReplacement, mentionQuery],
    );

    const handleChannelSelect = useCallback(
      (selectedChannel: Channel) => {
        if (!channelQuery) return;
        applyReplacement(
          channelQuery.start,
          channelQuery.end,
          `#${markdownToPlainText(selectedChannel.name) || selectedChannel.id}`,
          true,
          { type: "channel", id: selectedChannel.id },
        );
      },
      [applyReplacement, channelQuery],
    );

    const handleTagNameSelect = useCallback(
      (tagName: MarkdownTagName) => {
        if (!tagQuery) return;
        applyReplacement(tagQuery.start, tagQuery.end, `[${tagName}=`, false);
      },
      [applyReplacement, tagQuery],
    );

    const handleTagValueSelect = useCallback(
      (tagName: MarkdownTagName, tagValue: string) => {
        if (!tagQuery) return;
        const closeTag = `[/${tagName}]`;
        applyReplacement(
          tagQuery.start,
          tagQuery.end,
          `[${tagName}=${tagValue}]${closeTag}`,
          false,
          undefined,
          closeTag.length,
        );
      },
      [applyReplacement, tagQuery],
    );

    const showFormattingToolbar =
      formattingToolbarOpen &&
      !mentionQuery &&
      !channelQuery &&
      !tagQuery &&
      !colonQuery;

    const applyFormatting = (result: FormattingResult) => {
      onChange(result.text);
      onChangeEntities(result.entities);
      onChangeSelection(result.selection);
      requestAnimationFrame(() => {
        inputRef.current?.setSelection(
          result.selection.start,
          result.selection.end,
        );
      });
    };

    const handleToggleWrapper = (wrapper: FormatWrapper) => {
      applyFormatting(toggleWrapper(value, entities, selection, wrapper));
    };

    const handleToggleQuote = () => {
      applyFormatting(toggleQuote(value, entities, selection));
    };

    const handleApplyTag = (
      tagName: "color" | "effect" | "anim",
      tagValue: string,
    ) => {
      applyFormatting(
        wrapWithTag(value, entities, selection, tagName, tagValue.trim()),
      );
    };

    const handleStandardEmojiSelect = useCallback(
      (emoji: Emoji) => {
        if (!colonQuery) return;
        applyReplacement(colonQuery.start, colonQuery.end, emoji.emoji, true);
      },
      [applyReplacement, colonQuery],
    );

    const handleCustomEmojiSelect = useCallback(
      (_expression: Expression, name: string) => {
        if (!colonQuery) return;
        applyReplacement(colonQuery.start, colonQuery.end, `:${name}:`, true);
      },
      [applyReplacement, colonQuery],
    );

    return (
      <Paper
        {...props}
        style={{
          flexDirection: "column",
          position: "relative",
          ...(props.style as object),
        }}
      >
        {mentionQuery && channel && (
          <MentionAutocomplete
            channel={channel}
            search={mentionQuery.search}
            onSelect={handleMentionSelect}
          />
        )}

        {showFormattingToolbar && (
          <FormattingToolbar
            activeWrappers={getActiveWrappers(value, selection)}
            quoteActive={isQuoteActive(value, selection)}
            onToggleWrapper={handleToggleWrapper}
            onToggleQuote={handleToggleQuote}
            onApplyTag={handleApplyTag}
            activeColorValue={getActiveTagValue(value, selection, "color")}
            activeEffectValue={getActiveTagValue(value, selection, "effect")}
            activeAnimationValue={getActiveTagValue(value, selection, "anim")}
          />
        )}

        {channelQuery && channel && (
          <ChannelAutocomplete
            channel={channel}
            search={channelQuery.search}
            onSelect={handleChannelSelect}
          />
        )}

        {tagQuery && (
          <TagAutocomplete
            query={tagQuery}
            onSelectName={handleTagNameSelect}
            onSelectValue={handleTagValueSelect}
          />
        )}

        {colonQuery && (
          <EmojiAutocomplete
            channel={channel ?? undefined}
            search={colonQuery.search}
            onSelectStandard={handleStandardEmojiSelect}
            onSelectCustom={handleCustomEmojiSelect}
          />
        )}

        <View style={{ flexGrow: 1, alignSelf: "stretch" }}>
          <MarkdownTextInput
            ref={inputRef}
            accessibilityLabel={showPlaceholder ? placeholder : undefined}
            nativeID={nativeID}
            autoFocus={autoFocus}
            multiline={!singleLine}
            blurOnSubmit={singleLine}
            returnKeyType={singleLine ? "done" : undefined}
            onSubmitEditing={singleLine ? onSubmit : undefined}
            allowFontScaling
            maxFontSizeMultiplier={MAX_FONT_SCALE_MULTIPLIER}
            value={value}
            parser={parser}
            markdownStyle={markdownStyle}
            onChangeText={(rawNext) => {
              const prevValue = value;
              const next = singleLine ? rawNext.replace(/\n/g, " ") : rawNext;

              let nextText = next;
              let nextSel = selectionRef.current;
              let nextEntities = shiftEntitiesForEdit(
                entities,
                prevValue,
                next,
              );

              const delta = nextText.length - value.length;

              if (nextSel.start === nextSel.end && delta > 0) {
                const caret = nextSel.start;
                nextSel = {
                  start: caret + delta,
                  end: caret + delta,
                };

                const escaped =
                  delta === 1
                    ? escapeEntityAtCaret(nextText, nextEntities, nextSel.start)
                    : null;
                if (escaped) {
                  nextText = escaped.text;
                  nextEntities = escaped.entities;
                  onChangeSelection(nextSel);
                  const escapedCaret = nextSel.start;
                  requestAnimationFrame(() => {
                    inputRef.current?.setSelection(escapedCaret, escapedCaret);
                  });
                }

                const out = applyEmojiTransforms(nextText, nextSel, {
                  enableEmoticons,
                });

                if (out.didTransform) {
                  nextEntities = shiftEntitiesForEdit(
                    nextEntities,
                    nextText,
                    out.text,
                  );
                  nextText = out.text;
                  nextSel = out.selection;
                  onChangeSelection(nextSel);
                }

                const converted = convertTypedPills(
                  nextText,
                  nextEntities,
                  nextSel.start,
                  delta === 1,
                  {
                    timestamp: (raw) =>
                      formatTimestampLabel(raw, i18n.language),
                    channel: (channelId) =>
                      resolveRawPillLabel(app, `<#${channelId}>`),
                    appLink: (url) => {
                      const link = parseAppUrl(url);
                      return link ? resolveAppLinkLabel(app, link) : null;
                    },
                  },
                );
                if (converted) {
                  nextText = converted.text;
                  nextEntities = converted.entities;
                  nextSel = { start: converted.caret, end: converted.caret };
                  onChangeSelection(nextSel);
                  const caret = converted.caret;
                  requestAnimationFrame(() => {
                    inputRef.current?.setSelection(caret, caret);
                  });
                }
              }

              onChange(nextText);
              onChangeEntities(nextEntities);
            }}
            selection={selection}
            onSelectionChange={(e) => {
              const { start, end } = e.nativeEvent.selection;
              onChangeSelection({ start, end });
            }}
            style={{
              flexGrow: 1,
              alignSelf: "stretch",
              width: "100%",
              color: theme.typography.colors.primary,
              ...metrics,
            }}
            autoCorrect
            editable={editable}
          />

          {showPlaceholder && (
            <Text
              pointerEvents="none"
              numberOfLines={1}
              ellipsizeMode="tail"
              allowFontScaling
              maxFontSizeMultiplier={MAX_FONT_SCALE_MULTIPLIER}
              style={{
                ...metrics,
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                color: theme.typography.colors.muted,
              }}
            >
              {placeholder}
            </Text>
          )}
        </View>

        {startAdornment && (
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: 12,
              top: 0,
              bottom: 0,
              justifyContent: "center",
            }}
          >
            {startAdornment}
          </View>
        )}

        {endAdornment && (
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              right: 10,
              top: endAdornmentTop ?? 0,
              bottom: 0,
              justifyContent:
                endAdornmentTop === undefined ? "center" : "flex-start",
            }}
          >
            {endAdornment}
          </View>
        )}
      </Paper>
    );
  },
);
