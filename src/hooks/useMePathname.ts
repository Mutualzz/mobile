import { usePathname } from "expo-router";
import { useRef } from "react";

export function useMePathname() {
  const pathname = usePathname();
  const lastMePathnameRef = useRef(pathname);
  if (pathname.startsWith("/@me")) lastMePathnameRef.current = pathname;
  return lastMePathnameRef.current;
}
