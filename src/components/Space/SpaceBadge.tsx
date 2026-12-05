import { getSpaceBadge, type SpaceBadgeFlag } from "@mutualzz/bitfield";
import { useTheme } from "@mutualzz/ui-native";
import {
  CheckCircleIcon,
  HandshakeIcon,
  type Icon,
  SealCheckIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

interface Props {
  flags: bigint | string;
  size?: number;
}

const badgeIcons: Record<SpaceBadgeFlag, Icon> = {
  Official: SealCheckIcon,
  Partnered: HandshakeIcon,
  Verified: CheckCircleIcon,
};

export const SpaceBadge = ({ flags, size = 16 }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const badge = getSpaceBadge(flags);

  if (!badge) return null;

  const BadgeIcon = badgeIcons[badge];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t(`badges.${badge}`)}
    >
      <BadgeIcon
        size={size}
        weight="fill"
        color={theme.typography.colors.primary}
      />
    </View>
  );
};
