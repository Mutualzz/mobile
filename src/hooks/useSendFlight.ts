import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { MessageLike } from "@stores/objects/Message";
import {
  FLIGHT_DURATION_MS,
  hasSendFlight,
  type SendFlight,
  takeSendFlight,
} from "@utils/sendFlight";
import { useCallback, useLayoutEffect, useRef } from "react";
import type { View } from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const FLIGHT_EASING = Easing.out(Easing.poly(4));

const flightKeysFor = (message: MessageLike) => {
  const nonce = "nonce" in message ? message.nonce : null;
  return nonce ? [String(message.id), String(nonce)] : [String(message.id)];
};

const takeFlightFor = (message: MessageLike) => {
  for (const rowKey of flightKeysFor(message)) {
    const flight = takeSendFlight(rowKey);
    if (flight) return flight;
  }
  return null;
};

export const useSendFlight = (message: MessageLike) => {
  const reducedMotion = usePrefersReducedMotion();
  const rowRef = useRef<View>(null);
  const textRef = useRef<View>(null);
  const pendingFlightRef = useRef<SendFlight | null>(null);
  const startsHiddenRef = useRef<boolean | null>(null);
  if (startsHiddenRef.current === null)
    startsHiddenRef.current =
      !reducedMotion && flightKeysFor(message).some(hasSendFlight);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(startsHiddenRef.current ? 0 : 1);

  useLayoutEffect(() => {
    const flight = takeFlightFor(message);
    pendingFlightRef.current = reducedMotion ? null : flight;
    translateY.set(0);
    opacity.set(pendingFlightRef.current ? 0 : 1);
  }, [message.id]);

  const handleLayout = useCallback(() => {
    const flight = pendingFlightRef.current;
    if (!flight) return;
    pendingFlightRef.current = null;
    const timing = { duration: FLIGHT_DURATION_MS, easing: FLIGHT_EASING };

    if (flight.kind === "received" || flight.originCenter === null) {
      opacity.set(withTiming(1, timing));
      return;
    }

    const originCenter = flight.originCenter;
    const target = textRef.current ?? rowRef.current;
    if (!target) {
      opacity.set(1);
      return;
    }
    target.measureInWindow((_left, top, _width, height) => {
      translateY.set(originCenter - (top + height / 2));
      opacity.set(1);
      translateY.set(withTiming(0, timing));
    });
  }, [opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  return { rowRef, textRef, handleLayout, animatedStyle };
};
