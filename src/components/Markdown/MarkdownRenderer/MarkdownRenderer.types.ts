import type {
  Color,
  ColorLike,
  TypographyColor,
  TypographyLevel,
  Variant,
} from "@mutualzz/ui-core";
import type { Snowflake } from "@mutualzz/types";
import type { StyleProp, TextStyle } from "react-native";

export type RendererRole = "chat" | "channel" | "profile" | "preview" | "label";

export const isInlineRole = (role: RendererRole) =>
  role !== "chat" && role !== "profile";

export interface MarkdownRendererProps {
  value: string;
  spaceId?: Snowflake | null;
  channelId?: Snowflake | null;

  color?: Color | ColorLike;
  textColor?: TypographyColor | ColorLike | "inherit";
  variant?: Variant;

  enlargeEmojiOnly?: boolean;
  textStyle?: StyleProp<TextStyle>;
  level?: TypographyLevel;
  role?: RendererRole;
  multiline?: boolean;
}
