import { useSpaceProfileView } from "@components/Profile/shared/useSpaceProfileView";
import { useAppStore } from "@hooks/useStores";
import type { APITheme, Snowflake } from "@mutualzz/types";
import type { AccountStore } from "@stores/Account.store";
import type { User } from "@stores/objects/User";
import { Theme } from "@stores/objects/Theme";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

export const useUserProfileView = (
  user: User | AccountStore,
  spaceId: Snowflake | null | undefined,
) => {
  const app = useAppStore();
  const isSelf =
    app.account?.id != null && String(app.account.id) === String(user.id);

  const { data: fetchedProfile, isFetched: profileFetchDone } = useQuery({
    queryKey: ["profile-view", user.id, app.account?.id],
    enabled: !!user.id && (!isSelf || !!app.account),
    queryFn: () => app.profiles.resolve(user.id, true),
  });

  const profileRestricted =
    !isSelf && profileFetchDone && fetchedProfile === undefined;
  const mainProfile = profileRestricted
    ? undefined
    : (fetchedProfile ?? app.profiles.get(user.id));
  void mainProfile?.updatedAt;

  const spaceView = useSpaceProfileView(user.id, spaceId);
  const viewMember = spaceView.showingSpace ? spaceView.member : undefined;
  const displayProfile = profileRestricted
    ? undefined
    : (spaceView.mergedProfile ?? mainProfile);

  const profileTheme = profileRestricted ? null : displayProfile?.theme;
  const scopedTheme = useMemo(
    () =>
      profileTheme
        ? Theme.toEmotion({
            id: `profile-${profileTheme.sourceId}`,
            name: profileTheme.name,
            adaptive: false,
            type: profileTheme.type,
            style: profileTheme.style,
            colors: profileTheme.colors,
            typography: { colors: profileTheme.typographyColors },
          } as APITheme)
        : null,
    [profileTheme],
  );

  useEffect(() => {
    if (profileRestricted) return;
    app.gateway.subscribeUser(user.id);
    return () => app.gateway.unsubscribeUser(user.id);
  }, [app.gateway, user.id, profileRestricted]);

  return {
    isSelf,
    profileFetchDone,
    profileRestricted,
    profileLoading: !profileFetchDone && !displayProfile,
    mainProfile,
    displayProfile,
    spaceView,
    viewMember,
    scopedTheme,
  };
};

export type UserProfileViewState = ReturnType<typeof useUserProfileView>;
