import type { APIRole, APIRoleStyle, DisplayNameEffect } from "@mutualzz/types";
import type { Role } from "@stores/objects/Role";

export type RoleEditable = Pick<
  APIRole,
  "name" | "color" | "allow" | "hoist" | "mentionable"
> & {
  gradient: string | null;
  effect: DisplayNameEffect | null;
  effectColor: string | null;
  overrideMemberStyle: boolean;
};

export type ChangeRoleEditable = (changes: Partial<RoleEditable>) => void;

const STYLE_KEYS = [
  "gradient",
  "effect",
  "effectColor",
  "overrideMemberStyle",
] as const;

export const pickEditable = (role: Role): RoleEditable => {
  const json = role.toJSON();

  return {
    name: json.name,
    color: json.color ?? "#ffffff",
    allow: BigInt(json.allow ?? 0n),
    hoist: json.hoist,
    mentionable: json.mentionable,
    gradient: role.style?.gradient ?? null,
    effect: role.style?.effect ?? null,
    effectColor: role.style?.effectColor ?? null,
    overrideMemberStyle: !!role.style?.override,
  };
};

export const toRoleUpdateBody = (
  changes: Partial<RoleEditable>,
  draft: RoleEditable,
) => {
  const rest = Object.fromEntries(
    Object.entries(changes).filter(
      ([key]) => !(STYLE_KEYS as readonly string[]).includes(key),
    ),
  );
  const styleChanged = STYLE_KEYS.some((key) => key in changes);
  if (!styleChanged) return rest;

  const style: APIRoleStyle = {
    gradient: draft.gradient,
    effect: draft.effect,
    effectColor: draft.effectColor,
    override: draft.overrideMemberStyle,
  };
  const hasStyle = Object.values(style).some(Boolean);

  return { ...rest, style: hasStyle ? style : null };
};
