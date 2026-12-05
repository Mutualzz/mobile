import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { ChannelType, type HttpException } from "@mutualzz/types";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { FolderSimpleIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const CategoryCreatePage = ({ space }: { space: Space }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t: tCommon } = useTranslation("common");
  const { t } = useTranslation("space");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: createCategory, isPending } = useMutation({
    mutationKey: ["create-category", space.id],
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("type", ChannelType.Category.toString());
      formData.append("spaceId", space.id);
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
        <InputDefault
          fullWidth
          autoFocus
          placeholder={t("channels.createCategory.namePlaceholder")}
          value={name}
          onChangeText={setName}
          startDecorator={<FolderSimpleIcon size={18} weight="fill" />}
        />
        {error ? (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
};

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
