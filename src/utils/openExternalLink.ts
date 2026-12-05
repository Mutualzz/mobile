import type { AppStore } from "@stores/App.store";
import { Linking } from "react-native";
import i18n from "../i18n";

export async function openExternalLink(app: AppStore, url: string) {
  const normalized = url.trim();
  if (!normalized) return;

  if (app.dontShowLinkWarning) {
    await Linking.openURL(normalized);
    return;
  }

  const chosenIndex = await app.dialogs.choose({
    title: i18n.t("externalLink.title", { ns: "common" }),
    description: `${i18n.t("externalLink.aboutToOpen", { ns: "common" })}\n\n${normalized}`,
    cancelLabel: i18n.t("externalLink.close", { ns: "common" }),
    actions: [
      { label: i18n.t("externalLink.proceed", { ns: "common" }) },
      { label: i18n.t("externalLink.dontShowAgain", { ns: "common" }) },
    ],
  });

  if (chosenIndex === null) return;
  if (chosenIndex === 1) app.setDontShowLinkWarning(true);
  await Linking.openURL(normalized);
}
