import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import {
  Box,
  Checkbox,
  CircularProgress,
  Typography,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceRulesList } from "./SpaceRulesList";
import { useAcceptSpaceRules, useSpaceRules } from "./spaceRules.utils";

interface Props {
  space: Space;
}

const SpaceRulesPage = observer(({ space }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const [agreed, setAgreed] = useState(false);
  const { data, isLoading } = useSpaceRules(space.id);
  const { mutate: accept, isPending: accepting } = useAcceptSpaceRules(space);
  const pending = !!space.members.me?.flags.has("PendingRules");

  const submit = () =>
    accept(undefined, {
      onSuccess: () => {
        app.toasts.success(t("rules.accepted"));
        void page.close();
      },
      onError: (error) =>
        app.toasts.error(
          (error as HttpException).message || t("rules.acceptFailed"),
        ),
    });

  return (
    <SheetPage
      footer={
        pending && (
          <SheetFooter
            label={t("rules.submit")}
            pending={accepting}
            disabled={!agreed || isLoading}
            onPress={submit}
          />
        )
      }
    >
      <Box gap={3} pb={1}>
        <Typography level="body-sm" textColor="secondary">
          {pending
            ? t("rules.modalBody", { name: space.name })
            : t("rules.acceptedBody", { name: space.name })}
        </Typography>
        {isLoading ? (
          <Box py={4} style={{ alignItems: "center" }}>
            <CircularProgress size="sm" />
          </Box>
        ) : (
          <SpaceRulesList rules={data?.rules ?? []} />
        )}
        {pending && (
          <Checkbox
            checked={agreed}
            disabled={accepting}
            label={t("rules.agree")}
            onChange={() => setAgreed((current) => !current)}
          />
        )}
      </Box>
    </SheetPage>
  );
});

export function useSpaceRulesSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space) =>
      show(<SpaceRulesPage space={space} />, {
        key: `space-rules-${space.id}`,
        title: space.members.me?.flags.has("PendingRules")
          ? t("rules.modalTitle")
          : t("rules.title"),
      }),
    [show, t],
  );
}
