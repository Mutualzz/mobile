import { useNativeFont } from "@hooks/useNativeFont";
import { isCustomFontRef, parseCustomFontHash } from "@mutualzz/ui-core";

export function useGoogleFont(
  family: string | null | undefined,
  ownerUserId?: string | null,
) {
  const resolver = useNativeFont(family, ownerUserId);
  const fontStyle = resolver?.(400) ?? null;

  return {
    ready: !family || !!resolver,
    fontFamily: fontStyle?.fontFamily,
    fontStyle,
    isCustom: isCustomFontRef(family ?? ""),
    customHash: parseCustomFontHash(family),
  };
}
