import { createContext, useContext } from "react";

interface OnboardingContextValue {
  isFirstStep: boolean;
  isLastStep: boolean;
  isMoving: boolean;
  goBack: () => void;
  goNext: () => void;
}

export const OnboardingContext = createContext<OnboardingContextValue | null>(
  null,
);

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context)
    throw new Error("useOnboarding must be used within OnboardingContext");
  return context;
}
