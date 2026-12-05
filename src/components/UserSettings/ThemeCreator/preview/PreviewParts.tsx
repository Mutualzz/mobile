import { StatusBadge } from "@components/StatusBadge";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor } from "@mutualzz/client";
import { CDNRoutes, ImageFormat } from "@mutualzz/types";
import { type ColorLike } from "@mutualzz/ui-core";
import {
  Typography,
  useTheme,
  type TypographyProps,
} from "@mutualzz/ui-native";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { Image, StyleSheet, View } from "react-native";
import type { PreviewPerson } from "./usePreviewData";

interface PreviewAvatarProps {
  person: PreviewPerson;
  size: number;
  badge?: boolean;
  speaking?: boolean;
}

const MockAvatar = ({ person, size, badge, speaking }: PreviewAvatarProps) => {
  const { theme } = useTheme();
  const version = theme.type === "light" ? "dark" : "light";
  const avatarUrl = REST.makeCDNUrl(
    CDNRoutes.defaultUserAvatar(
      person.mockAvatarType,
      version,
      128,
      ImageFormat.PNG,
    ),
  );
  const showBadge =
    badge && person.status !== "offline" && person.status !== "invisible";

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: speaking ? 2 : 0,
        borderColor: theme.colors.success,
      }}
    >
      <Image
        source={{ uri: avatarUrl }}
        style={[styles.avatarImage, { borderRadius: size / 2 }]}
      />
      {showBadge ? <StatusBadge status={person.status} size={size} /> : null}
    </View>
  );
};

export const PreviewAvatar = (props: PreviewAvatarProps) =>
  props.person.user ? (
    <UserAvatar
      user={props.person.user}
      size={props.size}
      badge={props.badge}
      speaking={props.speaking}
    />
  ) : (
    <MockAvatar {...props} />
  );

interface PreviewNameProps extends Omit<TypographyProps, "children"> {
  person: PreviewPerson;
  color?: ColorLike;
}

export const PreviewName = ({
  person,
  color,
  style,
  ...props
}: PreviewNameProps) => (
  <Typography
    truncate="single"
    {...props}
    style={[color ? { color: String(color) } : null, style]}
  >
    {person.name}
  </Typography>
);

export const usePreviewAuthorColor = (person: PreviewPerson) => {
  const app = useAppStore();
  const { theme } = useTheme();

  return getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor: String(theme.typography.colors.primary),
    roleColor: person.roleColor,
    accentColor: person.accentColor,
  });
};

export const PreviewAuthorName = observer(
  ({ person }: { person: PreviewPerson }) => {
    const color = usePreviewAuthorColor(person);
    return <PreviewName person={person} color={color as ColorLike} />;
  },
);

const styles = StyleSheet.create({
  avatarImage: {
    width: "100%",
    height: "100%",
  },
});
