import { useChatChrome } from "@contexts/ChatChrome.context";
import { useAppStore } from "@hooks/useStores";
import { useNavigation } from "expo-router";
import type {
  NavigationProp,
  NavigationState,
  ParamListBase,
} from "expo-router/react-navigation";
import { useEffect } from "react";
import { useTransitionProgress } from "react-native-screens";

type SwipeBackNavigation = NavigationProp<
  ParamListBase,
  string,
  undefined,
  NavigationState,
  object,
  { gestureCancel: { data: undefined } }
>;

export function useSwipeBackChrome() {
  const app = useAppStore();
  const navigation = useNavigation<SwipeBackNavigation>();
  const chatChrome = useChatChrome();
  const swipeVisibility = chatChrome?.swipeVisibility;
  const { progress, closing, goingForward } = useTransitionProgress();

  useEffect(() => {
    if (!swipeVisibility) return;

    let isClosing = false;
    let isGoingForward = false;

    const revealsChannelList = () => {
      const state = navigation.getState();
      return (
        state?.routes[state.index - 1]?.name === "(drawer)" &&
        app.chatPanels.spaces === "channels"
      );
    };

    const release = () => {
      swipeVisibility.value = null;
    };

    const closingListener = closing.addListener(({ value }) => {
      isClosing = value === 1;
      if (!isClosing) release();
    });
    const goingForwardListener = goingForward.addListener(({ value }) => {
      isGoingForward = value === 1;
      if (isGoingForward) release();
    });
    const progressListener = progress.addListener(({ value }) => {
      if (!isClosing || isGoingForward || !navigation.isFocused()) return;
      if (!revealsChannelList()) return;
      swipeVisibility.value = value;
    });
    const unsubscribeGestureCancel = navigation.addListener(
      "gestureCancel",
      () => {
        isClosing = false;
        release();
      },
    );

    return () => {
      closing.removeListener(closingListener);
      goingForward.removeListener(goingForwardListener);
      progress.removeListener(progressListener);
      unsubscribeGestureCancel();
      release();
    };
  }, [app, navigation, swipeVisibility, progress, closing, goingForward]);
}
