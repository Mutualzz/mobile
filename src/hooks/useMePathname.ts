import { usePathname } from "expo-router";
import { useState } from "react";

export function useMePathname() {
  const pathname = usePathname();
  const [lastMePathname, setLastMePathname] = useState(pathname);

  if (!pathname.startsWith("/@me")) return lastMePathname;
  if (pathname !== lastMePathname) setLastMePathname(pathname);
  return pathname;
}
