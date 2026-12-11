import { Typography } from "@mutualzz/ui-native";
import { Trans, useTranslation } from "react-i18next";
import { Linking } from "react-native";

const openLegalPage = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

export const LegalConsent = () => {
  const { t } = useTranslation("auth");

  return (
    <Typography
      level="body-xs"
      textColor="muted"
      style={{ textAlign: "center" }}
    >
      <Trans
        t={t}
        i18nKey="register.legalConsent"
        components={{
          terms: (
            <Typography
              level="body-xs"
              color="info"
              variant="plain"
              accessibilityRole="link"
              onPress={() => openLegalPage("https://mutualzz.com/tos")}
            />
          ),
          privacy: (
            <Typography
              level="body-xs"
              color="info"
              variant="plain"
              accessibilityRole="link"
              onPress={() => openLegalPage("https://mutualzz.com/privacy")}
            />
          ),
        }}
      />
    </Typography>
  );
};
