import { type QueryClient, useQuery } from "@tanstack/react-query";

const STATUS_API_URL =
  process.env.EXPO_PUBLIC_STATUS_API_URL ?? "https://status-api.mutualzz.com";

export const STATUS_PAGE_URL = "https://status.mutualzz.com";

const STATUS_REFRESH_MS = 30_000;
const FETCH_TIMEOUT_MS = 10_000;

export type MonitorStatus = "up" | "down" | "maintenance" | "unknown";

export interface StatusMaintenance {
  startsAt: number;
  endsAt: number;
  reason: string | null;
}

export type IncidentStatus =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved";

export type IncidentImpact = "minor" | "major";

export const INCIDENT_STATUSES: IncidentStatus[] = [
  "investigating",
  "identified",
  "monitoring",
  "resolved",
];

export const INCIDENT_IMPACTS: IncidentImpact[] = ["minor", "major"];

export interface IncidentUpdate {
  id: number;
  status: IncidentStatus;
  body: string;
  createdAt: number;
}

export interface Incident {
  id: number;
  title: string;
  impact: IncidentImpact;
  status: IncidentStatus;
  monitorIds: string[];
  createdAt: number;
  updatedAt: number;
  resolvedAt: number | null;
  updates: IncidentUpdate[];
}

export interface IncidentsResponse {
  days: number;
  incidents: Incident[];
}

export interface StatusMonitor {
  id: string;
  name: string;
  status: MonitorStatus;
  since: number | null;
  latencyMs: number | null;
}

export interface StatusResponse {
  maintenance: StatusMaintenance | null;
  groups: { id: string; monitors: StatusMonitor[] }[];
}

export const MONITOR_NAME_KEYS = {
  app: "statusPage.monitors.app",
  api: "statusPage.monitors.api",
  gateway: "statusPage.monitors.gateway",
  "gateway-websocket": "statusPage.monitors.gatewayWebsocket",
  processes: "statusPage.monitors.processes",
  cdn: "statusPage.monitors.cdn",
  voice: "statusPage.monitors.voice",
  bridge: "statusPage.monitors.bridge",
  updates: "statusPage.monitors.updates",
  git: "statusPage.monitors.git",
  certificates: "statusPage.monitors.certificates",
} as const;

export const monitorNameKey = (monitorId: string) =>
  MONITOR_NAME_KEYS[monitorId as keyof typeof MONITOR_NAME_KEYS] as
    | (typeof MONITOR_NAME_KEYS)[keyof typeof MONITOR_NAME_KEYS]
    | undefined;

const fetchJson = async <ResponseBody>(path: string): Promise<ResponseBody> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(`${STATUS_API_URL}${path}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Status API answered ${response.status}`);
    return (await response.json()) as ResponseBody;
  } finally {
    clearTimeout(timeout);
  }
};

export const useStatus = () =>
  useQuery({
    queryKey: ["status-page", "status"],
    queryFn: () => fetchJson<StatusResponse>("/api/status"),
    refetchInterval: STATUS_REFRESH_MS,
  });

export const useIncidents = () =>
  useQuery({
    queryKey: ["status-page", "incidents"],
    queryFn: () => fetchJson<IncidentsResponse>("/api/incidents"),
    refetchInterval: STATUS_REFRESH_MS,
  });

export const refreshStatusQueries = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: ["status-page"] });
