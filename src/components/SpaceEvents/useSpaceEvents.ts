import { useAppStore } from "@hooks/useStores";
import type {
  APISpaceEventForUser,
  APISpaceEventInterestedUser,
  APISpaceEventRecurrence,
  SpaceEventEntityType,
  SpaceEventStatus,
} from "@mutualzz/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  appendImageDraft,
  type SpaceImageDraft,
} from "@components/SpaceSettings/profile/SpaceImageField";
import {
  removeSpaceEventFromCache,
  spaceEventInterestedQueryKey,
  spaceEventsQueryKey,
  upsertSpaceEventInCache,
} from "./spaceEvents.utils";

export const useSpaceEvents = (spaceId: string, enabled = true) => {
  const app = useAppStore();
  return useQuery({
    queryKey: spaceEventsQueryKey(spaceId),
    queryFn: () =>
      app.rest.get<APISpaceEventForUser[]>(`/spaces/${spaceId}/events`),
    staleTime: 60_000,
    enabled: enabled && !!spaceId,
  });
};

export const useSpaceEventInterested = (spaceId: string, eventId: string) => {
  const app = useAppStore();
  return useQuery({
    queryKey: spaceEventInterestedQueryKey(spaceId, eventId),
    queryFn: () =>
      app.rest.get<APISpaceEventInterestedUser[]>(
        `/spaces/${spaceId}/events/${eventId}/interested`,
      ),
    staleTime: 30_000,
  });
};

export interface SpaceEventDraftBody {
  name: string;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  entityType: SpaceEventEntityType;
  channelId: string | null;
  location: string | null;
  recurrence: APISpaceEventRecurrence | null;
  image?: null;
}

interface SaveInput {
  eventId: string | null;
  body: SpaceEventDraftBody;
  cover: SpaceImageDraft | null;
}

export const useSaveSpaceEvent = (spaceId: string) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, body, cover }: SaveInput) => {
      const path = eventId
        ? `/spaces/${spaceId}/events/${eventId}`
        : `/spaces/${spaceId}/events`;
      if (cover?.uri) {
        const formData = new FormData();
        formData.append("payload", JSON.stringify(body));
        appendImageDraft(formData, "image", cover);
        return eventId
          ? app.rest.patchFormData<APISpaceEventForUser>(path, formData)
          : app.rest.postFormData<APISpaceEventForUser>(path, formData);
      }
      return eventId
        ? app.rest.patch<APISpaceEventForUser, SpaceEventDraftBody>(path, body)
        : app.rest.post<APISpaceEventForUser, SpaceEventDraftBody>(path, body);
    },
    onSuccess: (event) =>
      upsertSpaceEventInCache(queryClient, event, event.interested),
  });
};

export const useSetSpaceEventStatus = (spaceId: string) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      status,
    }: {
      eventId: string;
      status: SpaceEventStatus;
    }) =>
      app.rest.patch<APISpaceEventForUser, { status: SpaceEventStatus }>(
        `/spaces/${spaceId}/events/${eventId}`,
        { status },
      ),
    onSuccess: (event) =>
      upsertSpaceEventInCache(queryClient, event, event.interested),
  });
};

export const useDeleteSpaceEvent = (spaceId: string) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) =>
      app.rest.delete(`/spaces/${spaceId}/events/${eventId}`),
    onSuccess: (_, eventId) =>
      removeSpaceEventFromCache(queryClient, spaceId, eventId),
  });
};

export const useToggleSpaceEventInterest = (spaceId: string) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      interested,
    }: {
      eventId: string;
      interested: boolean;
    }) => {
      const path = `/spaces/${spaceId}/events/${eventId}/interested/@me`;
      return interested ? app.rest.put(path) : app.rest.delete(path);
    },
    onMutate: ({ eventId, interested }) => {
      queryClient.setQueryData<APISpaceEventForUser[]>(
        spaceEventsQueryKey(spaceId),
        (events) =>
          events?.map((event) =>
            event.id === eventId && event.interested !== interested
              ? {
                  ...event,
                  interested,
                  interestedCount: Math.max(
                    0,
                    event.interestedCount + (interested ? 1 : -1),
                  ),
                }
              : event,
          ),
      );
    },
    onError: () =>
      queryClient.invalidateQueries({ queryKey: spaceEventsQueryKey(spaceId) }),
  });
};
