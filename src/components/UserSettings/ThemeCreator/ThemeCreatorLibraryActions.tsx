import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { useThemeLibraryActions } from "@components/ThemeLibrary/useThemeLibrary";
import { useReport } from "@hooks/useReport";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APISpace, APITheme } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import { Theme } from "@stores/objects/Theme";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import { observer } from "mobx-react-lite";
import { FlagIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  ownedByUser: boolean;
}

export const ThemeCreatorReportButton = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const report = useReport();
  const { values, loadedType } = app.themeCreator;

  if (loadedType !== "library" || !values.id) return null;

  return (
    <IconButton
      padding={6}
      accessibilityLabel={t("report.action")}
      onPress={() =>
        report.open({
          targetType: "theme",
          targetId: values.id,
          contentLabel: values.name,
        })
      }
    >
      <FlagIcon size={20} weight="fill" />
    </IconButton>
  );
});

export const ThemeCreatorLibraryActions = observer(({ ownedByUser }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { changeTheme } = useTheme();
  const creator = app.themeCreator;
  const { values, spaceId, loadedType, isDirty } = creator;
  const actions = useThemeLibraryActions();
  const [pending, setPending] = useState<string | null>(null);

  const storedTheme = values.id ? app.themes.themes.get(values.id) : undefined;
  const space = spaceId ? app.spaces.get(spaceId) : undefined;

  const run = async (key: string, task: () => Promise<void>) => {
    setPending(key);
    try {
      await task();
    } catch (error) {
      app.toasts.error(
        formatRestError(error, t("themeCreator.library.actionFailed")),
      );
    } finally {
      setPending(null);
    }
  };

  if (ownedByUser && values.id && storedTheme) {
    const isPublic = storedTheme.isPublic;
    return (
      <Button
        expand
        variant="soft"
        color="neutral"
        loading={pending === "visibility"}
        disabled={isDirty || storedTheme.isRemoved || pending !== null}
        onPress={() =>
          void run("visibility", async () => {
            if (isPublic) {
              await actions.unpublish(storedTheme);
              app.toasts.success(t("themeCreator.library.unpublished"));
            } else {
              await actions.publish(storedTheme);
              app.toasts.success(t("themeCreator.library.published"));
            }
          })
        }
      >
        {isPublic
          ? t("themeCreator.actions.unpublishCommunity")
          : t("themeCreator.actions.publishCommunity")}
      </Button>
    );
  }

  if (loadedType !== "library" || !values.id) return null;

  const themeId = values.id;
  const isSaved = app.themes.isSaved(themeId);
  const inUse = spaceId
    ? space?.themeId === themeId
    : app.settings?.currentTheme === themeId;

  const applyLibraryTheme = () =>
    run("use", async () => {
      if (spaceId) {
        const formData = new FormData();
        formData.append("themeId", themeId);
        await app.rest.patchFormData<APISpace>(`/spaces/${spaceId}`, formData);
        const original = await app.rest.get<APITheme>(`/themes/${themeId}`);
        app.themes.add(original);
        if (space) {
          space.themeId = themeId;
          space.theme = original;
        }
        return;
      }

      if (!isSaved) await actions.save(themeId);
      const theme = app.themes.themes.get(themeId);
      if (theme) changeTheme(Theme.toEmotion(theme));
      app.settings?.setCurrentTheme(themeId);
      app.themes.setCurrentTheme(themeId);
    });

  const remixTheme = () =>
    run("remix", async () => {
      let remix: APITheme = await actions.remix(themeId, spaceId);
      if (isDirty) {
        const edited = values.adaptive
          ? applyAdaptiveThemeValues(values)
          : values;
        const path = spaceId
          ? `/spaces/${spaceId}/themes/${remix.id}`
          : `/@me/themes/${remix.id}`;
        remix = await app.rest.patch<APITheme, APITheme>(
          path,
          Theme.serialize(edited),
        );
        app.themes.update(remix);
      }
      creator.openTheme(remix, "custom");
      app.toasts.success(t("themeCreator.library.remixed"));
    });

  return (
    <View style={styles.actions}>
      {!spaceId ? (
        <Button
          expand
          variant="soft"
          color="neutral"
          loading={pending === "save"}
          disabled={pending !== null}
          onPress={() =>
            void run("save", () =>
              isSaved ? actions.unsave(themeId) : actions.save(themeId),
            )
          }
        >
          {isSaved
            ? t("themeCreator.actions.unsave")
            : t("themeCreator.actions.save")}
        </Button>
      ) : null}
      <Button
        expand
        variant="soft"
        color="neutral"
        loading={pending === "remix"}
        disabled={pending !== null}
        onPress={() => void remixTheme()}
      >
        {t("themeCreator.actions.remix")}
      </Button>
      <Button
        expand
        color="primary"
        loading={pending === "use"}
        disabled={inUse || pending !== null}
        onPress={() => void applyLibraryTheme()}
      >
        {inUse
          ? t("themeCreator.actions.inUse")
          : t("themeCreator.actions.use")}
      </Button>
    </View>
  );
});

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: 8,
  },
});
