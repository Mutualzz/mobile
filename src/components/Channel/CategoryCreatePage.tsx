import { channelFieldToRawMarkdown } from "@utils/markdown/channelFieldMarkdown";
import { ChannelIconField } from "@components/Channel/ChannelIconField";
import { useChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { ChannelNameField } from "@components/Channel/ChannelNameField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { ChannelType, type HttpException } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { FolderSimpleIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const CategoryCreatePage = observer(({ space }: { space: Space }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t: tCommon } = useTranslation("common");
  const { t } = useTranslation("space");
  const [name, setName] = useState("");
  const iconDraft = useChannelIconDraft();
  const [error, setError] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const canMakePrivate = !!space.members.me?.hasPermission("ManageRoles");

  const { mutate: createCategory, isPending } = useMutation({
    mutationKey: ["create-category", space.id],
    mutationFn: async () => {
      const formData = new FormData();
      formData.append(
        "name",
        channelFieldToRawMarkdown(app, name, [], space.id).trim(),
      );
      formData.append("type", ChannelType.Category.toString());
      formData.append("spaceId", space.id);
      if (isPrivate && canMakePrivate) formData.append("private", "true");
      iconDraft.appendTo(formData);
      return app.rest.postFormData("channels", formData);
    },
    onSuccess: () => void page.close(),
    onError: (createError: HttpException) => {
      setError(createError.errors?.[0]?.message ?? createError.message);
    },
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={tCommon("create")}
          disabled={!name.trim()}
          pending={isPending}
          onPress={() => createCategory()}
        />
      }
    >
      <View style={styles.body}>
        <ChannelNameField
          autoFocus
          placeholder={t("channels.createCategory.namePlaceholder")}
          value={name}
          onChange={setName}
          spaceId={space.id}
          icon={<FolderSimpleIcon size={18} weight="fill" />}
          onSubmit={() => {
            if (name.trim()) createCategory();
          }}
        />
        <ChannelIconField
          spaceId={space.id}
          type={ChannelType.Category}
          draft={iconDraft}
          disabled={isPending}
        />
        {canMakePrivate ? (
          <SettingsToggleRow
            title={t("channels.permissions.privateCategory")}
            description={t("channels.permissions.privateCategoryHint")}
            checked={isPrivate}
            disabled={isPending}
            onChange={setIsPrivate}
          />
        ) : null}
        {error ? (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
});

export function useCategoryCreatePage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space) =>
      push(<CategoryCreatePage space={space} />, {
        key: `create-category-${space.id}`,
        title: t("channels.createCategory.title"),
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
  },
});
