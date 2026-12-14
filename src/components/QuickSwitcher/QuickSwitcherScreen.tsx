import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChatHeaderBackButton } from "@components/Chat/ChatHeader";
import { KeyboardAwareView } from "@components/Keyboard/KeyboardAwareView";
import { NativeBaseline } from "@components/NativeBaseline/NativeBaseline";
import { Screen } from "@components/Screen/Screen";
import { GroupDMIcon } from "@components/DMChannel/DMChannelIcon";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useOpenChannel } from "@hooks/useOpenChannel";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  getQuickSwitcherSections,
  parseQuickSwitcherQuery,
  type QuickSwitcherResult,
  type UserResult,
} from "@utils/quickSwitcherResults";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon } from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  ScrollView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ICON_SIZE = 36;
const ENTER_DURATION = 260;
const EXIT_DURATION = 220;
const DRAG_ACTIVATION = 12;
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 800;

const ResultIcon = observer(({ result }: { result: QuickSwitcherResult }) => {
  const { theme } = useTheme();

  if (result.kind === "user") {
    return (
      <UserAvatar user={result.user} size={ICON_SIZE} badge showInvisible />
    );
  }

  const { channel } = result;
  if (channel.isGroupDM)
    return <GroupDMIcon channel={channel} size={ICON_SIZE} />;

  return (
    <View
      style={[
        styles.channelIcon,
        {
          backgroundColor: formatColor(theme.typography.colors.primary, {
            alpha: 8,
            format: "hexa",
          }),
        },
      ]}
    >
      <ChannelIcon
        type={channel.type}
        isForumPost={channel.isForumPost}
        size={18}
      />
    </View>
  );
});

