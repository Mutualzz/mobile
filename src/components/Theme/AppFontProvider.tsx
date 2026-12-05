import { useNativeFont } from "@hooks/useNativeFont";
import { useAppStore } from "@hooks/useStores";
import { extractPrimaryFontFamily } from "@mutualzz/ui-core";
import {
  NativeFontProvider,
  useNativeFontResolver,
  useTheme,
} from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren } from "react";

export const AppFontProvider = observer(({ children }: PropsWithChildren) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const sourceTheme = app.themes.all.find(
    (candidate) => candidate.id === theme.id,
  );
  const family =
    extractPrimaryFontFamily(sourceTheme?.typography?.fontFamily) ??
    extractPrimaryFontFamily(theme.typography.fontFamily);
  const resolver = useNativeFont(family, sourceTheme?.authorId);

  return <NativeFontProvider value={resolver}>{children}</NativeFontProvider>;
});

interface ScopedFontProps extends PropsWithChildren {
  family: string | null | undefined;
  ownerUserId?: string | null;
}

export const ScopedFont = ({
  family,
  ownerUserId,
  children,
}: ScopedFontProps) => {
  const parentResolver = useNativeFontResolver();
  const resolver = useNativeFont(family, ownerUserId);
  return (
    <NativeFontProvider value={resolver ?? parentResolver}>
      {children}
    </NativeFontProvider>
  );
};
