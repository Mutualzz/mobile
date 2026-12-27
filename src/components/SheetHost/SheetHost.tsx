import type {
  SheetPageEntry,
  SheetPageOptions,
  SheetPageScope,
  SheetPageSize,
} from "@components/Sheet/Sheet.types";
import {
  SHEET_LEAVE_CONFIRM_OPTIONS,
  SheetLeaveConfirmPage,
} from "@components/Sheet/SheetLeaveConfirmPage";
import { SheetPageStack } from "@components/Sheet/SheetPageStack";
import {
  SheetHostContext,
  SheetPageContext,
  type SheetFlow,
} from "@contexts/Sheet.context";
import {
  hasPresentedSheets,
  Sheet,
  useHasPresentedSheets,
} from "@mutualzz/ui-native";
import { Portal } from "@rn-primitives/portal";
import { useNavigation } from "expo-router";
import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Platform, type Text } from "react-native";
import { SheetCover } from "./SheetCover";
import { SHEET_COVER_HOST } from "./SheetCoverHost";
import { StackedSheetPanel } from "./StackedSheetPanel";

const PRESENTED_SHEET_WAIT_MS = 1200;
const stacksInsideParent = Platform.OS === "ios";

interface SheetPageScopeProviderProps {
  flowId: number;
  entry: SheetPageEntry;
  depth: number;
  titleRef: RefObject<Text | null>;
  flowUnsaved: boolean;
}

const SheetPageScopeProvider = memo(function SheetPageScopeProvider({
  flowId,
  entry,
  depth,
  titleRef,
  flowUnsaved,
}: SheetPageScopeProviderProps) {
  const {
    popPage,
    replacePage,
    setPageTitle,
    setPageDismissible,
    setPageTransparent,
    setPageSize,
    setPageUnsaved,
    pushOnFlow,
    stackOnFlow,
    closeFlow,
  } = useContext(SheetHostContext);
  const instanceId = entry.instanceId;

  const scope = useMemo<SheetPageScope>(
    () => ({
      options: entry.options,
      flowUnsaved,
      titleRef,
      isRoot: depth === 1,
      depth,
      push: (node: ReactNode, options: SheetPageOptions) =>
        pushOnFlow(flowId, node, options),
      stack: (node: ReactNode, options: SheetPageOptions) =>
        stackOnFlow(flowId, node, options),
      close: () => closeFlow(flowId),
      pop: () => popPage(flowId, instanceId),
      replace: (node: ReactNode, options: SheetPageOptions) =>
        replacePage(flowId, instanceId, node, options),
      setTitle: (title: string) => setPageTitle(flowId, instanceId, title),
      setDismissible: (dismissible: boolean) =>
        setPageDismissible(flowId, instanceId, dismissible),
      setUnsaved: (unsaved: boolean) =>
        setPageUnsaved(flowId, instanceId, unsaved),
      setTransparent: (transparent: boolean) =>
        setPageTransparent(flowId, instanceId, transparent),
      setSize: (size: SheetPageSize) => setPageSize(flowId, instanceId, size),
    }),
    [
      closeFlow,
      depth,
      entry.options,
      flowId,
      flowUnsaved,
      instanceId,
      popPage,
      pushOnFlow,
      replacePage,
      setPageDismissible,
      setPageTitle,
      setPageTransparent,
      setPageSize,
      setPageUnsaved,
      stackOnFlow,
      titleRef,
    ],
  );

  return (
    <SheetPageContext.Provider value={scope}>
      {entry.node}
    </SheetPageContext.Provider>
  );
});

