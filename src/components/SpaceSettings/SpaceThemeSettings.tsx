import { IconButton } from "@components/IconButton";
import { ThemeList } from "@components/Theme/ThemeList";
import {
  SettingsCard,
  SettingsScroll,
} from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APISpace, APITheme } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon, PaletteIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  space: Space;
}

export const SpaceThemeSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tSettings } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  const { data: spaceThemes = [], refetch } = useQuery({
    queryKey: ["space-themes", space.id],
    queryFn: () => app.rest.get<APITheme[]>(`/spaces/${space.id}/themes`),
    enabled: !!space.id,
  });

  useEffect(() => {
    if (spaceThemes.length) app.themes.addAll(spaceThemes);
  }, [spaceThemes, app.themes]);

  const { mutate: setThemeId, isPending } = useMutation({
    mutationFn: async (themeId: string | null) => {
      const formData = new FormData();
      formData.append("themeId", themeId ?? "");
      return app.rest.patchFormData<APISpace & { theme?: APITheme | null }>(
        `/spaces/${space.id}`,
        formData,
      );
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, tCommon("errors.unknown"))),
    onSuccess: (data) => {
      space.themeId = data.themeId ?? null;
      space.theme = data.theme ?? null;
      if (data.theme) app.themes.add(data.theme);
      void refetch();
    },
  });

  const activeId = space.themeId ?? null;

  const selectTheme = (themeId: string | null) => {
    if (themeId === activeId || isPending) return;
    setThemeId(themeId);
  };

  const openThemeCreator = () => {
    app.themeCreator.setSpaceId(space.id);
    navigate(`/(tabs)/spaces/${space.id}/settings/theme-creator`);
  };

  const browseThemes = () => {
    app.themeCreator.setSpaceId(space.id);
    app.themeCreator.setStartPage("library");
    navigate(`/(tabs)/spaces/${space.id}/settings/theme-creator`);
  };

  return (
    <SettingsScroll>
      <SettingsCard gap={10}>
        <Box style={styles.header}>
          <Typography level="body-lg" weight={700}>
            {tSettings("appearance.themes")}
          </Typography>
          <Box style={styles.headerActions}>
            <IconButton
              size="sm"
              variant="soft"
              accessibilityLabel={t("theme.createCustom")}
              onPress={openThemeCreator}
            >
              <PaletteIcon weight="fill" />
            </IconButton>
            <IconButton
              size="sm"
              variant="soft"
              accessibilityLabel={tSettings("appearance.browseThemes")}
              onPress={browseThemes}
            >
              <MagnifyingGlassIcon weight="bold" />
            </IconButton>
          </Box>
        </Box>
        <Typography level="body-sm" textColor="muted">
          {t("theme.description")}
        </Typography>
        <ThemeList
          spaceId={space.id}
          selectedId={activeId}
          onSelect={(theme) => selectTheme(theme.id)}
          noneLabel={t("theme.clear")}
          onSelectNone={() => selectTheme(null)}
          customLabel={t("theme.spaceThemes")}
          customEmptyLabel={t("theme.noCustomThemes")}
        />
      </SettingsCard>
    </SettingsScroll>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
    minWidth: 0,
  },
  headerActions: {
    flexDirection: "row",
    gap: 6,
  },
});
