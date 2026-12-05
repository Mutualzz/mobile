import {
  baseDarkTheme,
  baseLightTheme,
  createColor,
  extractColors,
  isValidGradient,
  type ColorLike,
  type ThemeWallpaper,
  type TypographyLevel,
  type TypographyLevelObj,
} from "@mutualzz/ui-core";
import type { APITheme } from "@mutualzz/types";
import { makeAutoObservable, observable } from "mobx";
import { Theme } from "@stores/objects/Theme";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import {
  baseTypographyLevels,
  typographyGroups,
  type TypographyGroup,
} from "@components/UserSettings/ThemeCreator/typographyGroups";
import { Appearance } from "react-native";

type ApiErrors = Record<string, string>;

const HISTORY_LIMIT = 100;
const HISTORY_COALESCE_MS = 400;

export type ThemeCreatorLoadedType = "default" | "draft" | "custom" | "library";

export type ThemeCreatorStartPage = "library";

export type ThemeColorKey = Exclude<keyof APITheme["colors"], "common">;
export type ThemeCommonColorKey = keyof APITheme["colors"]["common"];
export type ThemeTextColorKey = keyof APITheme["typography"]["colors"];

export interface PendingBackgroundFile {
  uri: string;
  name: string;
  type: string;
}

export class ThemeCreatorStore {
  baseline = "";
  values: APITheme;
  loadedType: ThemeCreatorLoadedType = "default";
  startPage: ThemeCreatorStartPage | null = null;
  errors: ApiErrors = {};
  submitError: string | null = null;
  spaceId: string | null = null;
  pendingBackgroundFile: PendingBackgroundFile | null = null;
  pendingBackgroundPreviewUrl: string | null = null;
  clearBackgroundImage = false;
  past: APITheme[] = [];
  future: APITheme[] = [];
  lastChangeAt = 0;
  private readonly prefersDark: boolean;

  constructor() {
    this.prefersDark = Appearance.getColorScheme() === "dark";
    this.values = this.baseValues();
    this.baseline = JSON.stringify(this.values);

    makeAutoObservable(
      this,
      {
        past: observable.ref,
        future: observable.ref,
        lastChangeAt: false,
      },
      {
        autoBind: true,
      },
    );
  }

  private baseValues() {
    const base = this.prefersDark ? baseDarkTheme : baseLightTheme;

    return Theme.serialize({
      ...base,
      id: "",
      name: "",
      description: "",
    });
  }

  get nameEmpty() {
    return this.values.name.trim() === "";
  }

