import type { ProfileMobileWidget } from "@components/Profile/widgets/profileWidgetModel";
import { getListeningActivity } from "@components/Profile/widgets/blocks/ProfileNowPlayingWidgetView";
import { useAppStore } from "@hooks/useStores";
import { ProfileWidgetItem } from "@components/Profile/widgets/ProfileWidgetItem";
import { ProfileWidgetRenderer } from "@components/Profile/widgets/ProfileWidgetRenderer";
import { ProfileWidgetTile } from "@components/Profile/widgets/ProfileWidgetTile";
import { ProfileWidgetSizePill } from "@components/Profile/widgets/editor/ProfileWidgetSizePill";
import { reorderMobileBlocks } from "@components/Profile/widgets/editor/profileWidgetEditor.utils";
import {
  clampWidgetSize,
  getWidgetTileHeight,
  getWidgetTileWidth,
  isShownWidgetBlock,
  isVisitorVisibleWidget,
  sortWidgetBlocks,
  WIDGET_GRID_GAP,
} from "@components/Profile/widgets/profileWidget.constants";
import type { APIMobileProfileBlock, ProfileBlockSize } from "@mutualzz/types";
import {
  formatColor,
  isProfileBlockOnlyMe,
  resolveProfileBlockCornerRadius,
} from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { User } from "@stores/objects/User";
import type { UserProfile } from "@stores/objects/UserProfile";
import { observer } from "mobx-react-lite";
import { CaretDownIcon, CaretUpIcon, XIcon } from "phosphor-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type AnimatedRef,
} from "react-native-reanimated";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import Sortable from "react-native-sortables";

const ARRANGE_BAR_HEIGHT = 38;

export interface ProfileWidgetGridEditing {
  arranging: boolean;
  scrollableRef?: AnimatedRef<any>;
  onEdit: (block: APIMobileProfileBlock) => void;
  onStartArranging: () => void;
  onReorder: (blocks: APIMobileProfileBlock[]) => void;
  onDelete: (blockId: string) => void;
  onChangeSize: (blockId: string, size: ProfileBlockSize) => void;
}

interface Props {
  blocks: readonly APIMobileProfileBlock[];
  profile: UserProfile;
  user: User | AccountStore;
  editing?: ProfileWidgetGridEditing;
}

const OverlayButton = ({
  label,
  color,
  disabled,
  onPress,
  children,
}: {
  label: string;
  color: string;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}) => (
  <Sortable.Touchable
    onTap={disabled ? undefined : onPress}
    accessible
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !!disabled }}
    accessibilityActions={[{ name: "activate" }]}
    onAccessibilityAction={() => {
      if (!disabled) onPress();
    }}
    style={[
      styles.overlayButton,
      { backgroundColor: color, opacity: disabled ? 0.4 : 1 },
    ]}
  >
    {children}
  </Sortable.Touchable>
);

