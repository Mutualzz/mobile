import type {
  APISupportTicket,
  SupportTicketCategory,
  SupportTicketStatus,
} from "@mutualzz/types";
import {
  BugIcon,
  ChatsCircleIcon,
  HeartIcon,
  type Icon,
  LightbulbIcon,
  UserCircleIcon,
} from "phosphor-react-native";

export const TICKET_PAGE_LIMIT = 50;
export const TICKET_SUBJECT_MAX_LENGTH = 200;
export const TICKET_MESSAGE_MAX_LENGTH = 4000;

export const ticketCategories = [
  "account",
  "bug",
  "donations",
  "feature",
  "other",
] as const satisfies readonly SupportTicketCategory[];

export const ticketStatuses = [
  "open",
  "awaiting_reply",
  "resolved",
  "closed",
] as const satisfies readonly SupportTicketStatus[];

export const ticketCategoryIcons: Record<SupportTicketCategory, Icon> = {
  account: UserCircleIcon,
  bug: BugIcon,
  donations: HeartIcon,
  feature: LightbulbIcon,
  other: ChatsCircleIcon,
};

export const ticketStatusColors = {
  open: "warning",
  awaiting_reply: "info",
  resolved: "success",
  closed: "neutral",
} as const satisfies Record<SupportTicketStatus, string>;

export const isTicketPending = (status: SupportTicketStatus) =>
  status === "open" || status === "awaiting_reply";

export const mergeTicketPages = (pages: APISupportTicket[][]) => [
  ...new Map(pages.flat().map((ticket) => [ticket.id, ticket])).values(),
];

export const getNextTicketCursor = (lastPage: APISupportTicket[]) =>
  lastPage.length === TICKET_PAGE_LIMIT
    ? lastPage[lastPage.length - 1].id
    : undefined;
