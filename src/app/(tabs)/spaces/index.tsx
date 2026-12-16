import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { useSpaceJoinSheet } from "@components/Space/SpaceJoinPage";
import { SpacesSidebar } from "@components/Space/SpacesSidebar";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useFocusEffect, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { UsersThreeIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const SpacesIndex = () => {
  const app = useAppStore();
  const router = useRouter();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const openJoinSpace = useSpaceJoinSheet();
  const hasSpaces = app.spaces.all.length > 0;

  useFocusEffect(
    useCallback(() => {
      if (app.mode !== "spaces") app.setMode("spaces");
      app.setSpacesDrawerOpen(true);
      const recentSpace = app.spaces.setPreferredActive();
      if (!hasSpaces || !recentSpace) return;

      router.replace(`/spaces/${recentSpace.id}`);
    }, [app, hasSpaces, router]),
  );

  if (hasSpaces || !app.hasBootstrapped) return null;

  return (
    <Box style={{ flex: 1, flexDirection: "row" }}>
      <SpacesSidebar />
      <Screen
        style={{
          flexDirection: "column",
          borderTopLeftRadius: 8,
          borderBottomLeftRadius: 0,
          borderBottomWidth: 0,
          borderRightWidth: 0,
        }}
      >
        <Box
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: 24,
          }}
        >
          <UsersThreeIcon size={40} color={theme.typography.colors.muted} />
          <Typography textColor="muted" style={{ textAlign: "center" }}>
            {t("sidebar.noSpaces")}
          </Typography>
          <Button
            style={{ alignSelf: "center" }}
            color="success"
            onPress={openJoinSpace}
          >
            {t("sidebar.createSpace")}
          </Button>
        </Box>
      </Screen>
    </Box>
  );
};

export default observer(SpacesIndex);
