import { useAppStore } from "@hooks/useStores";
import { Snowflake } from "@mutualzz/client";
import type { APITheme, HttpException } from "@mutualzz/types";
import { baseDarkTheme, baseLightTheme } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { Theme } from "@stores/objects/Theme";
import { useMutation } from "@tanstack/react-query";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import { useColorScheme } from "react-native";

const toFieldErrors = (error: HttpException) => {
  const fieldErrors: Record<string, string> = {};
  error.errors?.forEach((fieldError) => {
    fieldErrors[fieldError.path] = fieldError.message;
  });
  return fieldErrors;
};

export const useThemeCreatorActions = () => {
  const app = useAppStore();
  const prefersDark = useColorScheme() === "dark";
  const { theme: currentTheme, changeTheme } = useTheme();
  const creator = app.themeCreator;
  const { values, spaceId } = creator;

  const ownedByUser =
    !!values.id &&
    (app.account?.id === values.authorId ||
      (!!spaceId && values.spaceId === spaceId));

  const draftExists = app.drafts.existsThemeDraft(values);

  const themesPath = (themeId?: string) => {
    const root = spaceId ? `/spaces/${spaceId}/themes` : "@me/themes";
    return themeId ? `${root}/${themeId}` : root;
  };

  const serializedValues = () =>
    Theme.serialize(
      values.adaptive ? applyAdaptiveThemeValues(values) : values,
    );

  const syncBackground = async (themeId: string) => {
    const backgroundPath = `${themesPath(themeId)}/background`;

    if (creator.pendingBackgroundFile) {
      const formData = new FormData();
      formData.append(
        "backgroundImage",
        creator.pendingBackgroundFile as unknown as Blob,
      );
      const updated = await app.rest.putFormData<APITheme>(
        backgroundPath,
        formData,
      );
      app.themes.add(updated);
      creator.clearPendingBackground();
      return updated;
    }

    if (creator.clearBackgroundImage) {
      const updated = await app.rest.delete<APITheme>(backgroundPath);
      app.themes.add(updated);
      creator.clearPendingBackground();
      return updated;
    }

    return null;
  };

  const showError = (error: HttpException) => {
    const fieldErrors = toFieldErrors(error);
    creator.setErrors(fieldErrors);
    creator.setSubmitError(
      Object.keys(fieldErrors).length > 0 ? null : (error.message ?? null),
    );
  };

  const { mutate: publishTheme, isPending: isPublishing } = useMutation({
    mutationKey: ["put-theme", values.name, spaceId],
    mutationFn: async () => {
      const created = await app.rest.post<APITheme, APITheme>(themesPath(), {
        ...serializedValues(),
        id: Snowflake.generate(),
      });
      const withBackground = await syncBackground(created.id);
      return withBackground ?? created;
    },
    onSuccess: async (data) => {
      const newTheme = app.themes.add(data);
      creator.setErrors({});

      if (spaceId) {
        const space = app.spaces.get(spaceId);
        const formData = new FormData();
        formData.append("themeId", newTheme.id);
        await app.rest.patchFormData(`/spaces/${spaceId}`, formData);
        if (space) {
          space.themeId = newTheme.id;
          space.theme = Theme.serialize(newTheme);
        }
      } else {
        changeTheme(Theme.toEmotion(newTheme));
        app.settings?.setCurrentTheme(newTheme.id);
        app.themes.setCurrentTheme(newTheme.id);
        app.themes.setCurrentType(newTheme.type);
        void app.settings?.sync();
      }

      creator.openTheme(data, "custom");
    },
    onError: showError,
  });

  const { mutate: updateTheme, isPending: isUpdating } = useMutation({
    mutationKey: ["patch-theme", values.id, spaceId],
    mutationFn: async () => {
      const updated = await app.rest.patch<APITheme, APITheme>(
        themesPath(values.id),
        serializedValues(),
      );
      const withBackground = await syncBackground(updated.id);
      return withBackground ?? updated;
    },
    onSuccess: (data) => {
      app.themes.update(data);

      if (spaceId) {
        const space = app.spaces.get(spaceId);
        if (space?.themeId === data.id) space.theme = data;
      } else if (app.settings?.currentTheme === data.id) {
        changeTheme(Theme.toEmotion(data));
      }

      creator.setErrors({});
      creator.loadValues(data);
    },
    onError: showError,
  });

  const { mutate: deleteTheme } = useMutation({
    mutationKey: ["theme-delete", spaceId],
    mutationFn: (themeId: string) =>
      app.rest.delete<{ id: string }>(themesPath(themeId)),
    onSuccess: ({ id: themeId }) => {
      const deletingCurrent = currentTheme.id === themeId;
      const deletingOpened = creator.values.id === themeId;

      app.themes.remove(themeId);

      if (spaceId) {
        const space = app.spaces.get(spaceId);
        if (space?.themeId === themeId) {
          space.themeId = null;
          space.theme = null;
        }
      } else if (deletingCurrent) {
        const fallback = prefersDark ? baseDarkTheme : baseLightTheme;
        app.settings?.setCurrentTheme(fallback.id);
        app.themes.setCurrentTheme(fallback.id);
        app.themes.setCurrentType(fallback.type);
        changeTheme(Theme.toEmotion(fallback));
        void app.settings?.sync();
      }

      if (deletingOpened) {
        creator.resetToBaseTheme();
        creator.setLoadedType("default");
      }
    },
  });

  const saveDraft = () => {
    if (draftExists) app.drafts.updateThemeDraft(values);
    else app.drafts.saveThemeDraft(values);
    creator.markSaved();
  };

  return {
    ownedByUser,
    draftExists,
    isSaving: isPublishing || isUpdating,
    saveDraft,
    publish: () => publishTheme(),
    update: () => updateTheme(),
    deleteTheme,
  };
};
