import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import {
  NameFillCanvas,
  resolveNameAppearance,
} from "@components/User/UserDisplayName";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import MaskedView from "@react-native-masked-view/masked-view";
import type { APIDisplayNameStyle, Snowflake } from "@mutualzz/types";
import type {
  ColorLike,
  TypographyColor,
  TypographyLevel,
} from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { stripRoleNameStyleTags } from "@mutualzz/validators";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";

interface Props {
  name: string | null | undefined;
  spaceId?: Snowflake | null;
  prefix?: string;
  level?: TypographyLevel;
  textColor?: TypographyColor | ColorLike | "inherit";
  textStyle?: StyleProp<TextStyle>;
  uppercase?: boolean;
  nameStyle?: APIDisplayNameStyle | null;
}

export const RoleName = ({
  name,
  spaceId,
  prefix,
  level,
  textColor = "primary",
  textStyle,
  uppercase,
  nameStyle,
}: Props) => {
  const { theme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  if (!name) return null;

  const value = `${prefix ?? ""}${stripRoleNameStyleTags(name)}`;
  const baseTextStyle: StyleProp<TextStyle> = uppercase
    ? [{ textTransform: "uppercase" }, textStyle]
    : textStyle;

  if (!nameStyle)
    return (
      <MarkdownRenderer
        role="label"
        value={value}
        spaceId={spaceId}
        level={level}
        textColor={textColor}
        textStyle={baseTextStyle}
      />
    );

  const { fill, solidColor, shadowStyle } = resolveNameAppearance(
    nameStyle,
    String(theme.colors.primary),
    String(theme.typography.colors.primary),
  );

  const styledTextStyle: StyleProp<TextStyle> = [baseTextStyle, shadowStyle];

  if (!fill)
    return (
      <MarkdownRenderer
        role="label"
        value={value}
        spaceId={spaceId}
        level={level}
        textColor={(solidColor ?? textColor) as ColorLike}
        textStyle={styledTextStyle}
      />
    );

  return (
    <MaskedView
      style={styles.masked}
      maskElement={
        <MarkdownRenderer
          role="label"
          value={value}
          spaceId={spaceId}
          level={level}
          textColor={"#000000" as ColorLike}
          textStyle={styledTextStyle}
        />
      }
    >
      <View style={styles.hidden}>
        <MarkdownRenderer
          role="label"
          value={value}
          spaceId={spaceId}
          level={level}
          textColor={textColor}
          textStyle={styledTextStyle}
        />
      </View>
      <NameFillCanvas fill={fill} reducedMotion={reducedMotion} />
    </MaskedView>
  );
};

const styles = StyleSheet.create({
  masked: {
    flexShrink: 1,
    minWidth: 0,
  },
  hidden: {
    opacity: 0,
  },
});
