import { IconButton } from "@components/IconButton";
import { useChatFontScale } from "@components/Message/ChatFontScaleProvider";
import { ChatPanelsGestureBlocker } from "@contexts/ChatPanels.context";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import * as Clipboard from "expo-clipboard";
import { CheckIcon, CopyIcon } from "phosphor-react-native";
import {
  resolveCodeLanguage,
  tokenizeCode,
  tokenizeCodeSync,
} from "@utils/loadHighlighter";
import { Fragment, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, ScrollView, Text } from "react-native";
import type { ThemedToken } from "shiki/core";

export const monospaceFontFamily = Platform.select({
  ios: "ui-monospace",
  default: "monospace",
});

const COPIED_RESET_MS = 1500;

interface Props {
  code: string;
  language: string | null;
}

export const CodeBlock = ({ code, language }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const chatFontScale = useChatFontScale();
  const themeType = theme.type === "light" ? "light" : "dark";
  const resolvedLanguage = resolveCodeLanguage(language);
  const [tokens, setTokens] = useState<ThemedToken[][] | null>(() =>
    resolvedLanguage
      ? tokenizeCodeSync(code, resolvedLanguage, themeType)
      : null,
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!resolvedLanguage) {
      setTokens(null);
      return;
    }

    let isCancelled = false;
    void tokenizeCode(code, resolvedLanguage, themeType).then((nextTokens) => {
      if (!isCancelled) setTokens(nextTokens);
    });
    return () => {
      isCancelled = true;
    };
  }, [code, resolvedLanguage, themeType]);

  useEffect(() => {
    if (!copied) return;
    const timeoutId = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => clearTimeout(timeoutId);
  }, [copied]);

  const copyCode = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
  };

  const copyLabel = copied ? t("codeBlock.copied") : t("codeBlock.copy");

  return (
    <Box
      style={{
        alignSelf: "stretch",
        marginVertical: 4,
        borderRadius: 6,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: formatColor(theme.colors.neutral, {
          alpha: 35,
          format: "hexa",
        }),
        backgroundColor: formatColor(theme.colors.surface, {
          darken: theme.type === "dark" ? 8 : 0,
          format: "hexa",
        }),
      }}
    >
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingLeft: 10,
          paddingRight: 4,
          paddingVertical: 2,
          borderBottomWidth: 1,
          borderBottomColor: formatColor(theme.colors.neutral, {
            alpha: 20,
            format: "hexa",
          }),
        }}
      >
        <Typography
          level="body-xs"
          textColor="muted"
          style={{ fontFamily: monospaceFontFamily }}
        >
          {language?.toLowerCase() ?? ""}
        </Typography>
        <IconButton
          size="sm"
          accessibilityLabel={copyLabel}
          onPress={() => void copyCode()}
        >
          {copied ? <CheckIcon weight="bold" /> : <CopyIcon />}
        </IconButton>
      </Box>
      <ChatPanelsGestureBlocker>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Text
            selectable
            style={{
              paddingHorizontal: 10,
              paddingVertical: 8,
              fontFamily: monospaceFontFamily,
              fontSize: 13 * chatFontScale,
              lineHeight: 19 * chatFontScale,
              color: theme.typography.colors.primary,
            }}
          >
            {tokens
              ? tokens.map((line, lineIndex) => (
                  <Fragment key={lineIndex}>
                    {line.map((token, tokenIndex) => (
                      <Text key={tokenIndex} style={{ color: token.color }}>
                        {token.content}
                      </Text>
                    ))}
                    {lineIndex < tokens.length - 1 ? "\n" : null}
                  </Fragment>
                ))
              : code}
          </Text>
        </ScrollView>
      </ChatPanelsGestureBlocker>
    </Box>
  );
};
