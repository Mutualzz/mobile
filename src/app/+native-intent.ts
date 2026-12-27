import { parseWidgetLink, setPendingWidgetLink } from "@utils/widgetLink";

export function redirectSystemPath({
  path,
  initial,
}: {
  path: string | null;
  initial: boolean;
}) {
  if (!path) return path;

  try {
    const link = parseWidgetLink(path);
    if (!link) return path;
    setPendingWidgetLink(link);
    return initial ? "/" : null;
  } catch {
    return path;
  }
}
