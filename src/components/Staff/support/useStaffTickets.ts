import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import {
  getNextTicketCursor,
  mergeTicketPages,
  TICKET_PAGE_LIMIT,
} from "@components/Support/supportTickets";
import { useAppStore } from "@hooks/useStores";
import type {
  APISupportTicket,
  APISupportTicketDetail,
  Snowflake,
  SupportTicketCategory,
  SupportTicketStatus,
} from "@mutualzz/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

const STAFF_TICKETS_KEY = ["staff-support"];
const staffTicketKey = (ticketId: string) => ["staff-support-ticket", ticketId];

interface StaffTicketFilter {
  status?: SupportTicketStatus;
  category?: SupportTicketCategory;
}

interface StaffTicketUpdate {
  status?: SupportTicketStatus;
  assignedToId?: Snowflake | null;
}

export const useStaffTickets = (
  { status, category }: StaffTicketFilter,
  enabled = true,
) => {
  const app = useAppStore();

  return useInfiniteQuery({
    queryKey: [...STAFF_TICKETS_KEY, status, category],
    queryFn: ({ pageParam }) =>
      app.rest.get<APISupportTicket[]>("/staff/support", {
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
        ...(pageParam ? { before: pageParam } : {}),
        limit: TICKET_PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: getNextTicketCursor,
    select: (data) => mergeTicketPages(data.pages),
    enabled,
  });
};

export const useStaffTicket = (ticketId: string, enabled = true) => {
  const app = useAppStore();

  return useQuery({
    queryKey: staffTicketKey(ticketId),
    enabled: enabled && !!ticketId,
    queryFn: () =>
      app.rest.get<APISupportTicketDetail>(`/staff/support/${ticketId}`),
  });
};

const useApplyStaffTicket = (ticketId: string) => {
  const queryClient = useQueryClient();

  return (updated: APISupportTicketDetail) => {
    queryClient.setQueryData(staffTicketKey(ticketId), updated);
    void queryClient.invalidateQueries({ queryKey: STAFF_TICKETS_KEY });
    void queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
  };
};

export const useStaffTicketReply = (ticketId: string, onSent: () => void) => {
  const { t } = useTranslation("staff");
  const app = useAppStore();
  const applyTicket = useApplyStaffTicket(ticketId);

  return useMutation({
    mutationFn: (message: string) =>
      app.rest.post<APISupportTicketDetail>(
        `/staff/support/${ticketId}/messages`,
        { message },
      ),
    onSuccess: (updated) => {
      onSent();
      applyTicket(updated);
    },
    onError: (error) =>
      app.toasts.error(error.message || t("support.errors.send")),
  });
};

export const useStaffTicketUpdate = (ticketId: string) => {
  const { t } = useTranslation("staff");
  const app = useAppStore();
  const applyTicket = useApplyStaffTicket(ticketId);

  return useMutation({
    mutationFn: (update: StaffTicketUpdate) =>
      app.rest.patch<APISupportTicketDetail>(
        `/staff/support/${ticketId}`,
        update,
      ),
    onSuccess: applyTicket,
    onError: (error) =>
      app.toasts.error(error.message || t("support.errors.update")),
  });
};
