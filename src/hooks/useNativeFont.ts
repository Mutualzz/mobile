import type { NativeFontResolver } from "@mutualzz/ui-native";
import { createFontResolver, loadAppFont } from "@utils/fonts/appFontLoader";
import { useEffect, useState } from "react";

export function useNativeFontState(
  family: string | null | undefined,
  ownerUserId?: string | null,
) {
  const [loaded, setLoaded] = useState<{
    key: string;
    resolver: NativeFontResolver | null;
  } | null>(null);
  const key = family ? `${ownerUserId ?? ""}:${family}` : null;

  useEffect(() => {
    if (!family || !key) return;

    let cancelled = false;
    void loadAppFont(family, ownerUserId)
      .then((font) => {
        if (cancelled) return;
        setLoaded({ key, resolver: font ? createFontResolver(font) : null });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, resolver: null });
      });

    return () => {
      cancelled = true;
    };
  }, [family, key, ownerUserId]);

  const settled = !!loaded && loaded.key === key;
  return {
    resolver: settled ? loaded.resolver : null,
    pending: !!key && !settled,
  };
}

export function useNativeFont(
  family: string | null | undefined,
  ownerUserId?: string | null,
) {
  return useNativeFontState(family, ownerUserId).resolver;
}