const EditableTile = observer(
  ({
    block,
    index,
    count,
    width,
    profile,
    user,
    editing,
    onMove,
  }: {
    block: APIMobileProfileBlock;
    index: number;
    count: number;
    width: number;
    profile: UserProfile;
    user: User | AccountStore;
    editing: ProfileWidgetGridEditing;
    onMove: (index: number, direction: -1 | 1) => void;
  }) => {
    const { t } = useTranslation("settings");
    const { theme } = useTheme();
    const size = clampWidgetSize(block.type, block.size);
    const contentHeight = getWidgetTileHeight(block.type, size);
    const barHeight = editing.arranging ? ARRANGE_BAR_HEIGHT : 0;
    const height = contentHeight + barHeight;
    const typeLabel = t(`profile.blocks.${block.type}`);
    const prefersReducedMotion = usePrefersReducedMotion();
    const rotation = useSharedValue(0);
    const wobbleAngle = size === "s" ? 0.9 : 0.35;

    useEffect(() => {
      cancelAnimation(rotation);
      if (!editing.arranging || prefersReducedMotion) {
        rotation.value = withTiming(0, { duration: 120 });
        return;
      }
      rotation.value = withDelay(
        (index % 4) * 70,
        withRepeat(
          withSequence(
            withTiming(-wobbleAngle, { duration: 130 }),
            withTiming(wobbleAngle, { duration: 130 }),
          ),
          -1,
          true,
        ),
      );
    }, [editing.arranging, prefersReducedMotion, index, rotation, wobbleAngle]);

    const wobbleStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${rotation.value}deg` }],
    }));

    return (
      <Animated.View style={[{ width, height }, wobbleStyle]}>
        <ProfileWidgetTile
          type={block.type}
          typeLabel={typeLabel}
          height={height}
          cornerRadius={resolveProfileBlockCornerRadius(block, "mobile")}
          backgroundColor={block.backgroundColor}
          profile={profile}
          interactive={false}
          appearance={block.appearance}
          dimmed={
            isProfileBlockOnlyMe(block) ||
            (block as ProfileMobileWidget).mobileHidden === true
          }
        >
          <View style={{ marginTop: barHeight, height: contentHeight }}>
            <ProfileWidgetRenderer
              block={block}
              profile={profile}
              user={user}
              interactive={false}
            />
          </View>
        </ProfileWidgetTile>

        <Sortable.Touchable
          onTap={() => editing.onEdit(block)}
          onLongPress={editing.arranging ? undefined : editing.onStartArranging}
          accessible
          accessibilityRole="button"
          accessibilityLabel={t("profile.editor.editWidgetA11y", {
            type: typeLabel,
          })}
          accessibilityHint={t("a11y.editWidgetHint", { ns: "common" })}
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={() => editing.onEdit(block)}
          style={StyleSheet.absoluteFill}
        />

        {editing.arranging ? (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.arrangeBar,
                {
                  backgroundColor: formatColor(theme.colors.neutral, {
                    alpha: 14,
                    format: "hexa",
                  }),
                },
              ]}
            />
            <View pointerEvents="box-none" style={styles.overlayStart}>
              <OverlayButton
                label={t("profile.editor.deleteWidget")}
                color={String(theme.colors.danger)}
                onPress={() => editing.onDelete(block.id)}
              >
                <XIcon size={14} color="#fff" weight="bold" />
              </OverlayButton>
              <OverlayButton
                label={t("profile.editor.moveWidgetUp")}
                color="rgba(0, 0, 0, 0.55)"
                disabled={index === 0}
                onPress={() => onMove(index, -1)}
              >
                <CaretUpIcon size={14} color="#fff" weight="bold" />
              </OverlayButton>
              <OverlayButton
                label={t("profile.editor.moveWidgetDown")}
                color="rgba(0, 0, 0, 0.55)"
                disabled={index === count - 1}
                onPress={() => onMove(index, 1)}
              >
                <CaretDownIcon size={14} color="#fff" weight="bold" />
              </OverlayButton>
            </View>
            <View pointerEvents="box-none" style={styles.overlayEnd}>
              <ProfileWidgetSizePill
                type={block.type}
                size={size}
                onChange={(nextSize) =>
                  editing.onChangeSize(block.id, nextSize)
                }
              />
            </View>
          </>
        ) : null}
      </Animated.View>
    );
  },
);

export const ProfileWidgetGrid = observer(
  ({ blocks, profile, user, editing }: Props) => {
    const [containerWidth, setContainerWidth] = useState(0);
    const app = useAppStore();
    const isListening = !!getListeningActivity(app.presence.get(user.id));
    const sortedBlocks = sortWidgetBlocks(
      blocks.filter((block) =>
        editing
          ? isShownWidgetBlock(block)
          : isVisitorVisibleWidget(block) &&
            !(block as ProfileMobileWidget).mobileHidden &&
            !(
              block.type === "nowPlaying" &&
              block.hideWhenIdle &&
              !isListening
            ),
      ),
    );

    const handleLayout = (event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (Math.abs(nextWidth - containerWidth) > 0.5) {
        setContainerWidth(nextWidth);
      }
    };

    const moveBlock = (index: number, direction: -1 | 1) => {
      if (!editing) return;
      editing.onReorder(
        reorderMobileBlocks(sortedBlocks, index, index + direction),
      );
    };

    const renderGrid = () => {
      if (containerWidth <= 0) return null;

      if (!editing) {
        return (
          <View style={styles.viewGrid}>
            {sortedBlocks.map((block) => {
              const size = clampWidgetSize(block.type, block.size);
              return (
                <View
                  key={block.id}
                  style={{ width: getWidgetTileWidth(size, containerWidth) }}
                >
                  <ProfileWidgetItem
                    block={block}
                    profile={profile}
                    user={user}
                  />
                </View>
              );
            })}
          </View>
        );
      }

      return (
        <Sortable.Flex
          gap={WIDGET_GRID_GAP}
          sortEnabled={editing.arranging}
          scrollableRef={editing.scrollableRef}
          activeItemScale={1.03}
          inactiveItemOpacity={0.75}
          onDragEnd={({ order }) =>
            editing.onReorder(
              order(sortedBlocks).map((block, index) => ({
                ...block,
                order: index,
              })),
            )
          }
        >
          {sortedBlocks.map((block, index) => (
            <EditableTile
              key={block.id}
              block={block}
              index={index}
              count={sortedBlocks.length}
              width={getWidgetTileWidth(
                clampWidgetSize(block.type, block.size),
                containerWidth,
              )}
              profile={profile}
              user={user}
              editing={editing}
              onMove={moveBlock}
            />
          ))}
        </Sortable.Flex>
      );
    };

    return <View onLayout={handleLayout}>{renderGrid()}</View>;
  },
);

const styles = StyleSheet.create({
  viewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: WIDGET_GRID_GAP,
  },
  overlayButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  arrangeBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: ARRANGE_BAR_HEIGHT,
  },
  overlayStart: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    gap: 6,
  },
  overlayEnd: {
    position: "absolute",
    top: 6,
    right: 6,
  },
});
