import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  type View,
  type ViewStyle,
} from "react-native";

const POPOVER_WIDTH = 240;
const POPOVER_GAP = 8;
const SCREEN_MARGIN = 12;

export interface PopoverAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function useAnchoredPopover() {
  const anchorRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<PopoverAnchor | null>(null);

  const open = useCallback(
    () =>
      anchorRef.current?.measureInWindow((x, y, width, height) =>
        setAnchor({ x, y, width, height }),
      ),
    [],
  );
  const close = useCallback(() => setAnchor(null), []);

  return { anchorRef, anchor, open, close, isOpen: anchor !== null };
}

interface AnchoredPopoverProps {
  anchor: PopoverAnchor | null;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}

export const AnchoredPopover = observer(
  ({ anchor, title, onClose, children }: AnchoredPopoverProps) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const reducedMotion = app.settings?.reducedMotion ?? false;

    const [shownAnchor, setShownAnchor] = useState(anchor);

    if (anchor && anchor !== shownAnchor) setShownAnchor(anchor);

    const position = (): ViewStyle => {
      if (!shownAnchor) return {};
      const left = Math.min(
        Math.max(
          shownAnchor.x + shownAnchor.width - POPOVER_WIDTH,
          SCREEN_MARGIN,
        ),
        screenWidth - POPOVER_WIDTH - SCREEN_MARGIN,
      );
      const opensAbove =
        shownAnchor.y + shownAnchor.height / 2 > screenHeight / 2;
      return opensAbove
        ? { left, bottom: screenHeight - shownAnchor.y + POPOVER_GAP }
        : { left, top: shownAnchor.y + shownAnchor.height + POPOVER_GAP };
    };

    return (
      <Modal
        visible={anchor !== null}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={onClose}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          onPress={onClose}
        />
        <Paper
          variant="elevation"
          elevation={4}
          p={1.5}
          gap={0.5}
          style={[styles.popover, position()]}
        >
          {title ? (
            <Box px={2} pt={1} pb={0.5}>
              <Typography level="body-xs" weight={600} textColor="muted">
                {title}
              </Typography>
            </Box>
          ) : null}
          {children}
        </Paper>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  popover: {
    position: "absolute",
    width: POPOVER_WIDTH,
    borderRadius: 16,
  },
});
