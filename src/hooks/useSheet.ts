import type { SheetPageApi } from "@components/Sheet/Sheet.types";
import { SheetContext, SheetPageContext } from "@contexts/Sheet.context";
import { useContext, useMemo } from "react";

export function useSheet() {
  return useContext(SheetContext);
}

export function useSheetPageScope() {
  return useContext(SheetPageContext);
}

export function useSheetPage(): SheetPageApi {
  const sheet = useContext(SheetContext);
  const scope = useContext(SheetPageContext);

  return useMemo<SheetPageApi>(() => {
    if (scope) {
      return {
        push: scope.push,
        stack: scope.stack,
        pop: scope.pop,
        replace: scope.replace,
        close: scope.close,
        closeAll: sheet.close,
        isRoot: scope.isRoot,
        depth: scope.depth,
        setTitle: scope.setTitle,
        setDismissible: scope.setDismissible,
        setUnsaved: scope.setUnsaved,
        setTransparent: scope.setTransparent,
        setSize: scope.setSize,
      };
    }

    return {
      push: sheet.show,
      stack: sheet.show,
      pop: sheet.pop,
      replace: sheet.replace,
      close: sheet.close,
      closeAll: sheet.close,
      isRoot: true,
      depth: 1,
      setTitle: () => {
        return;
      },
      setDismissible: () => {
        return;
      },
      setUnsaved: () => {
        return;
      },
      setTransparent: () => {
        return;
      },
      setSize: () => {
        return;
      },
    };
  }, [scope, sheet]);
}
