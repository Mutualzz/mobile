import { BitField, type UserFlags, userFlags } from "@mutualzz/bitfield";

interface FlaggedUser {
  flags?: BitField<UserFlags> | bigint | string | number | null;
}

export const isBotUser = (user?: FlaggedUser | null) => {
  const flags = user?.flags;
  if (flags === undefined || flags === null) return false;
  if (flags instanceof BitField) return flags.has("Bot");
  return BitField.fromString(userFlags, String(flags)).has("Bot");
};
