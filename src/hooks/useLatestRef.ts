import { useLayoutEffect, useRef } from "react";

export const useLatestRef = <Value>(value: Value) => {
  const latestRef = useRef(value);

  useLayoutEffect(() => {
    latestRef.current = value;
  });

  return latestRef;
};
