import {
  getCustomFontCssFamily,
  getCustomFontIdCssFamily,
  parseCustomFontId,
  parseCustomFontRef,
  parseFontFamily,
} from "@mutualzz/ui-core";
import type { NativeFontResolver } from "@mutualzz/ui-native";
import {
  loadCustomFont,
  loadCustomFontById,
  loadGoogleFont,
  type LoadedFont,
} from "@utils/fonts/googleFontLoader";
import type { TextStyle } from "react-native";

export async function loadAppFont(
  family: string | null | undefined,
  ownerUserId?: string | null,
): Promise<LoadedFont | null> {
  if (!family) return null;

  const customFontId = parseCustomFontId(family);
  if (customFontId) {
    return loadCustomFontById(
      customFontId,
      getCustomFontIdCssFamily(customFontId),
    );
  }

  const customFont = parseCustomFontRef(family);
  if (customFont) {
    if (!ownerUserId) return null;
    return loadCustomFont(
      ownerUserId,
      customFont.hash,
      customFont.ext,
      getCustomFontCssFamily(customFont.hash),
    );
  }

  const parsed = parseFontFamily(family);
  return loadGoogleFont(parsed?.type === "web" ? parsed.family : family);
}

function toNumericWeight(fontWeight: TextStyle["fontWeight"]) {
  if (fontWeight == null || fontWeight === "normal") return 400;
  if (fontWeight === "bold") return 700;
  const numeric = Number(fontWeight);
  return Number.isFinite(numeric) ? numeric : 400;
}

export function createFontResolver(font: LoadedFont): NativeFontResolver {
  if (font.kind === "single") return () => ({ fontFamily: font.name });

  return (fontWeight) => {
    const target = toNumericWeight(fontWeight);
    const face = font.faces.reduce((best, candidate) =>
      Math.abs(candidate.weight - target) < Math.abs(best.weight - target)
        ? candidate
        : best,
    );
    return { fontFamily: face.name, fontWeight: "normal" };
  };
}
