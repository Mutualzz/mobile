import { Button } from "@components/Button";
import { useAccountSheets } from "@components/UserSettings/AccountPages";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { EnvelopeSimpleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

export const VerifyEmailNotice = observer(() => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const app = useAppStore();
  const { openEmailVerify } = useAccountSheets();

  const { mutate: sendEmailCode, isPending: sendingEmailCode } = useMutation({
    mutationKey: ["emailVerification", app.account?.id],
    mutationFn: () => app.rest.post("/@me/send-email-code"),
    onSuccess: openEmailVerify,
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("unknownError"))),
  });

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={0.75}
      ml="auto"
      style={{ flexShrink: 1 }}
    >
      <EnvelopeSimpleIcon
        size={14}
        weight="fill"
        color={theme.colors.warning}
      />
      <Typography level="body-xs" textColor="muted" style={{ flexShrink: 1 }}>
        {t("composer.verifyEmailNotice")}
      </Typography>
      <Button
        size="sm"
        variant="soft"
        color="primary"
        disabled={sendingEmailCode}
        onPress={() => sendEmailCode()}
      >
        {t("composer.verifyEmail")}
      </Button>
    </Box>
  );
});
