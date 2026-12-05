import {
  NameFillCanvas,
  type NameFill,
} from "@components/User/UserDisplayName";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { TypographyColor, TypographyLevel } from "@mutualzz/ui-core";
import type { ColorLike } from "@mutualzz/ui-core";
import { Typography } from "@mutualzz/ui-native";
import MaskedView from "@react-native-masked-view/masked-view";
import type { ReactNode } from "react";
import { StyleSheet, type StyleProp, type TextStyle } from "react-native";

interface Props {
  fill: NameFill;
  level: TypographyLevel;
  textColor: TypographyColor | ColorLike | "inherit";
  weight?: "bold" | 700;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

export const TextEffect = ({
  fill,
  level,
  textColor,
  weight,
  style,
  children,
}: Props) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const typographyProps = { level, textColor, weight };

  return (
    <MaskedView
      style={styles.masked}
      maskElement={
        <Typography
          {...typographyProps}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[style, styles.maskText]}
        >
          {children}
        </Typography>
      }
    >
      <Typography {...typographyProps} style={[style, styles.hiddenText]}>
        {children}
      </Typography>
      <NameFillCanvas fill={fill} reducedMotion={prefersReducedMotion} />
    </MaskedView>
  );
};

const styles = StyleSheet.create({
  masked: {
    flexShrink: 1,
    minWidth: 0,
  },
  maskText: {
    color: "black",
  },
  hiddenText: {
    opacity: 0,
  },
});
