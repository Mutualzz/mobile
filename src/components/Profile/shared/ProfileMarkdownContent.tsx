import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { ProfileScrim } from "@components/Profile/shared/ProfileScrim";
import type { ColorLike, TypographyColor } from "@mutualzz/ui-core";
import { Box, scaledMaxHeight } from "@mutualzz/ui-native";
import { PixelRatio, type StyleProp, type TextStyle } from "react-native";

interface Props {
  value: string;
  lineClamp?: number;
  textColor?: TypographyColor | ColorLike;
  scrim?: boolean;
  textStyle?: StyleProp<TextStyle>;
}

const LINE_HEIGHT_PX = 22;

export const ProfileMarkdownContent = ({
  value,
  lineClamp,
  textColor = "primary",
  scrim = false,
  textStyle,
}: Props) => {
  const content = (
    <Box
      style={
        lineClamp
          ? {
              maxHeight: scaledMaxHeight(
                lineClamp,
                LINE_HEIGHT_PX,
                PixelRatio.getFontScale(),
              ),
              overflow: "hidden",
            }
          : { flex: 1, minHeight: 0 }
      }
    >
      <MarkdownRenderer
        role="profile"
        value={value}
        textColor={textColor}
        enlargeEmojiOnly={false}
        variant="plain"
        color="neutral"
        textStyle={textStyle}
      />
    </Box>
  );

  if (!scrim) return content;

  return <ProfileScrim>{content}</ProfileScrim>;
};
