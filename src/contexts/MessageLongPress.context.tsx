import { createContext, useContext } from "react";

export const MESSAGE_LONG_PRESS_DELAY = 350;

const MessageLongPressContext = createContext<(() => void) | undefined>(
  undefined,
);

export const MessageLongPressProvider = MessageLongPressContext.Provider;

export function useMessageLongPress() {
  return useContext(MessageLongPressContext);
}
