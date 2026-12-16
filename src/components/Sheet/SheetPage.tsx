import {
  SHEET_LEAVE_CONFIRM_OPTIONS,
  SheetLeaveConfirmPage,
} from "@components/Sheet/SheetLeaveConfirmPage";
import { SheetHeader } from "@components/Sheet/SheetHeader";
import { useSheetPageScope } from "@hooks/useSheet";
import { GestureLockProvider, useGestureLockState } from "@mutualzz/ui-native";
import { useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SheetPageProps {
  children?: ReactNode;
  footer?: ReactNode;
  banner?: ReactNode;
  scrollable?: boolean;
}

export function SheetPage({
  children,
  footer,
  banner,
  scrollable = true,
}: SheetPageProps) {
  const scope = useSheetPageScope();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const gestureLock = useGestureLockState();
  const options = scope?.options;
  const header = options?.header ?? "default";
  const tall = options?.size === "tall" || options?.size === "large";
  const locked = options?.dismissible === false;
  const bottomInset = Platform.OS === "ios" ? insets.bottom : 0;
  const bottomPadding = 16 + bottomInset;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextScrolled = event.nativeEvent.contentOffset.y > 0;
    if (nextScrolled !== scrolled) setScrolled(nextScrolled);
  };

  const guardLeave = (guarded: boolean, leave: () => void) => {
    if (!guarded || !scope) {
      leave();
      return;
    }
    scope.push(
      <SheetLeaveConfirmPage onLeave={leave} />,
      SHEET_LEAVE_CONFIRM_OPTIONS,
    );
  };
  const pop = () => guardLeave(options?.unsaved === true, () => scope?.pop());
  const close = () =>
    guardLeave(scope?.flowUnsaved === true, () => {
      void scope?.close();
    });

  return (
    <GestureLockProvider setLock={gestureLock.setLock}>
      <View style={[styles.page, tall ? styles.tallPage : null]}>
        {header === "default" || header === "entity" ? (
          <SheetHeader
            variant={header}
            title={options?.title}
            titleNode={options?.titleNode}
            subtitle={options?.subtitle}
            subtitleNode={options?.subtitleNode}
            entity={options?.entity}
            headerLeft={options?.headerLeft}
            headerRight={options?.headerRight}
            depth={scope?.depth ?? 1}
            showDivider={scrolled}
            titleRef={scope?.titleRef}
            locked={locked}
            onBack={pop}
            onClose={close}
          />
        ) : null}
        {scrollable ? null : (
          <View
            style={[
              styles.body,
              tall ? styles.tallBody : null,
              { paddingBottom: footer ? 0 : bottomPadding },
            ]}
          >
            {banner}
            {children}
          </View>
        )}
        {scrollable ? (
          <ScrollView
            style={[styles.body, tall ? styles.tallBody : null]}
            contentContainerStyle={{
              paddingBottom: footer ? 0 : bottomPadding,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
            nestedScrollEnabled
            scrollEnabled={!gestureLock.locked}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {banner}
            <View
              style={[
                styles.content,
                { paddingTop: header === "none" ? 16 : 4 },
              ]}
            >
              {children}
            </View>
          </ScrollView>
        ) : null}
        {footer ? (
          <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
            {footer}
          </View>
        ) : null}
        {header === "hero" ? (
          <SheetHeader
            variant="hero"
            headerRight={options?.headerRight}
            depth={scope?.depth ?? 1}
            locked={locked}
            onBack={pop}
            onClose={close}
          />
        ) : null}
      </View>
    </GestureLockProvider>
  );
}

const styles = StyleSheet.create({
  page: {
    width: "100%",
    flexShrink: 1,
  },
  tallPage: {
    flexGrow: 1,
  },
  body: {
    flexShrink: 1,
  },
  tallBody: {
    flexGrow: 1,
  },
  content: {
    paddingHorizontal: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
});
