import type {
  Color,
  ColorLike,
  TypographyColor,
  TypographyLevel,
  Variant,
} from "@mutualzz/ui-core";
import type { Snowflake } from "@mutualzz/types";
import type { StyleProp, TextStyle } from "react-native";

export interface MarkdownRendererProps {
  value: string;
  spaceId?: Snowflake | null;

  color?: Color | ColorLike;
  textColor?: TypographyColor | ColorLike | "inherit";
  variant?: Variant;

  enlargeEmojiOnly?: boolean;
  textStyle?: StyleProp<TextStyle>;
  level?: TypographyLevel;
}
