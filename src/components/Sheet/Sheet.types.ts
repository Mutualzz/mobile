import type { ReactNode, RefObject } from "react";
import type { Text } from "react-native";

export type SheetPageSize = "fit" | "tall" | "large" | "full";

export type SheetPresentation = "sheet" | "cover";

export type SheetPageHeader = "default" | "entity" | "hero" | "none";

export interface SheetPageEntity {
  avatar?: ReactNode;
  name: string;
  nameNode?: ReactNode;
  detail?: string;
  detailNode?: ReactNode;
}

export interface SheetPageOptions {
  key: string;
  title?: string;
  titleNode?: ReactNode;
  subtitle?: string;
  subtitleNode?: ReactNode;
  header?: SheetPageHeader;
  entity?: SheetPageEntity;
  size?: SheetPageSize;
  presentation?: SheetPresentation;
  dismissible?: boolean;
  unsaved?: boolean;
  transparent?: boolean;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
}

export interface SheetApi {
  open: (node: ReactNode, options: SheetPageOptions) => void;
  show: (node: ReactNode, options: SheetPageOptions) => void;
  push: (node: ReactNode, options: SheetPageOptions) => void;
  pop: () => void;
  replace: (node: ReactNode, options: SheetPageOptions) => void;
  close: () => Promise<void>;
  openWhenIdle: (node: ReactNode, options: SheetPageOptions) => void;
  isOpen: (key?: string) => boolean;
  openKeys: () => string[];
}

export interface SheetPageApi {
  push: (node: ReactNode, options: SheetPageOptions) => void;
  stack: (node: ReactNode, options: SheetPageOptions) => void;
  pop: () => void;
  replace: (node: ReactNode, options: SheetPageOptions) => void;
  close: () => Promise<void>;
  closeAll: () => Promise<void>;
  isRoot: boolean;
  depth: number;
  setTitle: (title: string) => void;
  setDismissible: (dismissible: boolean) => void;
  setUnsaved: (unsaved: boolean) => void;
  setTransparent: (transparent: boolean) => void;
  setSize: (size: SheetPageSize) => void;
}

export interface SheetPageScope extends Omit<SheetPageApi, "closeAll"> {
  options: SheetPageOptions;
  flowUnsaved: boolean;
  titleRef: RefObject<Text | null> | null;
}

export interface SheetPageEntry {
  instanceId: number;
  node: ReactNode;
  options: SheetPageOptions;
}

export type SheetTransitionKind = "push" | "pop" | "fade";

export interface SheetTransition {
  id: number;
  kind: SheetTransitionKind;
  incomingId: number;
  outgoingId: number;
  outgoing: SheetPageEntry | null;
}
