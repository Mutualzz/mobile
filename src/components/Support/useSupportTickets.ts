import { useAppStore } from "@hooks/useStores";
import type {
  APISupportTicket,
  APISupportTicketDetail,
  SupportTicketCategory,
} from "@mutualzz/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { MOBILE_APP_VERSION } from "@utils/appVersion";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import {
  getNextTicketCursor,
  mergeTicketPages,
  TICKET_PAGE_LIMIT,
} from "./supportTickets";

const TICKETS_KEY = ["support-tickets"];
const ticketKey = (ticketId: string) => ["support-ticket", ticketId];

export const useSupportTickets = (enabled = true) => {
  const app = useAppStore();

  return useInfiniteQuery({
    queryKey: TICKETS_KEY,
    queryFn: ({ pageParam }) =>
      app.rest.get<APISupportTicket[]>("/support", {
        ...(pageParam ? { before: pageParam } : {}),
        limit: TICKET_PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: getNextTicketCursor,
    select: (data) => mergeTicketPages(data.pages),
    enabled,
  });
};

export const useSupportTicket = (ticketId: string) => {
  const app = useAppStore();

  return useQuery({
    queryKey: ticketKey(ticketId),
    enabled: !!ticketId,
    queryFn: () => app.rest.get<APISupportTicketDetail>(`/support/${ticketId}`),
  });
};

interface NewTicket {
  category: SupportTicketCategory;
  subject: string;
  message: string;
}

export const useCreateTicket = (
  onCreated: (ticket: APISupportTicketDetail) => void,
) => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ticket: NewTicket) =>
      app.rest.post<APISupportTicketDetail>("/support", {
        ...ticket,
        platform: Platform.OS,
        appVersion: MOBILE_APP_VERSION,
      }),
    onSuccess: (ticket) => {
      queryClient.setQueryData(ticketKey(ticket.id), ticket);
      void queryClient.invalidateQueries({ queryKey: TICKETS_KEY });
      onCreated(ticket);
    },
    onError: (error) =>
      app.toasts.error(error.message || t("support.createFailed")),
  });
};

export const useReplyToTicket = (ticketId: string, onSent: () => void) => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (message: string) =>
      app.rest.post<APISupportTicketDetail>(`/support/${ticketId}/messages`, {
        message,
      }),
    onSuccess: (updated) => {
      onSent();
      queryClient.setQueryData(ticketKey(ticketId), updated);
      void queryClient.invalidateQueries({ queryKey: TICKETS_KEY });
    },
    onError: (error) =>
      app.toasts.error(error.message || t("support.sendReplyFailed")),
  });
};
