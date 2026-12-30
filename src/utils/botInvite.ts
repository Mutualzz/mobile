import { ApplicationIntegrationType, type Snowflake } from "@mutualzz/types";

const SEARCH_KEYS = [
  "client_id",
  "scope",
  "permissions",
  "space_id",
  "disable_space_select",
  "integration_type",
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
  integrationType: ApplicationIntegrationType | null;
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

const INTEGRATION_TYPES: Record<string, ApplicationIntegrationType> = {
  [ApplicationIntegrationType.SpaceInstall]:
    ApplicationIntegrationType.SpaceInstall,
  [ApplicationIntegrationType.UserInstall]:
    ApplicationIntegrationType.UserInstall,
};

export const readBotInvite = (search: BotInviteSearch): BotInvite | null => {
  const applicationId = search.client_id ?? "";
  if (!ID_REGEX.test(applicationId)) return null;

  const integrationType =
    search.integration_type === undefined
      ? null
      : INTEGRATION_TYPES[search.integration_type];
  if (integrationType === undefined) return null;

  const scopes = (search.scope ?? "bot").split(/\s+/).filter(Boolean);
  if (
    (!scopes.includes("bot") &&
      (integrationType !== ApplicationIntegrationType.UserInstall ||
        scopes.length === 0)) ||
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
    integrationType,
  };
};
