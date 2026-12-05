import type { Theme as MzTheme } from "@emotion/react";
import type { APITheme, ThemeType } from "@mutualzz/types";
import {
  makeAutoObservable,
  observable,
  type ObservableMap,
  type ObservableSet,
} from "mobx";
import type { AppStore } from "./App.store";
import { Theme } from "./objects/Theme";

import { baseDarkTheme } from "@mutualzz/ui-core";
import { buildBuiltInThemes } from "@mutualzz/themes";

export class ThemeStore {
  readonly themes: ObservableMap<string, Theme>;
  readonly savedIds: ObservableSet<string> = observable.set();

  revision = 0;

  currentType: ThemeType | null = null;

  currentTheme: string | null = null;
  currentIcon: string | null = null;

  constructor(private readonly app: AppStore) {
    this.themes = observable.map(
      buildBuiltInThemes("mobile").map((t) => [t.id, new Theme(this.app, t)]),
    );
    makeAutoObservable(this);
  }

  get saved() {
    return Array.from(this.savedIds)
      .map((id) => this.themes.get(id))
      .filter((theme): theme is Theme => !!theme && !theme.isRemoved);
  }

  isSaved(id: string) {
    return this.savedIds.has(id);
  }

  setSaved(themes: APITheme[]) {
    this.savedIds.clear();
    themes.forEach((theme) => this.addSaved(theme));
  }

  addSaved(theme: APITheme) {
    if (!this.themes.has(theme.id)) this.add(theme);
    this.savedIds.add(theme.id);
  }

  removeSaved(id: string) {
    this.savedIds.delete(id);
  }

  applyRemoteUpdate(theme: APITheme) {
    if (this.themes.has(theme.id)) this.update(theme);
    else this.add(theme);
    this.revision += 1;
  }

  setCurrentTheme(themeId: string | null) {
    this.currentTheme = themeId;
  }

  setCurrentType(type: ThemeType | null) {
    this.currentType = type;
  }

  setCurrentIcon(icon: string | null) {
    this.currentIcon = icon;
  }

  addAll(themes: (APITheme | MzTheme)[]) {
    themes.forEach((theme) => this.add(theme));
  }

  reset() {
    this.themes.forEach((theme) => {
      if (theme.authorId || theme.author || theme.spaceId)
        this.themes.delete(theme.id);
    });
    this.savedIds.clear();
  }

  add(theme: APITheme | MzTheme) {
    const newTheme = new Theme(this.app, theme);
    this.themes.set(theme.id, newTheme);
    return newTheme;
  }

  update(theme: APITheme) {
    return this.themes.get(theme.id)?.update(theme);
  }

  get(id: string) {
    return this.themes.get(id) ?? baseDarkTheme;
  }

  get all() {
    return Array.from(this.themes.values());
  }

  remove(id: string) {
    this.themes.delete(id);

    if (this.currentTheme === id) this.currentTheme = null;
  }
}
