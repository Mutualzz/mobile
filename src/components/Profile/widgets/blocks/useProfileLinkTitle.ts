import {
  isAutoProfileLinkLabel,
  type ResolvedProfileUrl,
} from "@components/Profile/widgets/blocks/profileLink.utils";
import { useAppStore } from "@hooks/useStores";
import type { APIProfileLinkTitle } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

export const useProfileLinkDisplayLabel = (
  label: string,
  url: string,
  resolved: ResolvedProfileUrl | null,
) => {
  const app = useAppStore();
  const needsTitle =
    resolved?.kind === "spotify" &&
    !!resolved.resourceId &&
    isAutoProfileLinkLabel(label, resolved);

  const { data } = useQuery({
    queryKey: ["profile-link-title", url],
    enabled: needsTitle,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    queryFn: () =>
      app.rest.get<APIProfileLinkTitle>("/@me/profile/link-title", { url }),
  });

  if (!needsTitle || !resolved) return label;
  return data?.title ?? resolved.label;
};