const QuickSwitcherRow = observer(
  ({
    result,
    onChoose,
  }: {
    result: QuickSwitcherResult;
    onChoose: () => void;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const channel = result.channel;
    const readState = channel ? app.readStates.get(channel.id) : undefined;

    const relationLabel = (userResult: UserResult) => {
      if (userResult.relation === "none") return null;
      if (userResult.relation === "mutual")
        return t("quickSwitcher.mutualSpaces", {
          count: userResult.mutualSpaces,
        });
      return t(`quickSwitcher.relations.${userResult.relation}`);
    };

    const label =
      result.kind === "user"
        ? result.user.displayName
        : markdownToPlainText(result.channel.searchableName) ||
          t("quickSwitcher.unknown");

    const labelNode =
      result.kind === "channel" && result.channel.space ? (
        <ChannelName
          name={result.channel.name}
          spaceId={result.channel.spaceId}
          level="body-md"
        />
      ) : undefined;

    const subtitle =
      result.kind === "user"
        ? [result.nickname, `@${result.user.username}`]
            .filter(Boolean)
            .join(" · ")
        : result.channel.isGroupDM
          ? t("quickSwitcher.groupDm")
          : (result.channel.space?.name ?? undefined);

    const relation = result.kind === "user" ? relationLabel(result) : null;

    return (
      <SheetRow
        label={label}
        labelNode={labelNode}
        labelNameStyle={
          result.kind === "user" ? result.user.displayNameStyle : null
        }
        labelUserId={result.kind === "user" ? result.user.id : null}
        description={subtitle || undefined}
        start={<ResultIcon result={result} />}
        end={
          <Box style={styles.rowEnd}>
            {relation ? (
              <Typography level="body-xs" textColor="muted">
                {relation}
              </Typography>
            ) : null}
            <UnreadIndicator
              mentionCount={readState?.displayMentionCount ?? 0}
              unread={readState?.isUnread ?? false}
            />
          </Box>
        }
        onPress={onChoose}
      />
    );
  },
);

export const QuickSwitcherScreen = observer(() => {
  const app = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const openChannel = useOpenChannel();
  const { t } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const [query, setQuery] = useState("");
  const systemReducedMotion = useReducedMotion();
  const reducedMotion =
    Boolean(app.settings?.reducedMotion) || systemReducedMotion;
  const offset = useSharedValue(reducedMotion ? 0 : windowHeight);
  const scrollOffset = useSharedValue(0);
  const dragStartedAtTop = useSharedValue(true);
  const closingRef = useRef(false);

  const sections = getQuickSwitcherSections(app, query);

  useEffect(() => {
    const { text, showPeople } = parseQuickSwitcherQuery(query);
    app.searchMutualMembers(showPeople ? text : "");
    return () => app.searchMutualMembers("");
  }, [app, query]);

  useEffect(() => {
    offset.value = reducedMotion
      ? 0
      : withTiming(0, { duration: ENTER_DURATION });
  }, [offset, reducedMotion]);

  const slideOut = useCallback(
    (afterClose: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;
      Keyboard.dismiss();
      if (reducedMotion) {
        afterClose();
        return;
      }
      offset.value = withTiming(
        windowHeight,
        { duration: EXIT_DURATION },
        (finished) => {
          if (finished) scheduleOnRN(afterClose);
        },
      );
    },
    [offset, reducedMotion, windowHeight],
  );

  const close = useCallback(
    () => slideOut(() => router.back()),
    [router, slideOut],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        close();
        return true;
      },
    );
    return () => subscription.remove();
  }, [close]);

  const leave = (channel: Channel) => slideOut(() => openChannel(channel));

  const choose = async (result: QuickSwitcherResult) => {
    if (result.channel) {
      leave(result.channel);
      return;
    }
    if (result.kind !== "user") return;

    try {
      leave(await app.channels.openDM(result.user.id));
    } catch (error) {
      app.toasts.error(formatRestError(error, tChat("dm.createFailed")));
    }
  };

  const scrollGesture = Gesture.Native();

  const dismissGesture = Gesture.Pan()
    .activeOffsetY(DRAG_ACTIVATION)
    .activeOffsetX(-DRAG_ACTIVATION)
    .failOffsetY(-DRAG_ACTIVATION)
    .failOffsetX(DRAG_ACTIVATION)
    .simultaneousWithExternalGesture(scrollGesture)
    .onStart(() => {
      dragStartedAtTop.value = scrollOffset.value <= 0;
    })
    .onUpdate((event) => {
      const downDistance = dragStartedAtTop.value ? event.translationY : 0;
      offset.value = Math.max(0, downDistance, -event.translationX);
    })
    .onEnd((event) => {
      const downVelocity = dragStartedAtTop.value ? event.velocityY : 0;
      if (
        offset.value > DISMISS_DISTANCE ||
        downVelocity > DISMISS_VELOCITY ||
        -event.velocityX > DISMISS_VELOCITY
      ) {
        scheduleOnRN(close);
        return;
      }
      offset.value = withSpring(0);
    });

  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  return (
    <Animated.View style={[styles.page, pageStyle]}>
      <NativeBaseline safeAreaEdges={[]}>
        <GestureDetector gesture={dismissGesture}>
          <View collapsable={false} style={styles.page}>
            <Screen safeTop safeHorizontal style={styles.screen}>
              <View style={styles.header}>
                <ChatHeaderBackButton label={t("back")} onPress={close} />
                <View style={styles.searchField}>
                  <SheetField
                    value={query}
                    onChangeText={setQuery}
                    placeholder={t("quickSwitcher.placeholder")}
                    accessibilityLabel={t("quickSwitcher.label")}
                    startDecorator={<MagnifyingGlassIcon weight="bold" />}
                    autoFocus
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="go"
                    onSubmitEditing={() => {
                      const firstResult = sections[0]?.results[0];
                      if (firstResult) void choose(firstResult);
                    }}
                  />
                </View>
              </View>
              <View style={styles.hints}>
                <Typography level="body-xs" textColor="muted">
                  {`@ ${t("quickSwitcher.hints.people")}`}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {`# ${t("quickSwitcher.hints.channels")}`}
                </Typography>
              </View>
              <KeyboardAwareView>
                <GestureDetector gesture={scrollGesture}>
                  <ScrollView
                    bounces={false}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    scrollEventThrottle={16}
                    onScroll={(event) => {
                      scrollOffset.value = event.nativeEvent.contentOffset.y;
                    }}
                    contentContainerStyle={[
                      styles.results,
                      { paddingBottom: insets.bottom + 16 },
                    ]}
                  >
                    {sections.length === 0 ? (
                      <Typography
                        level="body-sm"
                        textColor="muted"
                        style={styles.empty}
                      >
                        {t("quickSwitcher.empty")}
                      </Typography>
                    ) : (
                      <SheetSections>
                        {sections.map((section) => (
                          <SheetSection
                            key={section.id}
                            label={t(`quickSwitcher.sections.${section.id}`)}
                          >
                            {section.results.map((result) => (
                              <QuickSwitcherRow
                                key={result.id}
                                result={result}
                                onChoose={() => void choose(result)}
                              />
                            ))}
                          </SheetSection>
                        ))}
                      </SheetSections>
                    )}
                  </ScrollView>
                </GestureDetector>
              </KeyboardAwareView>
            </Screen>
          </View>
        </GestureDetector>
      </NativeBaseline>
    </Animated.View>
  );
});

export function useQuickSwitcher() {
  const { navigate } = useAppNavigation();
  return useCallback(() => navigate("/quick-switcher"), [navigate]);
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  screen: {
    flexDirection: "column",
    borderWidth: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 4,
    paddingRight: 12,
    paddingVertical: 8,
  },
  searchField: {
    flex: 1,
    minWidth: 0,
  },
  results: {
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  channelIcon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  empty: {
    textAlign: "center",
    padding: 32,
  },
  hints: {
    flexDirection: "row",
    gap: 16,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
