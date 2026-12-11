import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SheetQuickActions } from "@components/Sheet/SheetQuickActions";
import { SettingsTabs } from "@components/UserSettings/SettingsField";
import { useLeaveWithoutSavingGuard } from "@hooks/useLeaveWithoutSavingGuard";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import {
  type CosmeticCreatorPage,
  CREATOR_COSMETIC_KINDS,
  type CreatorCosmeticKind,
} from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  CompassIcon,
  type IconProps,
  PlusCircleIcon,
  StackIcon,
  TextAlignJustifyIcon,
  UserCircleIcon,
} from "phosphor-react-native";
import { type ComponentType, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CosmeticCreatorPreview } from "./CosmeticCreatorPreview";
import { useCosmeticCreatorSheets } from "./CosmeticCreatorPages";
import { useCosmeticCreatorGuards } from "./useCosmeticCreatorGuards";
import { useCosmeticActions, useMyCosmetics } from "./useCosmetics";

const PAGE_ROWS: {
  page: CosmeticCreatorPage;
  icon: ComponentType<IconProps>;
}[] = [
  { page: "yours", icon: UserCircleIcon },
  { page: "new", icon: PlusCircleIcon },
  { page: "library", icon: CompassIcon },
  { page: "details", icon: TextAlignJustifyIcon },
  { page: "layers", icon: StackIcon },
];

const toFieldErrors = (error: HttpException) => {
  const fieldErrors: Record<string, string> = {};
  error.errors?.forEach((fieldError) => {
    fieldErrors[fieldError.path] = fieldError.message;
  });
  return fieldErrors;
};

export const CosmeticCreatorHistoryButtons = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { canUndo, canRedo, undo, redo } = app.cosmeticCreator;

  return (
    <Box flexDirection="row" alignItems="center" gap={0.5}>
      <IconButton
        padding={6}
        disabled={!canUndo}
        onPress={undo}
        accessibilityLabel={t("undo")}
      >
        <ArrowUUpLeftIcon size={20} weight="bold" />
      </IconButton>
      <IconButton
        padding={6}
        disabled={!canRedo}
        onPress={redo}
        accessibilityLabel={t("redo")}
      >
        <ArrowUUpRightIcon size={20} weight="bold" />
      </IconButton>
    </Box>
  );
});

export const CosmeticCreatorScreen = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const insets = useSafeAreaInsets();
  const creator = app.cosmeticCreator;
  const { values, isDirty } = creator;
  const { data } = useMyCosmetics();
  const actions = useCosmeticActions();
  const openPage = useCosmeticCreatorSheets();
  const { guard } = useCosmeticCreatorGuards();
  const [saving, setSaving] = useState(false);

  useLeaveWithoutSavingGuard(isDirty);

  const loaded = values.id
    ? (data?.cosmetics.find((cosmetic) => cosmetic.id === values.id) ?? null)
    : null;
  const removed = loaded?.status === "removed";

  const switchKind = (kind: CreatorCosmeticKind) => {
    if (kind === values.kind) return;
    void guard(() => creator.setKind(kind));
  };

  const save = async () => {
    setSaving(true);
    try {
      const isNew = !values.id;
      const cosmetic = values.id
        ? await actions.update(values.id, values)
        : await actions.create(values);
      creator.markSaved(cosmetic);
      if (isNew)
        await actions
          .equip(cosmetic.kind, cosmetic.id, creator.spaceId)
          .catch(() => app.toasts.error(t("cosmeticCreator.actionFailed")));
    } catch (error) {
      const fieldErrors = toFieldErrors(error as HttpException);
      creator.setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length)
        app.toasts.error(t("cosmeticCreator.actionFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box flex={1}>
      <SettingsTabs
        tabs={CREATOR_COSMETIC_KINDS.map((kind) => ({
          id: kind,
          label: t(`cosmeticCreator.kinds.${kind}`),
        }))}
        value={values.kind}
        onChange={(kind) => switchKind(kind as CreatorCosmeticKind)}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p={2} gap={3}>
          <SheetQuickActions
            actions={PAGE_ROWS.map((row) => ({
              key: row.page,
              label: t(`cosmeticCreator.pages.${row.page}`),
              Icon: row.icon,
              onPress: () => openPage(row.page),
            }))}
          />
          <Box gap={1.5}>
            <Typography level="title-md" weight={700}>
              {t("cosmeticCreator.preview")}
            </Typography>
            <CosmeticCreatorPreview />
          </Box>
        </Box>
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom }}>
        <Box flexDirection="row" gap={1} px={2} pt={1.5} pb={2}>
          <Button
            expand
            variant="soft"
            color="neutral"
            disabled={!isDirty}
            onPress={creator.resetToBaseline}
          >
            {t("cosmeticCreator.actions.reset")}
          </Button>
          <Button
            expand
            color="primary"
            loading={saving}
            disabled={creator.nameEmpty || !isDirty || removed}
            onPress={() => void save()}
          >
            {values.id
              ? t("cosmeticCreator.actions.save")
              : t("cosmeticCreator.actions.create")}
          </Button>
        </Box>
      </View>
    </Box>
  );
});
