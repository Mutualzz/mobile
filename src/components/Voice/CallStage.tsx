import { useAppStore } from "@hooks/useStores";
import { Box } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type LayoutChangeEvent, ScrollView, StyleSheet } from "react-native";
import Animated, {
  FadeIn,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";

const STAGE_GAP = 2;
const MAX_COLUMNS = 3;
const MIN_TILE_SIDE = 120;
const SCROLL_COLUMNS = 2;
const SETTLE_DELAY_MS = 100;
const TILE_FADE_MS = 220;

interface StageSize {
  width: number;
  height: number;
}

export interface StageTile {
  key: string;
  render: (height: number) => ReactNode;
}

function planStage(count: number, stage: StageSize) {
  let columns = 1;
  let shortestSide = 0;
  for (
    let candidate = 1;
    candidate <= Math.min(count, MAX_COLUMNS);
    candidate++
  ) {
    const side = Math.min(
      stage.width / candidate,
      stage.height / Math.ceil(count / candidate),
    );
    if (side > shortestSide) {
      columns = candidate;
      shortestSide = side;
    }
  }

  if (shortestSide >= Math.min(MIN_TILE_SIDE, stage.width)) {
    return {
      columns,
      tileHeight: stage.height / Math.ceil(count / columns),
      scrolls: false,
    };
  }
  return {
    columns: Math.min(count, SCROLL_COLUMNS),
    tileHeight: stage.width / SCROLL_COLUMNS,
    scrolls: true,
  };
}

interface CallStageProps {
  tiles: StageTile[];
  drawerProgress: SharedValue<number>;
}

export const CallStage = observer(
  ({ tiles, drawerProgress }: CallStageProps) => {
    const app = useAppStore();
    const systemReducedMotion = useReducedMotion();
    const reducedMotion =
      Boolean(app.settings?.reducedMotion) || systemReducedMotion;
    const [stage, setStage] = useState<StageSize | null>(null);
    const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const stageHeight = useSharedValue(0);

    useEffect(
      () => () => {
        if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      },
      [],
    );

    const handleLayout = (event: LayoutChangeEvent) => {
      if (stage && drawerProgress.value > 0) return;
      const { width, height } = event.nativeEvent.layout;
      if (width <= 0 || height <= 0) return;
      stageHeight.value = height;
      if (!stage) {
        setStage({ width, height });
        return;
      }
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      settleTimerRef.current = setTimeout(
        () => setStage({ width, height }),
        SETTLE_DELAY_MS,
      );
    };

    const heldHeightStyle = useAnimatedStyle(() => ({
      minHeight: drawerProgress.value > 0 ? stageHeight.value : 0,
    }));

    const plan = stage ? planStage(tiles.length, stage) : null;
    const rows: StageTile[][] = [];
    if (plan) {
      for (let i = 0; i < tiles.length; i += plan.columns)
        rows.push(tiles.slice(i, i + plan.columns));
    }

    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.grow}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        onLayout={handleLayout}
      >
        <Animated.View style={[styles.grow, heldHeightStyle]}>
          <Box gap={STAGE_GAP} style={styles.grow}>
            {plan
              ? rows.map((row, rowIndex) => (
                  <Box
                    key={rowIndex}
                    flexDirection="row"
                    gap={STAGE_GAP}
                    style={
                      plan.scrolls ? { height: plan.tileHeight } : styles.row
                    }
                  >
                    {row.map((tile) => (
                      <Animated.View
                        key={tile.key}
                        entering={
                          reducedMotion
                            ? undefined
                            : FadeIn.duration(TILE_FADE_MS)
                        }
                        style={styles.fill}
                      >
                        {tile.render(plan.tileHeight)}
                      </Animated.View>
                    ))}
                  </Box>
                ))
              : null}
          </Box>
        </Animated.View>
      </ScrollView>
    );
  },
);

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  grow: {
    flexGrow: 1,
  },
  row: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
});
