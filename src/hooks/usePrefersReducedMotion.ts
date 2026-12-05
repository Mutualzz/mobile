import { useAppStore } from "@hooks/useStores";
import { useReducedMotion } from "react-native-reanimated";

export function usePrefersReducedMotion() {
  const app = useAppStore();
  const systemReducedMotion = useReducedMotion();
  return Boolean(app.settings?.reducedMotion) || systemReducedMotion;
}
