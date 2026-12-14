export interface StaffQueueCounts {
  reports: number;
  appeals: number;
  support: number;
  applications: number;
  childSafety: number;
  safetyReview: number;
  linkSignals: number;
  discovery: number;
}

export type StaffQueue = keyof StaffQueueCounts;

export const STAFF_QUEUE_COUNTS_KEY = ["staff-queue-counts"] as const;
