import {
  type AvatarCosmeticOverrides,
  CosmeticDecoration,
} from "@components/Cosmetics/CosmeticDecoration";
import {
  CosmeticPressProvider,
  useCosmeticPressHandlers,
} from "@components/Cosmetics/CosmeticMotion";
import { Paper } from "@components/Paper";
import { StatusBadge } from "@components/StatusBadge";
import { UserIcon } from "phosphor-react-native";
import { type APIUser, type Sizes } from "@mutualzz/types";
import {
  createColor,
  resolveSize,
  type ColorLike,
  type Hex,
  type Size,
} from "@mutualzz/ui-core";
import {
  Avatar as MAvatar,
  Box,
  useTheme,
  type AvatarProps,
} from "@mutualzz/ui-native";
import { useAppStore } from "@hooks/useStores";
import type { AccountStore } from "@stores/Account.store";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { observer } from "mobx-react-lite";
import { useMemo } from "react";

type UserLike = AccountStore | User | APIUser;

function isStoreUser(user: UserLike): user is AccountStore | User {
  return (
    "constructAvatarUrl" in user &&
    typeof user.constructAvatarUrl === "function"
  );
}

interface UserAvatarProps extends AvatarProps {
  user?: UserLike | null;
  member?: SpaceMember | null;
  badge?: boolean;
  showInvisible?: boolean;
  speaking?: boolean;
  typing?: boolean;
  cosmeticOverrides?: AvatarCosmeticOverrides;
}

const baseSizeMap: Record<Size, number> = {
  sm: 28,
  md: 36,
  lg: 48,
};

const DEFAULT_AVATAR_ELEVATION = 5;

export const UserAvatar = observer(
  ({
    user,
    member,
    badge = false,
    showInvisible,
    speaking = false,
    typing = false,
    cosmeticOverrides,
    size: sizeProp,
    style,
    ...props
  }: UserAvatarProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { pressed, handlers: pressHandlers } = useCosmeticPressHandlers();

    const resolvedUser = user
      ? isStoreUser(user)
        ? user
        : app.users.add(user)
      : null;

    const version = useMemo(() => {
      if (!resolvedUser) return theme.type === "light" ? "dark" : "light";

      return resolvedUser.defaultAvatar.color
        ? createColor(resolvedUser.defaultAvatar.color as ColorLike).isLight()
          ? "dark"
          : "light"
        : theme.type === "light"
          ? "dark"
          : "light";
    }, [theme.type, resolvedUser]);

    const size = resolveSize(theme, sizeProp || "md", baseSizeMap) as Sizes;
    const status = resolvedUser
      ? app.presence.get(resolvedUser.id)?.status
      : null;

    const memberAvatarUrl = member?.avatar
      ? member.constructAvatarUrl(true, size)
      : null;
    const hasAvatar = !!memberAvatarUrl || Boolean(resolvedUser?.avatar);

    const avatarBody = !resolvedUser ? (
      <MAvatar
        elevation={DEFAULT_AVATAR_ELEVATION}
        shape="circle"
        variant="elevation"
        {...props}
        style={style}
        size={size}
      >
        <UserIcon />
      </MAvatar>
    ) : (
      <Paper
        variant={
          hasAvatar
            ? "plain"
            : resolvedUser.defaultAvatar.color
              ? "solid"
              : "elevation"
        }
        elevation={hasAvatar ? 0 : DEFAULT_AVATAR_ELEVATION}
        style={{
          width: size,
          height: size,
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          borderRadius: 9999,
          overflow: "visible",
        }}
        color={
          hasAvatar
            ? undefined
            : (resolvedUser.defaultAvatar.color as Hex) || "neutral"
        }
      >
        <MAvatar
          src={
            memberAvatarUrl ??
            resolvedUser.constructAvatarUrl(hasAvatar, version, size)
          }
          {...props}
          style={style}
          size={size}
        />
      </Paper>
    );

    const resolveDecorationSpec = () => {
      if (cosmeticOverrides && "decoration" in cosmeticOverrides)
        return cosmeticOverrides.decoration ?? null;
      if (!resolvedUser) return null;

      const cosmeticId = resolveEquippedCosmeticId(
        "decoration",
        app.users.get(resolvedUser.id)?.equippedCosmetics,
        member?.equippedCosmetics,
      );
      return cosmeticId ? (app.cosmetics.get(cosmeticId)?.spec ?? null) : null;
    };
    const decorationSpec = resolveDecorationSpec();
    const decoratedBody = decorationSpec ? (
      <CosmeticDecoration spec={decorationSpec} size={size}>
        {avatarBody}
      </CosmeticDecoration>
    ) : (
      avatarBody
    );

    const showBadge = badge && (!!status || typing);

    if (!showBadge && !speaking && !decorationSpec) return avatarBody;

    return (
      <Box
        style={{ position: "relative", width: size, height: size }}
        {...(decorationSpec ? pressHandlers : {})}
      >
        <CosmeticPressProvider pressed={pressed}>
          {decoratedBody}
        </CosmeticPressProvider>
        {speaking && (
          <Box
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -2,
              left: -2,
              width: size + 4,
              height: size + 4,
              borderRadius: 9999,
              borderWidth: 2,
              borderColor: theme.colors.success,
            }}
          />
        )}
        {showBadge && (
          <StatusBadge
            status={status ?? "online"}
            size={size}
            showInvisible={showInvisible}
            typing={typing}
          />
        )}
      </Box>
    );
  },
);
