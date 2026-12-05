import { Button } from "@components/Button";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import { extractPrimaryFontFamily, formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useDeferredValue, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MockChannels } from "./MockChannels";
import { MockChat } from "./MockChat";
import { MockMembers } from "./MockMembers";
import { PreviewBackdrop } from "./PreviewBackdrop";
import { ScopedTheme } from "@components/Theme/ScopedTheme";
import { ScopedFont } from "@components/Theme/AppFontProvider";
import { usePreviewData } from "./usePreviewData";

const PANEL_COUNT = 3;
const CHAT_PANEL_INDEX = 1;

interface PreviewPanelsProps {
  embossed: boolean;
  panelIndex: number;
  onPanelChange: (panelIndex: number) => void;
}

const PreviewPanels = observer(
  ({ embossed, panelIndex, onPanelChange }: PreviewPanelsProps) => {
    const previewData = usePreviewData();
    const insets = useSafeAreaInsets();
    const scrollRef = useRef<ScrollView>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const { width, height } = size;

    const handleLayout = (event: LayoutChangeEvent) => {
      const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
      if (nextWidth === width && nextHeight === height) return;
      setSize({ width: nextWidth, height: nextHeight });
      if (nextWidth === width) return;
      requestAnimationFrame(() =>
        scrollRef.current?.scrollTo({
          x: nextWidth * panelIndex,
          animated: false,
        }),
      );
    };

    const handleScrollEnd = (
      event: NativeSyntheticEvent<NativeScrollEvent>,
    ) => {
      if (!width) return;
      onPanelChange(Math.round(event.nativeEvent.contentOffset.x / width));
    };

    return (
      <View style={styles.panels} onLayout={handleLayout}>
        <PreviewBackdrop embossed={embossed} />
        {width > 0 && height > 0 ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            style={StyleSheet.absoluteFill}
            contentContainerStyle={{ height }}
          >
            <View style={{ width, height, paddingBottom: insets.bottom }}>
              <MockChannels
                embossed={embossed}
                railSpaces={previewData.railSpaces}
                spaceName={previewData.spaceName}
                channelRows={previewData.channelRows}
              />
            </View>
            <View style={{ width, height }}>
              <MockChat
                embossed={embossed}
                people={previewData.people}
                channelName={previewData.channelName}
                topic={previewData.topic}
                bottomInset={insets.bottom}
              />
            </View>
            <View style={{ width, height, paddingBottom: insets.bottom }}>
              <MockMembers embossed={embossed} people={previewData.people} />
            </View>
          </ScrollView>
        ) : null}
      </View>
    );
  },
);

export const ThemeCreatorPreviewScreen = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme: appTheme } = useTheme();
  const creator = app.themeCreator;
  const previewTheme = useDeferredValue(creator.buildPreviewEmotion());
  const [embossed, setEmbossed] = useState(!!app.settings?.preferEmbossed);
  const [panelIndex, setPanelIndex] = useState(CHAT_PANEL_INDEX);
  const fontFamily = creator.values.typography.fontFamily;
  const ownerUserId = creator.values.authorId ?? app.account?.id;

  const toolbar = (
    <View style={styles.toolbar}>
      <View style={styles.dots}>
        {Array.from({ length: PANEL_COUNT }, (_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor: formatColor(
                  appTheme.typography.colors.primary,
                  { alpha: index === panelIndex ? 90 : 30, format: "hexa" },
                ),
              },
            ]}
          />
        ))}
      </View>
      <Button
        size="sm"
        variant={embossed ? "plain" : "soft"}
        accessibilityState={{ selected: !embossed }}
        onPress={() => setEmbossed(false)}
      >
        {t("themeCreator.mock.style.flat")}
      </Button>
      <Button
        size="sm"
        variant={embossed ? "soft" : "plain"}
        accessibilityState={{ selected: embossed }}
        onPress={() => setEmbossed(true)}
      >
        {t("themeCreator.mock.style.embossed")}
      </Button>
    </View>
  );

  return (
    <SettingsScreen
      title={t("profile.preview")}
      safeTop
      contentStyle={styles.frame}
      headerRight={toolbar}
    >
      <ScopedTheme theme={previewTheme}>
        <ScopedFont
          family={extractPrimaryFontFamily(fontFamily) ?? fontFamily}
          ownerUserId={ownerUserId}
        >
          <PreviewPanels
            embossed={embossed}
            panelIndex={panelIndex}
            onPanelChange={setPanelIndex}
          />
        </ScopedFont>
      </ScopedTheme>
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  frame: {
    flex: 1,
    overflow: "hidden",
  },
  panels: {
    flex: 1,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginRight: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
