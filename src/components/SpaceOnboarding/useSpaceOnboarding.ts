import { useAppStore } from "@hooks/useStores";
import type { APISpaceOnboarding } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { useQuery } from "@tanstack/react-query";
import { onboardingPreview } from "./onboardingPreview";
import { needsOnboarding, onboardingQueryKey } from "./spaceOnboarding.utils";

export const useSpaceOnboarding = (spaceId: string, enabled = true) => {
  const app = useAppStore();
  return useQuery({
    queryKey: onboardingQueryKey(spaceId),
    queryFn: () =>
      app.rest.get<APISpaceOnboarding>(`/spaces/${spaceId}/onboarding`),
    staleTime: 60_000,
    enabled,
  });
};

export const useSpaceOnboardingGate = (space: Space | null | undefined) => {
  const pending = needsOnboarding(space?.members.me);
  const query = useSpaceOnboarding(space?.id ?? "", !!space && pending);
  const preview = onboardingPreview.previewFor(space?.id);
  const onboarding =
    preview?.onboarding ?? (pending && query.data?.enabled ? query.data : null);
  return { onboarding, preview, show: !!onboarding };
};
