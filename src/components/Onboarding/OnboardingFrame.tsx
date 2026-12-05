import { KeyboardForm } from "@components/Keyboard";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface OnboardingFrameProps extends PropsWithChildren {
  header?: ReactNode;
  footer?: ReactNode;
}

export const OnboardingFrame = observer(
  ({ header, footer, children }: OnboardingFrameProps) => {
    const app = useAppStore();
    const insets = useSafeAreaInsets();

    return (
      <KeyboardForm
        style={[
          styles.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <Paper
          elevation={app.settings?.preferEmbossed ? 5 : 3}
          style={styles.card}
        >
          {header ? <View style={styles.header}>{header}</View> : null}
          <View style={styles.body}>{children}</View>
        </Paper>
        {footer}
      </KeyboardForm>
    );
  },
);

const styles = StyleSheet.create({
  content: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 16,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    borderRadius: 16,
    overflow: "hidden",
    flexDirection: "column",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  body: {
    padding: 20,
  },
});
