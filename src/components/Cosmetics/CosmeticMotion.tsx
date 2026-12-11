import { useAppStore } from "@hooks/useStores";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { createContext, type ReactNode, useContext, useState } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

const CosmeticPressContext = createContext(false);

export const CosmeticPressProvider = ({
  pressed,
  children,
}: {
  pressed: boolean;
  children: ReactNode;
}) => {
  const parentPressed = useContext(CosmeticPressContext);

  return (
    <CosmeticPressContext.Provider value={parentPressed || pressed}>
      {children}
    </CosmeticPressContext.Provider>
  );
};

export const useCosmeticPressHandlers = () => {
  const [pressed, setPressed] = useState(false);

  return {
    pressed,
    handlers: {
      onTouchStart: () => setPressed(true),
      onTouchEnd: () => setPressed(false),
      onTouchCancel: () => setPressed(false),
    },
  };
};

export const CosmeticPressScope = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) => {
  const { pressed, handlers } = useCosmeticPressHandlers();

  return (
    <View style={style} {...handlers}>
      <CosmeticPressProvider pressed={pressed}>
        {children}
      </CosmeticPressProvider>
    </View>
  );
};

export const useCosmeticPressed = () => useContext(CosmeticPressContext);

export const useCosmeticMotionAllowed = () => {
  const app = useAppStore();
  const reducedMotion = usePrefersReducedMotion();
  return !reducedMotion && app.settings?.cosmeticAnimation !== "never";
};

export const useCosmeticAnimate = () => {
  const app = useAppStore();
  const motionAllowed = useCosmeticMotionAllowed();
  const pressed = useContext(CosmeticPressContext);

  if (!motionAllowed) return false;
  return app.settings?.cosmeticAnimation !== "hover" || pressed;
};
