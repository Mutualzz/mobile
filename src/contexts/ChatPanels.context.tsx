import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactElement,
  type RefObject,
} from "react";
import type { View } from "react-native";
import {
  Gesture,
  GestureDetector,
  type GestureType,
} from "react-native-gesture-handler";
import type { ChatPanelScope } from "@stores/App.store";

export interface ChatPanelsContextValue {
  scope: ChatPanelScope;
  panGestureRef: RefObject<GestureType | undefined>;
  registerBackOverride: (handler: () => void) => () => void;
  registerHeaderButton: (node: View | null) => void;
  registerPanelFocusTarget: (node: View | null) => void;
  registerMembersButton: (node: View | null) => void;
  registerMembersFocusTarget: (node: View | null) => void;
  showChat: () => void;
}

const ChatPanelsContext = createContext<ChatPanelsContextValue | null>(null);

export function useChatPanels() {
  return useContext(ChatPanelsContext);
}

export function useChatPanelFocusTarget() {
  return useContext(ChatPanelsContext)?.registerPanelFocusTarget;
}

export function useChatMembersFocusTarget() {
  return useContext(ChatPanelsContext)?.registerMembersFocusTarget;
}

export function useChatBackOverride(handler: () => void) {
  const chatPanels = useContext(ChatPanelsContext);

  useEffect(
    () => chatPanels?.registerBackOverride(handler),
    [chatPanels, handler],
  );
}

interface ChatPanelsGestureBlockerProps {
  children: ReactElement;
}

export function ChatPanelsGestureBlocker({
  children,
}: ChatPanelsGestureBlockerProps) {
  const chatPanels = useContext(ChatPanelsContext);
  const panGestureRef = chatPanels?.panGestureRef;

  const blockerGesture = useMemo(
    () =>
      panGestureRef
        ? Gesture.Native().blocksExternalGesture(panGestureRef)
        : null,
    [panGestureRef],
  );

  if (!blockerGesture) return children;

  return <GestureDetector gesture={blockerGesture}>{children}</GestureDetector>;
}

export { ChatPanelsContext };
