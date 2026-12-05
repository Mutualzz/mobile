import { useWhatsNewSheet } from "@components/Changelog/WhatsNewPage";
import { isProfileNudgePending } from "@components/Onboarding/profileNudgeState";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog } from "@mutualzz/types";
import { MOBILE_APP_VERSION } from "@utils/appVersion";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";

export const ChangelogPrompt = observer(() => {
  const app = useAppStore();
  const { prompt } = useWhatsNewSheet();
  const shownIdsRef = useRef(new Set<string>());
  const inFlightRef = useRef(false);
  const needsOnboarding = app.needsOnboarding;
  const profileNudgePending = isProfileNudgePending();

  useEffect(() => {
    if (!app.isGatewayReady || !app.token || needsOnboarding) return;
    if (profileNudgePending) return;
    if (inFlightRef.current) return;

    inFlightRef.current = true;

    void (async () => {
      try {
        const changelog = await app.rest.get<APIChangelog | null>(
          "/changelogs/unseen",
          {
            platform: "mobile",
            version: MOBILE_APP_VERSION,
          },
        );

        if (!changelog) return;
        if (shownIdsRef.current.has(changelog.id)) return;

        shownIdsRef.current.add(changelog.id);

        prompt(changelog, async () => {
          await app.rest.post(`/changelogs/${changelog.id}/ack`);
          app.settings?.markChangelogSeen(changelog.id);
        });
      } catch {
        return;
      } finally {
        inFlightRef.current = false;
      }
    })();
  }, [app.isGatewayReady, app.token, needsOnboarding, profileNudgePending]);

  return null;
});
