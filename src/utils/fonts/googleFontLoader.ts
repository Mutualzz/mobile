import { getFontByFamily, type CustomFontExt } from "@mutualzz/ui-core";
import { CDNRoutes } from "@mutualzz/types";
import * as Font from "expo-font";
import { Platform } from "react-native";
import { REST } from "@stores/REST.store";

export interface LoadedFontFace {
  weight: number;
  name: string;
}

export type LoadedFont =
  | { kind: "weights"; faces: LoadedFontFace[] }
  | { kind: "single"; name: string };

const NATIVE_WEIGHTS = [400, 500, 600, 700];
const ANDROID_FONT_EXTS: CustomFontExt[] = ["ttf", "otf"];

const requests = new Map<string, Promise<LoadedFont | null>>();

function fontsourceFileUrl(family: string, weight: number) {
  const slug = family.toLowerCase().replace(/\s+/g, "-");
  return `https://cdn.jsdelivr.net/fontsource/fonts/${slug}@latest/latin-${weight}-normal.ttf`;
}

function pickWeights(available: readonly number[]) {
  const supported = NATIVE_WEIGHTS.filter((weight) =>
    available.includes(weight),
  );
  if (supported.length > 0) return supported;
  const closest = [...available].sort(
    (first, second) => Math.abs(first - 400) - Math.abs(second - 400),
  )[0];
  return closest ? [closest] : [];
}

function remember(key: string, request: Promise<LoadedFont | null>) {
  requests.set(key, request);
  void request.then((result) => {
    if (!result) requests.delete(key);
  });
  return request;
}

export function loadGoogleFont(
  family: string | null | undefined,
): Promise<LoadedFont | null> {
  const font = family ? getFontByFamily(family) : undefined;
  if (!font) return Promise.resolve(null);

  const key = `google:${font.family}`;
  const existing = requests.get(key);
  if (existing) return existing;

  const request = Promise.allSettled(
    pickWeights(font.weights).map(async (weight) => {
      const name = `MzFont-${font.family}-${weight}`;
      await Font.loadAsync({ [name]: fontsourceFileUrl(font.family, weight) });
      return { weight, name };
    }),
  ).then((results): LoadedFont | null => {
    const faces = results
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);
    return faces.length > 0 ? { kind: "weights", faces } : null;
  });

  return remember(key, request);
}

export function loadCustomFontById(
  fontId: string,
  cssFamily: string,
): Promise<LoadedFont | null> {
  const key = `custom-id:${fontId}`;
  const existing = requests.get(key);
  if (existing) return existing;

  const request = Font.loadAsync({
    [cssFamily]: REST.makeCDNUrl(CDNRoutes.font(fontId)),
  }).then(
    (): LoadedFont => ({ kind: "single", name: cssFamily }),
    () => null,
  );

  return remember(key, request);
}

export function loadCustomFont(
  userId: string,
  hash: string,
  ext: CustomFontExt = "woff2",
  cssFamily: string,
): Promise<LoadedFont | null> {
  if (Platform.OS === "android" && !ANDROID_FONT_EXTS.includes(ext))
    return Promise.resolve(null);

  const key = `custom:${userId}:${hash}`;
  const existing = requests.get(key);
  if (existing) return existing;

  const request = Font.loadAsync({
    [cssFamily]: REST.makeCDNUrl(CDNRoutes.profileFont(userId, hash, ext)),
  }).then(
    (): LoadedFont => ({ kind: "single", name: cssFamily }),
    () => null,
  );

  return remember(key, request);
}
