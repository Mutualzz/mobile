import type { PropsWithChildren } from "react";
import type { Edge } from "react-native-safe-area-context";

export type NativeBaselineProps = PropsWithChildren<{
  safeAreaEdges?: Edge[];
}>;
