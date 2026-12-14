import type { Channel } from "@stores/objects/Channel";
import { THREAD_AUTO_ARCHIVE_MINUTES } from "@mutualzz/types";

export const THREAD_AUTO_ARCHIVE_OPTIONS = THREAD_AUTO_ARCHIVE_MINUTES;

export const DEFAULT_THREAD_AUTO_ARCHIVE_MINUTES = 1440;

export const threadMembersQueryKey = (threadId: string) => [
  "thread-members",
  threadId,
];

export const autoArchiveLabelKey = (minutes: number) =>
  `threads.autoArchive${minutes}` as
    | "threads.autoArchive60"
    | "threads.autoArchive1440"
    | "threads.autoArchive4320"
    | "threads.autoArchive10080";

type ThreadLabel =
  | "name"
  | "settings"
  | "archive"
  | "unarchive"
  | "lock"
  | "unlock"
  | "delete"
  | "deleteTitle"
  | "deleteBody"
  | "close"
  | "leave"
  | "archivedNotice"
  | "lockedNotice"
  | "open";

export const threadLabelKey = (
  thread: Channel | null | undefined,
  label: ThreadLabel,
) => (thread?.isForumPost ? `forum.topic.${label}` : `threads.${label}`);
