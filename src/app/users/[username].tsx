import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import {
  ProfileMusicHeaderButton,
  ProfileMusicHeaderPanel,
} from "@components/Profile/ProfileMusicHeaderButton";
import { ProfileNotFoundState } from "@components/Profile/ProfileNotFoundState";
import { UserProfileBody } from "@components/Profile/UserProfileBody";
import { useUserProfileView } from "@components/Profile/useUserProfileView";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { ProfilePageSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import type { User } from "@stores/objects/User";
import { useQuery } from "@tanstack/react-query";
import { isBotUser } from "@utils/botUser";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { ArrowLeftIcon } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

const screenStyle = {
  flexDirection: "column",
  borderBottomWidth: 0,
  borderLeftWidth: 0,
  borderRightWidth: 0,
  borderTopWidth: 0,
} as const;

const headerStyle = {
  borderTopWidth: 0,
  borderLeftWidth: 0,
  borderRightWidth: 0,
} as const;

const ProfileHeader = ({
  title,
  onBack,
  actions,
}: {
  title: string;
  onBack: () => void;
  actions?: ReactNode;
}) => (
  <ScreenHeader style={headerStyle}>
    <IconButton padding={8} onPress={onBack}>
      <ArrowLeftIcon size={20} />
    </IconButton>
    <Typography
      level="body-md"
      weight="bold"
      numberOfLines={1}
      style={{ flex: 1 }}
    >
      {title}
    </Typography>
    {actions}
  </ScreenHeader>
);

const ProfilePageContent = observer(
  ({ user, spaceId }: { user: User; spaceId: string | null }) => {
    const { t } = useTranslation("settings");
    const { t: tChat } = useTranslation("chat");
    const router = useRouter();
    const [musicOpen, setMusicOpen] = useState(false);
    const view = useUserProfileView(user, spaceId);
    const { isSelf, profileFetchDone, displayProfile, mainProfile } = view;
    const member = spaceId ? view.spaceView.member : undefined;
    const profileMusic = displayProfile?.profileMusic ?? null;

    const title = isSelf
      ? t("profile.viewer.yourProfile")
      : t("profile.viewer.userProfile", { name: user.displayName });

    const header = (
      <ProfileHeader
        title={title}
        onBack={() => router.back()}
        actions={
          <>
            {profileMusic ? (
              <ProfileMusicHeaderButton
                open={musicOpen}
                onToggle={() => setMusicOpen((current) => !current)}
              />
            ) : null}
            {isSelf ? (
              <Button
                color="primary"
                size="sm"
                onPress={() => router.push("/settings/profile-editor")}
              >
                {t("profile.customizeProfile")}
              </Button>
            ) : null}
          </>
        }
      />
    );

    if (!profileFetchDone && !displayProfile) {
      return (
        <Screen style={screenStyle}>
          {header}
          <ProfilePageSkeleton label={tChat("loading")} />
        </Screen>
      );
    }

    if (!mainProfile && !isSelf && !isBotUser(user)) {
      return (
        <Screen style={screenStyle}>
          <ProfileHeader
            title={t("profile.viewer.title")}
            onBack={() => router.back()}
          />
          <ProfileNotFoundState onBack={() => router.back()} />
        </Screen>
      );
    }

    return (
      <Screen style={screenStyle}>
        {header}
        {profileMusic && displayProfile ? (
          <ProfileMusicHeaderPanel
            open={musicOpen}
            music={profileMusic}
            profile={displayProfile}
            autoPlay
          />
        ) : null}
        <UserProfileBody
          user={user}
          member={member}
          view={view}
          onCustomizeWidgets={() => router.push("/settings/profile-editor")}
          cosmetics="page"
        />
      </Screen>
    );
  },
);

const PublicProfileScreen = () => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const router = useRouter();
  const { username, spaceId } = useLocalSearchParams<{
    username: string;
    spaceId?: string;
  }>();

  const {
    data: user,
    isLoading,
    isFetched,
  } = useQuery({
    queryKey: ["public-profile", username, app.account?.id],
    enabled: !!username,
    queryFn: () => app.users.resolveByIdentifier(username, true),
    retry: false,
  });

  if (!username) return <Redirect href="/" />;

  if (isLoading) {
    return (
      <Screen style={screenStyle}>
        <ProfilePageSkeleton label={tChat("loading")} />
      </Screen>
    );
  }

  if (!user) {
    if (!isFetched) return null;
    return (
      <Screen style={screenStyle}>
        <ProfileHeader
          title={t("profile.viewer.title")}
          onBack={() => router.back()}
        />
        <ProfileNotFoundState onBack={() => router.back()} />
      </Screen>
    );
  }

  return <ProfilePageContent user={user} spaceId={spaceId ?? null} />;
};

export default observer(PublicProfileScreen);
