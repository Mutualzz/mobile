import { Screen } from "@components/Screen/Screen";
import { SpaceGuidePage } from "@components/SpaceGuide/SpaceGuidePage";
import { isSpaceGuideActive } from "@components/SpaceGuide/spaceGuide.utils";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { SpaceSettingsHeader } from "@components/SpaceSettings/SpaceSettingsHeader";
import { useAppStore } from "@hooks/useStores";
import { useSwipeBackChrome } from "@hooks/useSwipeBackChrome";
import { Box, CircularProgress } from "@mutualzz/ui-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SpaceGuideRoute = () => {
  useSwipeBackChrome();
  const app = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation("space");
  const { spaceId } = useLocalSearchParams<{ spaceId: string }>();
  const space = spaceId ? app.spaces.get(spaceId) : undefined;
  const onboardingQuery = useSpaceOnboarding(spaceId ?? "", !!spaceId);
  const guideQuery = useSpaceGuide(
    spaceId ?? "",
    !!spaceId && !!onboardingQuery.data?.enabled,
  );
  const loading =
    onboardingQuery.isLoading ||
    (!!onboardingQuery.data?.enabled && guideQuery.isLoading);
  const active = isSpaceGuideActive(onboardingQuery.data, guideQuery.data);

  useEffect(() => {
    if (!loading && !active && router.canGoBack()) router.back();
  }, [loading, active, router]);

  return (
    <Screen style={{ flexDirection: "column", minWidth: 0 }}>
      <SpaceSettingsHeader title={t("guide.title")} showBack />
      <Box flex={1} minWidth={0}>
        {space && active && guideQuery.data ? (
          <SpaceGuidePage
            space={space}
            guide={guideQuery.data}
            bottomInset={insets.bottom}
          />
        ) : (
          <Box alignItems="center" justifyContent="center" p={6}>
            <CircularProgress />
          </Box>
        )}
      </Box>
    </Screen>
  );
};

export default observer(SpaceGuideRoute);
