import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import type {
  ColorLike,
  TypographyColor,
  TypographyLevel,
} from "@mutualzz/ui-core";
import type { Snowflake } from "@mutualzz/types";
import type { StyleProp, TextStyle } from "react-native";

const NAME_PLACEHOLDER = "\u{E000}";

const escapeMarkdownText = (text: string) =>
  text.replace(/[!-/:-@[-`{-~]/g, "\\$&");

interface Props {
  format: (name: string) => string;
  name: string | null | undefined;
  spaceId?: Snowflake | null;
  level?: TypographyLevel;
  textColor?: TypographyColor | ColorLike | "inherit";
  textStyle?: StyleProp<TextStyle>;
  multiline?: boolean;
}

export const ChannelNameInText = ({
  format,
  name,
  spaceId,
  level,
  textColor = "primary",
  textStyle,
  multiline = true,
}: Props) => {
  const value = format(NAME_PLACEHOLDER)
    .split(NAME_PLACEHOLDER)
    .map(escapeMarkdownText)
    .join(name ?? "");

  return (
    <MarkdownRenderer
      role="label"
      multiline={multiline}
      value={value}
      spaceId={spaceId}
      level={level}
      textColor={textColor}
      textStyle={textStyle}
    />
  );
};
