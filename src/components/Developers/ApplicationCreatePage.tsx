import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { APPLICATIONS_QUERY_KEY } from "@components/UserSettings/ApplicationIcon";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  onCreated: (application: APIApplication) => void;
}

export const ApplicationCreatePage = observer(({ onCreated }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const { mutate: create, isPending: creating } = useMutation({
    mutationFn: () =>
      app.rest.post<APIApplication>("/applications", { name: name.trim() }),
    onSuccess: async (created) => {
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) => [created, ...(previous ?? [])],
      );
      await page.close();
      app.toasts.success(t("applications.created"));
      onCreated(created);
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("applications.error"))),
  });

  const canCreate = !creating && name.trim().length >= 2;

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("common:create")}
          pending={creating}
          disabled={!canCreate}
          onPress={() => create()}
        />
      }
    >
      <SheetField
        label={t("applications.name")}
        caption={t("applications.createDescription")}
        value={name}
        maxLength={32}
        autoFocus
        autoCapitalize="words"
        editable={!creating}
        returnKeyType="done"
        onChangeText={setName}
        onSubmitEditing={() => {
          if (canCreate) create();
        }}
      />
    </SheetPage>
  );
});
