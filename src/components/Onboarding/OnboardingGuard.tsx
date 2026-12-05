import { useAppStore } from "@hooks/useStores";
import { useRouter, useSegments } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";

const ALLOWED_ROOTS = new Set(["onboarding", "invite", "auth"]);
const ALLOWED_SETTINGS = new Set([
  "avatar-editor",
  "avatar-draw",
  "profile-preview",
]);

export const OnboardingGuard = observer(() => {
  const app = useAppStore();
  const router = useRouter();
  const segments = useSegments() as string[];
  const [root, child] = segments;
  const isAllowed =
    !root ||
    root === "index" ||
    ALLOWED_ROOTS.has(root) ||
    (root === "settings" && !!child && ALLOWED_SETTINGS.has(child));
  const shouldRedirect =
    !!app.token && !!app.settings && app.needsOnboarding && !isAllowed;

  useEffect(() => {
    if (shouldRedirect) router.replace("/onboarding");
  }, [shouldRedirect, router]);

  return null;
});
