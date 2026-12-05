import { createContext, useContext } from "react";
import type { SharedValue } from "react-native-reanimated";

export interface ChatChromeContextValue {
  hubVisibility: SharedValue<number>;
  registerChatDriver: () => () => void;
}

const ChatChromeContext = createContext<ChatChromeContextValue | null>(null);

export function useChatChrome() {
  return useContext(ChatChromeContext);
}

export { ChatChromeContext };
