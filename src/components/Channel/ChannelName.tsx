import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import type {
  ColorLike,
  TypographyColor,
  TypographyLevel,
} from "@mutualzz/ui-core";
import type { Snowflake } from "@mutualzz/types";
import type { StyleProp, TextStyle } from "react-native";

interface Props {
  name: string | null | undefined;
  spaceId?: Snowflake | null;
  hash?: boolean;
  level?: TypographyLevel;
  textColor?: TypographyColor | ColorLike | "inherit";
  textStyle?: StyleProp<TextStyle>;
  uppercase?: boolean;
}

export const ChannelName = ({
  name,
  spaceId,
  hash,
  level,
  textColor = "primary",
  textStyle,
  uppercase,
}: Props) => {
  if (!name) return null;

  return (
    <MarkdownRenderer
      role="label"
      value={hash ? `\\#${name}` : name}
      spaceId={spaceId}
      level={level}
      textColor={textColor}
      textStyle={
        uppercase ? [{ textTransform: "uppercase" }, textStyle] : textStyle
      }
    />
  );
};
