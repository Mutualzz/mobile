import type { View } from "react-native";

export interface SendFlight {
  kind: "sent" | "received";
  originCenter: number | null;
  recordedAt: number;
}

const FLIGHT_LIFETIME_MS = 1000;
export const FLIGHT_DURATION_MS = 240;

const flights = new Map<string, SendFlight>();
let activeUntil = 0;
let isChatAtBottom = true;

const pruneExpiredFlights = (now: number) => {
  for (const [rowKey, flight] of flights)
    if (now - flight.recordedAt > FLIGHT_LIFETIME_MS) flights.delete(rowKey);
};

const storeFlight = (rowKey: string, flight: SendFlight) => {
  pruneExpiredFlights(flight.recordedAt);
  flights.set(rowKey, flight);
  activeUntil = flight.recordedAt + FLIGHT_LIFETIME_MS;
};

export const recordSendFlight = (rowKey: string, composer: View | null) => {
  const flight: SendFlight = {
    kind: "sent",
    originCenter: null,
    recordedAt: Date.now(),
  };
  storeFlight(rowKey, flight);
  composer?.measureInWindow((_left, top, _width, height) => {
    flight.originCenter = top + height / 2;
  });
};

export const recordIncomingFlight = (rowKey: string) => {
  if (!isChatAtBottom) return;
  storeFlight(rowKey, {
    kind: "received",
    originCenter: null,
    recordedAt: Date.now(),
  });
};

export const hasSendFlight = (rowKey: string) => {
  const flight = flights.get(rowKey);
  return !!flight && Date.now() - flight.recordedAt <= FLIGHT_LIFETIME_MS;
};

export const takeSendFlight = (rowKey: string) => {
  const flight = flights.get(rowKey);
  if (!flight) return null;
  flights.delete(rowKey);
  if (Date.now() - flight.recordedAt > FLIGHT_LIFETIME_MS) return null;
  return flight;
};

export const isSendFlightActive = () => Date.now() < activeUntil;

export const setChatAtBottom = (atBottom: boolean) => {
  isChatAtBottom = atBottom;
};