function SheetHostFlow({
  flow,
  parentReady,
}: {
  flow: SheetFlow;
  parentReady?: boolean;
}) {
  const {
    flows,
    markFlowPresented,
    requestFlowClose,
    finalizeFlow,
    endTransition,
    popFromGesture,
    popPage,
    pushOnFlow,
  } = useContext(SheetHostContext);
  const anySheetPresented = useHasPresentedSheets();
  const [nativeOpen, setNativeOpen] = useState(false);
  const flowId = flow.id;
  const wantsOpen = !flow.closing;
  const topPage = flow.pages[flow.pages.length - 1];
  const dismissible = topPage?.options.dismissible !== false;
  const unsaved = topPage?.options.unsaved === true;
  const transparent = topPage?.options.transparent === true;
  const flowUnsaved = flow.pages.some((page) => page.options.unsaved === true);
  const gestureDismissible = dismissible && !flowUnsaved;
  const childFlows = flows.filter(
    (candidate) => candidate.parentFlowId === flowId,
  );
  const isChild = flow.parentFlowId !== null;
  const isCover = flow.presentation === "cover";
  const parentIsCover = flows.some(
    (candidate) =>
      candidate.id === flow.parentFlowId && candidate.presentation === "cover",
  );
  const nativeVisible = (wantsOpen || childFlows.length > 0) && nativeOpen;

  useEffect(() => {
    if (!wantsOpen || nativeOpen) return;
    if (isChild) {
      if (parentReady) setNativeOpen(true);
      return;
    }
    if (!anySheetPresented && !hasPresentedSheets()) {
      setNativeOpen(true);
      return;
    }
    const gateTimer = setTimeout(
      () => setNativeOpen(true),
      PRESENTED_SHEET_WAIT_MS,
    );
    return () => clearTimeout(gateTimer);
  }, [
    anySheetPresented,
    flow.hostId,
    flowId,
    isChild,
    nativeOpen,
    parentReady,
    wantsOpen,
  ]);

  useEffect(() => {
    if (nativeOpen) markFlowPresented(flowId);
  }, [flowId, markFlowPresented, nativeOpen]);

  useEffect(() => {
    if (wantsOpen || nativeOpen) return;
    finalizeFlow(flowId);
  }, [finalizeFlow, flowId, nativeOpen, wantsOpen]);

  const readyForChild = nativeOpen && flow.presented && !flow.closing;
  const rendersAsPanel = isChild && stacksInsideParent;
  const hasPanelChild =
    stacksInsideParent && childFlows.some((candidate) => !candidate.closing);

  useEffect(() => {
    if (rendersAsPanel && flow.closing) finalizeFlow(flowId);
  }, [finalizeFlow, flow.closing, flowId, rendersAsPanel]);

  const handleClose = useCallback(
    () => requestFlowClose(flowId),
    [flowId, requestFlowClose],
  );

  const handleExited = useCallback(
    () => finalizeFlow(flowId),
    [finalizeFlow, flowId],
  );

  const handleTransitionEnd = useCallback(
    (transitionId: number) => endTransition(flowId, transitionId),
    [endTransition, flowId],
  );

  const handleGestureBack = useCallback(
    () => popFromGesture(flowId),
    [flowId, popFromGesture],
  );

  const topInstanceId = topPage?.instanceId;
  const canGoBack = flow.pages.length > 1;

  const handleEscape = useCallback(() => {
    if (!dismissible) return;
    const leave = () => {
      if (canGoBack && topInstanceId !== undefined) {
        popPage(flowId, topInstanceId);
        return;
      }
      requestFlowClose(flowId);
    };
    if (unsaved) {
      pushOnFlow(
        flowId,
        <SheetLeaveConfirmPage onLeave={leave} />,
        SHEET_LEAVE_CONFIRM_OPTIONS,
      );
      return;
    }
    leave();
  }, [
    canGoBack,
    dismissible,
    flowId,
    popPage,
    pushOnFlow,
    requestFlowClose,
    topInstanceId,
    unsaved,
  ]);

  const renderPage = useCallback(
    (
      entry: SheetPageEntry,
      depth: number,
      titleRef: RefObject<Text | null>,
    ) => (
      <SheetPageScopeProvider
        flowId={flowId}
        entry={entry}
        depth={depth}
        titleRef={titleRef}
        flowUnsaved={flowUnsaved}
      />
    ),
    [flowId, flowUnsaved],
  );

  const stack = (
    <SheetPageStack
      pages={flow.pages}
      transition={flow.transition}
      closing={flow.closing}
      fill={isCover}
      onTransitionEnd={handleTransitionEnd}
      onGestureBack={handleGestureBack}
      onEscape={handleEscape}
      renderPage={renderPage}
    />
  );

  const childPanels = childFlows.map((childFlow, childIndex) => (
    <SheetHostFlow
      key={childFlow.id}
      flow={childFlow}
      parentReady={readyForChild && childIndex === 0}
    />
  ));

  if (isCover) {
    return (
      <Portal name={`sheet-cover-${flowId}`} hostName={SHEET_COVER_HOST}>
        <SheetCover
          key={flowId}
          visible={nativeVisible}
          full={topPage?.options.size === "full"}
          dismissible={gestureDismissible}
          onClose={handleClose}
          onBack={handleEscape}
          onExited={handleExited}
          panels={childPanels}
        >
          {stack}
        </SheetCover>
      </Portal>
    );
  }

  const content = (
    <>
      {stack}
      {childPanels}
    </>
  );

  if (rendersAsPanel) {
    return (
      <StackedSheetPanel
        visible={nativeVisible}
        dismissible={gestureDismissible}
        transparent={transparent}
        headerDragOnly={parentIsCover}
        onClose={handleClose}
      >
        {content}
      </StackedSheetPanel>
    );
  }

  return (
    <Sheet
      open={nativeVisible}
      onClose={handleClose}
      onExited={handleExited}
      enableDynamicSizing
      extendUnderHomeIndicator
      transparent={transparent}
      showHandle={flow.showHandle}
      disableBackdropClick={!gestureDismissible || hasPanelChild}
    >
      {content}
    </Sheet>
  );
}

export function SheetHost({
  id,
  priority = 0,
}: {
  id: string;
  priority?: number;
}) {
  const { flows, setHostState, removeHost } = useContext(SheetHostContext);
  const navigation = useNavigation();

  useEffect(() => {
    const syncFocus = (focused: boolean) => setHostState(id, priority, focused);
    syncFocus(navigation.isFocused());
    const unsubscribeFocus = navigation.addListener("focus", () =>
      syncFocus(true),
    );
    const unsubscribeBlur = navigation.addListener("blur", () =>
      syncFocus(false),
    );
    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
      removeHost(id);
    };
  }, [id, navigation, priority, removeHost, setHostState]);

  const flow = flows.find(
    (candidate) => candidate.hostId === id && candidate.parentFlowId === null,
  );
  if (!flow) return null;

  return <SheetHostFlow key={flow.id} flow={flow} />;
}
