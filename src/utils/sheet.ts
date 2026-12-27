import { useEffect, useState } from "react";
import { Keyboard, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SHEET_TOP_CLEARANCE = 56;

export function useSheetMaxHeight(ratio = 0.9) {
  const { height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const adjustedRatio = Math.min(
    0.95,
    ratio + Math.max(0, fontScale - 1) * 0.04,
  );
  const available = height - insets.top - SHEET_TOP_CLEARANCE;
  return Math.round(Math.min(height * adjustedRatio, available));
}

export function useSheetKeyboardHeight() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const isIos = Platform.OS === "ios";
    const showSubscription = Keyboard.addListener(
      isIos ? "keyboardWillShow" : "keyboardDidShow",
      (event) => setKeyboardHeight(event.endCoordinates.height),
    );
    const hideSubscription = Keyboard.addListener(
      isIos ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardHeight(0),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return keyboardHeight;
}

export function useSheetKeyboardRoom() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useSheetKeyboardHeight();
  if (keyboardHeight <= 0) return Number.POSITIVE_INFINITY;
  return Math.round(height - insets.top - SHEET_TOP_CLEARANCE - keyboardHeight);
}
