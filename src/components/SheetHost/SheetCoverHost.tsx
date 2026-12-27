import { PortalHost } from "@rn-primitives/portal";
import { StyleSheet, View } from "react-native";

export const SHEET_COVER_HOST = "sheet-cover";

export const SheetCoverHost = () => (
  <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <PortalHost name={SHEET_COVER_HOST} />
  </View>
);
