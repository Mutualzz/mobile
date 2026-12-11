import { useAppStore } from "@hooks/useStores";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";

export interface UploadQuota {
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
  exempt: boolean;
}

export const UPLOAD_QUOTA_QUERY_KEY = ["uploadQuota"] as const;

export const useUploadQuota = (
  channelId: string | null | undefined,
  enabled: boolean,
) => {
  const app = useAppStore();

  return useQuery({
    queryKey: [...UPLOAD_QUOTA_QUERY_KEY, channelId ?? null],
    queryFn: () =>
      app.rest.get<UploadQuota>(
        "/@me/upload-quota",
        channelId ? { channelId } : {},
      ),
    enabled,
    staleTime: 30_000,
  });
};

export const formatResetTime = (resetsAt: string) =>
  dayjs(resetsAt).format("h:mm A");
