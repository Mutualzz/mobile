import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  setProfileNudgePending,
  shouldShowProfileNudge,
} from "./profileNudgeState";

export const ProfileNudgePrompt = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const shownRef = useRef(false);
  const show = shouldShowProfileNudge();
  const ready = app.isGatewayReady && !!app.token && !app.needsOnboarding;

  useEffect(() => {
    if (!show || !ready || shownRef.current) return;
    shownRef.current = true;

    void (async () => {
      const customize = await app.dialogs.confirm({
        title: t("onboarding.profileNudge.title"),
        description: t("onboarding.profileNudge.description"),
        confirmLabel: t("onboarding.profileNudge.customize"),
        cancelLabel: t("onboarding.profileNudge.notNow"),
      });
      setProfileNudgePending(false);
      shownRef.current = false;
      if (customize) navigate("/settings/profile");
    })();
  }, [show, ready, app, navigate, t]);

  return null;
});
