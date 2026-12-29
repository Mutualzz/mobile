import type { Snowflake } from "@mutualzz/types";

const SEARCH_KEYS = [
  "client_id",
  "scope",
  "permissions",
  "space_id",
  "disable_space_select",
] as const;
const KNOWN_SCOPES = ["bot", "applications.commands"];
const ID_REGEX = /^\d{1,20}$/;
const PERMISSIONS_REGEX = /^\d{1,19}$/;

export type BotInviteSearch = Partial<
  Record<(typeof SEARCH_KEYS)[number], string>
>;

export interface BotInvite {
  applicationId: Snowflake;
  permissions: string | null;
  spaceId: Snowflake | null;
  isSpaceFixed: boolean;
}

export const pickBotInviteSearch = (
  search: Record<string, unknown>,
): BotInviteSearch =>
  Object.fromEntries(
    SEARCH_KEYS.flatMap((key) => {
      const value = search[key];
      return typeof value === "string" ? [[key, value]] : [];
    }),
  );

export const readBotInvite = (search: BotInviteSearch): BotInvite | null => {
  const applicationId = search.client_id ?? "";
  if (!ID_REGEX.test(applicationId)) return null;

  const scopes = (search.scope ?? "bot").split(/\s+/).filter(Boolean);
  if (
    !scopes.includes("bot") ||
    scopes.some((scope) => !KNOWN_SCOPES.includes(scope))
  )
    return null;

  const permissions =
    search.permissions ?? (search.scope === undefined ? null : "0");
  if (permissions !== null && !PERMISSIONS_REGEX.test(permissions)) return null;

  const spaceId = search.space_id ?? "";
  if (spaceId && !ID_REGEX.test(spaceId)) return null;

  return {
    applicationId,
    permissions,
    spaceId: spaceId || null,
    isSpaceFixed: !!spaceId && search.disable_space_select === "true",
  };
};
