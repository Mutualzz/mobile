import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, CosmeticKind, Snowflake } from "@mutualzz/types";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { toJS } from "mobx";

export const plainCosmeticSpec = (spec: APICosmeticSpec | null | undefined) =>
  spec ? toJS(spec) : spec;

export const useEquippedCosmeticSpec = (
  kind: CosmeticKind,
  userId: Snowflake | null | undefined,
  member?: SpaceMember | null,
  specOverride?: APICosmeticSpec | null,
) => {
  const app = useAppStore();

  if (specOverride !== undefined) return plainCosmeticSpec(specOverride);
  if (!userId) return null;

  const cosmeticId = resolveEquippedCosmeticId(
    kind,
    app.users.get(userId)?.equippedCosmetics,
    member?.equippedCosmetics,
  );
  return cosmeticId
    ? (plainCosmeticSpec(app.cosmetics.get(cosmeticId)?.spec) ?? null)
    : null;
};