  get isDirty() {
    return (
      JSON.stringify(this.values) !== this.baseline ||
      !!this.pendingBackgroundFile ||
      this.clearBackgroundImage
    );
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get previewBackgroundImageUrl() {
    if (this.clearBackgroundImage) return null;
    if (this.pendingBackgroundPreviewUrl)
      return this.pendingBackgroundPreviewUrl;
    if (this.values.id) {
      return Theme.resolveBackgroundImageUrl(
        this.values.id,
        this.values.backgroundImage,
      );
    }
    return null;
  }

  buildPreviewEmotion() {
    let previewThemeValues = this.values;

    if (this.values.adaptive) {
      previewThemeValues = Theme.serialize(
        applyAdaptiveThemeValues(this.values),
      );
    }

    const emotion = Theme.toEmotion(previewThemeValues);
    const backgroundImageUrl = this.clearBackgroundImage
      ? null
      : (this.pendingBackgroundPreviewUrl ?? emotion.backgroundImageUrl);

    return {
      ...emotion,
      backgroundImage: this.clearBackgroundImage
        ? null
        : emotion.backgroundImage,
      backgroundImageUrl,
    };
  }

  setErrors(errors: ApiErrors) {
    this.errors = errors;
  }

  setSubmitError(message: string | null) {
    this.submitError = message;
  }

  setValues(newValues: Partial<APITheme>) {
    this.recordHistory();
    this.values = Theme.serialize({ ...this.values, ...newValues });

    if (this.loadedType === "default") this.loadedType = "custom";
    this.errors = {};
    this.submitError = null;
  }

  private recordHistory() {
    const now = Date.now();
    if (now - this.lastChangeAt >= HISTORY_COALESCE_MS) {
      this.past = [...this.past, this.values].slice(-HISTORY_LIMIT);
    }
    this.future = [];
    this.lastChangeAt = now;
  }

  undo() {
    const previousValues = this.past.at(-1);
    if (!previousValues) return;
    this.past = this.past.slice(0, -1);
    this.future = [this.values, ...this.future];
    this.restoreValues(previousValues);
  }

  redo() {
    const [nextValues, ...remainingFuture] = this.future;
    if (!nextValues) return;
    this.future = remainingFuture;
    this.past = [...this.past, this.values];
    this.restoreValues(nextValues);
  }

  private restoreValues(restoredValues: APITheme) {
    this.values = restoredValues;
    this.lastChangeAt = 0;
    this.errors = {};
    this.submitError = null;
  }

  clearHistory() {
    this.past = [];
    this.future = [];
    this.lastChangeAt = 0;
  }

  setColor(key: ThemeColorKey, color: ColorLike) {
    this.setValues({ colors: { ...this.values.colors, [key]: color } });
  }

  setCommonColor(key: ThemeCommonColorKey, color: ColorLike) {
    this.setValues({
      colors: {
        ...this.values.colors,
        common: { ...this.values.colors.common, [key]: color },
      },
    });
  }

  setTextColor(key: ThemeTextColorKey, color: ColorLike) {
    this.setValues({
      typography: {
        ...this.values.typography,
        colors: { ...this.values.typography.colors, [key]: color },
      },
    });
  }

  setFontFamily(family: string | null | undefined) {
    if (!family) return;
    this.setValues({
      typography: { ...this.values.typography, fontFamily: family },
    });
  }

  setWallpaperValue(key: keyof ThemeWallpaper, value: number) {
    this.setValues({ wallpaper: { ...this.values.wallpaper, [key]: value } });
  }

  resetWallpaperValue(key: keyof ThemeWallpaper) {
    const remainingValues = { ...this.values.wallpaper };
    delete remainingValues[key];
    this.setValues({
      wallpaper:
        Object.keys(remainingValues).length > 0 ? remainingValues : null,
    });
  }

  setTextScale(group: TypographyGroup, scalePercent: number) {
    const levels: Partial<Record<TypographyLevel, TypographyLevelObj>> = {
      ...this.values.typography.levels,
    };
    for (const level of typographyGroups[group]) {
      levels[level] = {
        ...baseTypographyLevels[level],
        ...levels[level],
        fontSize: Math.round(
          (baseTypographyLevels[level].fontSize * scalePercent) / 100,
        ),
      };
    }
    this.setValues({
      typography: {
        ...this.values.typography,
        levels: levels as APITheme["typography"]["levels"],
      },
    });
  }

  setBackground(color: ColorLike) {
    const gradientStops = isValidGradient(color)
      ? (extractColors(color) ?? [])
      : [];
    const isGradient = gradientStops.length > 0;
    const isDark = createColor(gradientStops[0] ?? color).isDark();

    this.setValues({
      type: isDark ? "dark" : "light",
      style: isGradient ? "gradient" : "normal",
      colors: { ...this.values.colors, background: color },
    });
  }

  resetToBaseTheme() {
    this.clearHistory();
    this.values = this.baseValues();
    this.loadedType = "default";
    this.errors = {};
    this.submitError = null;
    this.clearPendingBackground();
    this.markSaved();
  }

  loadValues(theme: APITheme) {
    this.clearPendingBackground();
    this.clearHistory();
    this.errors = {};
    this.submitError = null;
    if (this.loadedType === "default") {
      this.values = Theme.serialize({
        ...this.values,
        ...theme,
        id: "",
        name: "",
        description: "",
      });
    } else {
      this.values = Theme.serialize(theme);
    }
    this.markSaved();
  }

  setStartPage(page: ThemeCreatorStartPage | null) {
    this.startPage = page;
  }

  takeStartPage() {
    const page = this.startPage;
    this.startPage = null;
    return page;
  }

  setLoadedType(type: ThemeCreatorLoadedType) {
    this.loadedType = type;
  }

  markSaved() {
    this.baseline = JSON.stringify(this.values);
  }

  openTheme(theme: APITheme, source: ThemeCreatorLoadedType) {
    this.loadedType = source;
    this.loadValues(theme);
  }

  setSpaceId(spaceId: string | null) {
    if (this.spaceId === spaceId) return;
    this.spaceId = spaceId;
    this.resetToBaseTheme();
  }

  setPendingBackgroundFile(file: PendingBackgroundFile | null) {
    this.pendingBackgroundFile = file;
    this.pendingBackgroundPreviewUrl = file?.uri ?? null;
    this.clearBackgroundImage = false;
  }

  markClearBackgroundImage() {
    this.pendingBackgroundFile = null;
    this.pendingBackgroundPreviewUrl = null;
    this.clearBackgroundImage = true;
  }

  clearPendingBackground() {
    this.pendingBackgroundFile = null;
    this.pendingBackgroundPreviewUrl = null;
    this.clearBackgroundImage = false;
  }
}
