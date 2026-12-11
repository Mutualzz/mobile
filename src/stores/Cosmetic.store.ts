import type {
  APICosmetic,
  APIEquippedCosmetics,
  CosmeticKind,
  Snowflake,
} from "@mutualzz/types";
import { observable, runInAction } from "mobx";
import type { AppStore } from "./App.store";

const CACHE_LIFETIME_MS = 10 * 60_000;
const RETRY_AFTER_ERROR_MS = 30_000;
const BATCH_DELAY_MS = 30;
const MAX_BATCH_SIZE = 100;

export const resolveEquippedCosmeticId = (
  kind: CosmeticKind,
  userCosmetics: APIEquippedCosmetics | null | undefined,
  memberCosmetics?: APIEquippedCosmetics | null,
) => {
  if (memberCosmetics && kind in memberCosmetics)
    return memberCosmetics[kind] ?? null;

  return userCosmetics?.[kind] ?? null;
};

export class CosmeticStore {
  private readonly cosmetics = observable.map<Snowflake, APICosmetic | null>();
  private readonly fetchedAt = new Map<Snowflake, number>();
  private readonly pending = new Set<Snowflake>();
  private readonly inFlight = new Set<Snowflake>();
  private batchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly app: AppStore) {}

  get(cosmeticId: Snowflake) {
    this.request(cosmeticId);
    return this.cosmetics.get(cosmeticId) ?? null;
  }

  request(cosmeticId: Snowflake) {
    const fetchedAt = this.fetchedAt.get(cosmeticId);
    if (fetchedAt !== undefined && Date.now() - fetchedAt < CACHE_LIFETIME_MS)
      return;
    if (this.pending.has(cosmeticId) || this.inFlight.has(cosmeticId)) return;

    this.pending.add(cosmeticId);
    this.batchTimer ??= setTimeout(this.flush, BATCH_DELAY_MS);
  }

  upsert(cosmetic: APICosmetic) {
    runInAction(() => {
      this.cosmetics.set(
        cosmetic.id,
        cosmetic.status === "active" ? cosmetic : null,
      );
    });
    this.fetchedAt.set(cosmetic.id, Date.now());
  }

  remove(cosmeticId: Snowflake) {
    runInAction(() => {
      this.cosmetics.set(cosmeticId, null);
    });
    this.fetchedAt.set(cosmeticId, Date.now());
  }

  clear() {
    if (this.batchTimer) clearTimeout(this.batchTimer);
    this.batchTimer = null;
    this.pending.clear();
    this.inFlight.clear();
    this.fetchedAt.clear();
    runInAction(() => {
      this.cosmetics.clear();
    });
  }

  private flush = async () => {
    this.batchTimer = null;

    const cosmeticIds = [...this.pending].slice(0, MAX_BATCH_SIZE);
    for (const cosmeticId of cosmeticIds) {
      this.pending.delete(cosmeticId);
      this.inFlight.add(cosmeticId);
    }

    if (this.pending.size)
      this.batchTimer = setTimeout(this.flush, BATCH_DELAY_MS);

    try {
      const { cosmetics } = await this.app.rest.get<{
        cosmetics: APICosmetic[];
      }>("/cosmetics", { ids: cosmeticIds.join(",") });

      const found = new Map(
        cosmetics.map((cosmetic) => [cosmetic.id, cosmetic]),
      );
      const now = Date.now();

      runInAction(() => {
        for (const cosmeticId of cosmeticIds) {
          this.cosmetics.set(cosmeticId, found.get(cosmeticId) ?? null);
          this.fetchedAt.set(cosmeticId, now);
        }
      });
    } catch {
      const retryAt = Date.now() - CACHE_LIFETIME_MS + RETRY_AFTER_ERROR_MS;
      for (const cosmeticId of cosmeticIds)
        this.fetchedAt.set(cosmeticId, retryAt);
    } finally {
      for (const cosmeticId of cosmeticIds) this.inFlight.delete(cosmeticId);
    }
  };
}
