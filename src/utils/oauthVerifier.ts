import * as SecureStore from "expo-secure-store";

const STORAGE_KEY = "mutualzz.oauth.verifiers";
const MAX_AGE_MS = 30 * 60_000;

export interface OAuthStart {
  url: string;
  state: string;
  verifier: string;
}

type StoredVerifiers = Record<string, { verifier: string; savedAt: number }>;

const readVerifiers = (): StoredVerifiers => {
  try {
    const stored = JSON.parse(
      SecureStore.getItem(STORAGE_KEY) ?? "{}",
    ) as StoredVerifiers;
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([, entry]) => Date.now() - entry.savedAt < MAX_AGE_MS,
      ),
    );
  } catch {
    return {};
  }
};

const writeVerifiers = (verifiers: StoredVerifiers) =>
  SecureStore.setItem(STORAGE_KEY, JSON.stringify(verifiers));

export const rememberOAuthVerifier = (key: string, verifier: string) =>
  writeVerifiers({
    ...readVerifiers(),
    [key]: { verifier, savedAt: Date.now() },
  });

export const getOAuthVerifier = (key: string): string | undefined =>
  readVerifiers()[key]?.verifier;

export function takeOAuthVerifier(key: string): string | undefined {
  const { [key]: entry, ...remaining } = readVerifiers();
  if (entry) writeVerifiers(remaining);
  return entry?.verifier;
}
