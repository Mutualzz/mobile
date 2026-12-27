import { useLatestRef } from "@hooks/useLatestRef";
import type {
  SheetApi,
  SheetPageEntry,
  SheetPageOptions,
  SheetPageScope,
  SheetPageSize,
  SheetPresentation,
  SheetTransition,
  SheetTransitionKind,
} from "@components/Sheet/Sheet.types";
import { hasPresentedSheets, useHasPresentedSheets } from "@mutualzz/ui-native";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";

export interface SheetFlow {
  id: number;
  hostId: string;
  parentFlowId: number | null;
  pages: SheetPageEntry[];
  transition: SheetTransition | null;
  closing: boolean;
  presented: boolean;
  showHandle: boolean;
  presentation: SheetPresentation;
}

interface SheetHostEntry {
  id: string;
  priority: number;
  focused: boolean;
}

export type SheetContextProps = SheetApi;

export interface SheetHostContextProps {
  flows: SheetFlow[];
  setHostState: (id: string, priority: number, focused: boolean) => void;
  removeHost: (id: string) => void;
  markFlowPresented: (flowId: number) => void;
  requestFlowClose: (flowId: number) => void;
  finalizeFlow: (flowId: number) => void;
  endTransition: (flowId: number, transitionId: number) => void;
  popFromGesture: (flowId: number) => void;
  popPage: (flowId: number, instanceId: number) => void;
  replacePage: (
    flowId: number,
    instanceId: number,
    node: ReactNode,
    options: SheetPageOptions,
  ) => void;
  setPageTitle: (flowId: number, instanceId: number, title: string) => void;
  setPageUnsaved: (
    flowId: number,
    instanceId: number,
    unsaved: boolean,
  ) => void;
  setPageDismissible: (
    flowId: number,
    instanceId: number,
    dismissible: boolean,
  ) => void;
  setPageTransparent: (
    flowId: number,
    instanceId: number,
    transparent: boolean,
  ) => void;
  setPageSize: (
    flowId: number,
    instanceId: number,
    size: SheetPageSize,
  ) => void;
  pushOnFlow: (
    flowId: number,
    node: ReactNode,
    options: SheetPageOptions,
  ) => void;
  stackOnFlow: (
    flowId: number,
    node: ReactNode,
    options: SheetPageOptions,
  ) => void;
  closeFlow: (flowId: number) => Promise<void>;
}

const noop = () => {
  return;
};

export const SheetContext = createContext<SheetContextProps>({
  open: noop,
  show: noop,
  push: noop,
  pop: noop,
  replace: noop,
  close: () => Promise.resolve(),
  openWhenIdle: noop,
  isOpen: () => false,
  openKeys: () => [],
});

export const SheetHostContext = createContext<SheetHostContextProps>({
  flows: [],
  setHostState: noop,
  removeHost: noop,
  markFlowPresented: noop,
  requestFlowClose: noop,
  finalizeFlow: noop,
  endTransition: noop,
  popFromGesture: noop,
  popPage: noop,
  replacePage: noop,
  setPageTitle: noop,
  setPageDismissible: noop,
  setPageTransparent: noop,
  setPageSize: noop,
  setPageUnsaved: noop,
  pushOnFlow: noop,
  stackOnFlow: noop,
  closeFlow: () => Promise.resolve(),
});

export const SheetPageContext = createContext<SheetPageScope | null>(null);

interface IdleRequest {
  node: ReactNode;
  options: SheetPageOptions;
}

const CLOSE_FALLBACK_MS = 1500;
const PARENT_CLOSE_FALLBACK_MS = 3000;
const PRESENT_FALLBACK_MS = 4000;

interface CloseWaiter {
  flowIds: Set<number>;
  resolve: () => void;
}

function resolveActiveHostId(hosts: SheetHostEntry[]): string {
  const focusedHosts = hosts.filter((host) => host.focused);
  const candidates = focusedHosts.length > 0 ? focusedHosts : hosts;
  if (candidates.length === 0) return "tabs";
  return candidates.reduce((best, host) =>
    host.priority >= best.priority ? host : best,
  ).id;
}

function collectDescendantIds(flows: SheetFlow[], flowId: number): number[] {
  const childIds = flows
    .filter((flow) => flow.parentFlowId === flowId)
    .map((flow) => flow.id);
  return childIds.flatMap((childId) => [
    childId,
    ...collectDescendantIds(flows, childId),
  ]);
}

function resolvePageOptions(options: SheetPageOptions): SheetPageOptions {
  return {
    ...options,
    header: options.header ?? "default",
    size: options.size ?? "fit",
    dismissible: options.dismissible ?? true,
  };
}

export const SheetProvider = ({ children }: PropsWithChildren) => {
  const [flows, setFlows] = useState<SheetFlow[]>([]);
  const [hosts, setHosts] = useState<SheetHostEntry[]>([]);
  const flowsRef = useRef<SheetFlow[]>([]);
  const hostsRef = useRef<SheetHostEntry[]>([]);
  const activeHostId = useMemo(() => resolveActiveHostId(hosts), [hosts]);
  const activeHostIdRef = useLatestRef(activeHostId);
  const nextIdRef = useRef(1);
  const idleRequestsRef = useRef<IdleRequest[]>([]);
  const closeWaitersRef = useRef<CloseWaiter[]>([]);
  const closeFallbackTimersRef = useRef(
    new Map<number, ReturnType<typeof setTimeout>>(),
  );
  const presentFallbackTimersRef = useRef(
    new Map<number, ReturnType<typeof setTimeout>>(),
  );
  const anySheetPresented = useHasPresentedSheets();
  const [idleRequestCount, setIdleRequestCount] = useState(0);

  const createId = useCallback(() => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    return id;
  }, []);

  const commitFlows = useCallback((nextFlows: SheetFlow[]) => {
    flowsRef.current = nextFlows;
    setFlows(nextFlows);
  }, []);

  const updateFlow = useCallback(
    (flowId: number, updater: (flow: SheetFlow) => SheetFlow) => {
      const current = flowsRef.current;
      const flowIndex = current.findIndex((flow) => flow.id === flowId);
      if (flowIndex < 0) return;
      const nextFlows = [...current];
      nextFlows[flowIndex] = updater(current[flowIndex]);
      commitFlows(nextFlows);
    },
    [commitFlows],
  );

  const getRootLiveFlow = useCallback(
    () =>
      flowsRef.current.find(
        (flow) => !flow.closing && flow.parentFlowId === null,
      ),
    [],
  );

  const getLiveFlow = useCallback(() => {
    let live = getRootLiveFlow();
    while (live) {
      const parentId: number = live.id;
      const child = flowsRef.current.find(
        (flow) => !flow.closing && flow.parentFlowId === parentId,
      );
      if (!child) return live;
      live = child;
    }
    return live;
  }, [getRootLiveFlow]);

  const createEntry = useCallback(
    (node: ReactNode, options: SheetPageOptions): SheetPageEntry => ({
      instanceId: createId(),
      node,
      options: resolvePageOptions(options),
    }),
    [createId],
  );

  const createTransition = useCallback(
    (
      kind: SheetTransitionKind,
      incoming: SheetPageEntry,
      outgoing: SheetPageEntry,
      keepsOutgoing: boolean,
    ): SheetTransition => ({
      id: createId(),
      kind,
      incomingId: incoming.instanceId,
      outgoingId: outgoing.instanceId,
      outgoing: keepsOutgoing ? null : outgoing,
    }),
    [createId],
  );

  const pushEntry = useCallback(
    (flow: SheetFlow, entry: SheetPageEntry) => {
      const currentTop = flow.pages[flow.pages.length - 1];
      updateFlow(flow.id, (target) => ({
        ...target,
        pages: [...target.pages, entry],
        transition: createTransition("push", entry, currentTop, true),
      }));
    },
    [createTransition, updateFlow],
  );

  const popToLength = useCallback(
    (flow: SheetFlow, length: number) => {
      if (length < 1 || length >= flow.pages.length) return;
      const currentTop = flow.pages[flow.pages.length - 1];
      const nextPages = flow.pages.slice(0, length);
      const nextTop = nextPages[nextPages.length - 1];
      updateFlow(flow.id, (target) => ({
        ...target,
        pages: nextPages,
        transition: createTransition("pop", nextTop, currentTop, false),
      }));
    },
    [createTransition, updateFlow],
  );

  const fadeToPages = useCallback(
    (flow: SheetFlow, nextPages: SheetPageEntry[]) => {
      const currentTop = flow.pages[flow.pages.length - 1];
      const nextTop = nextPages[nextPages.length - 1];
      const keepsOutgoing = nextPages.some(
        (page) => page.instanceId === currentTop.instanceId,
      );
      updateFlow(flow.id, (target) => ({
        ...target,
        pages: nextPages,
        transition: createTransition(
          "fade",
          nextTop,
          currentTop,
          keepsOutgoing,
        ),
      }));
    },
    [createTransition, updateFlow],
  );

  const resolveCloseWaiters = useCallback((finalizedFlowId: number) => {
    const stillWaiting: CloseWaiter[] = [];
    for (const waiter of closeWaitersRef.current) {
      waiter.flowIds.delete(finalizedFlowId);
      if (waiter.flowIds.size === 0) waiter.resolve();
      else stillWaiting.push(waiter);
    }
    closeWaitersRef.current = stillWaiting;
  }, []);

  const clearPresentFallback = useCallback((flowId: number) => {
    const presentTimer = presentFallbackTimersRef.current.get(flowId);
    if (presentTimer === undefined) return;
    clearTimeout(presentTimer);
    presentFallbackTimersRef.current.delete(flowId);
  }, []);

  const finalizeFlow = useCallback(
    (flowId: number) => {
      clearPresentFallback(flowId);
      const fallbackTimer = closeFallbackTimersRef.current.get(flowId);
      if (fallbackTimer !== undefined) {
        clearTimeout(fallbackTimer);
        closeFallbackTimersRef.current.delete(flowId);
      }
      const current = flowsRef.current;
      if (!current.some((flow) => flow.id === flowId)) return;
      const removedIds = new Set([
        flowId,
        ...collectDescendantIds(current, flowId),
      ]);
      for (const removedId of removedIds) {
        if (removedId === flowId) continue;
        clearPresentFallback(removedId);
        const childTimer = closeFallbackTimersRef.current.get(removedId);
        if (childTimer !== undefined) {
          clearTimeout(childTimer);
          closeFallbackTimersRef.current.delete(removedId);
        }
      }
      commitFlows(current.filter((flow) => !removedIds.has(flow.id)));
      for (const removedId of removedIds) resolveCloseWaiters(removedId);
    },
    [clearPresentFallback, commitFlows, resolveCloseWaiters],
  );

  const startFlow = useCallback(
    (entry: SheetPageEntry, parentFlowId: number | null = null) => {
      const flowId = createId();
      const parentFlow =
        parentFlowId === null
          ? undefined
          : flowsRef.current.find((flow) => flow.id === parentFlowId);
      commitFlows([
        ...flowsRef.current,
        {
          id: flowId,
          hostId: parentFlow?.hostId ?? activeHostIdRef.current,
          parentFlowId: parentFlow ? parentFlow.id : null,
          pages: [entry],
          transition: null,
          closing: false,
          presented: false,
          showHandle: entry.options.header !== "hero",
          presentation: entry.options.presentation ?? "sheet",
        },
      ]);
      presentFallbackTimersRef.current.set(
        flowId,
        setTimeout(() => {
          presentFallbackTimersRef.current.delete(flowId);
          const flow = flowsRef.current.find(
            (candidate) => candidate.id === flowId,
          );
          if (flow && !flow.presented) finalizeFlow(flowId);
        }, PRESENT_FALLBACK_MS),
      );
    },
    [commitFlows, createId, finalizeFlow, activeHostIdRef],
  );

  const markClosing = useCallback(
    (flowId: number) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      if (!flow || flow.closing) return;
      if (!flow.presented) {
        finalizeFlow(flowId);
        return;
      }
      const descendantIds = collectDescendantIds(flowsRef.current, flowId);
      const closingIds = new Set([flowId]);
      for (const descendantId of descendantIds) {
        const descendant = flowsRef.current.find(
          (candidate) => candidate.id === descendantId,
        );
        if (!descendant || descendant.closing) continue;
        if (!descendant.presented) {
          finalizeFlow(descendantId);
          continue;
        }
        closingIds.add(descendantId);
      }
      commitFlows(
        flowsRef.current.map((candidate) =>
          closingIds.has(candidate.id)
            ? { ...candidate, closing: true, transition: null }
            : candidate,
        ),
      );
      for (const closingId of closingIds) {
        closeFallbackTimersRef.current.set(
          closingId,
          setTimeout(
            () => finalizeFlow(closingId),
            closingId === flowId && closingIds.size > 1
              ? PARENT_CLOSE_FALLBACK_MS
              : CLOSE_FALLBACK_MS,
          ),
        );
      }
    },
    [commitFlows, finalizeFlow],
  );

  useEffect(() => {
    const timerMaps = [
      closeFallbackTimersRef.current,
      presentFallbackTimersRef.current,
    ];
    return () => {
      for (const timerMap of timerMaps) {
        for (const fallbackTimer of timerMap.values()) {
          clearTimeout(fallbackTimer);
        }
        timerMap.clear();
      }
    };
  }, []);

  const waitForFlows = useCallback((flowIds: Set<number>) => {
    if (flowIds.size === 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      closeWaitersRef.current = [
        ...closeWaitersRef.current,
        { flowIds, resolve },
      ];
    });
  }, []);

  const closingFlowIds = useCallback(
    () =>
      new Set(
        flowsRef.current.filter((flow) => flow.closing).map((flow) => flow.id),
      ),
    [],
  );

  const open = useCallback(
    (node: ReactNode, options: SheetPageOptions) => {
      const entry = createEntry(node, options);
      const root = getRootLiveFlow();
      if (root && entry.options.presentation === "cover") {
        if (root.presentation !== "cover") {
          markClosing(root.id);
          void waitForFlows(closingFlowIds()).then(() => startFlow(entry));
          return;
        }
        for (const flow of flowsRef.current) {
          if (flow.parentFlowId === root.id) markClosing(flow.id);
        }
        fadeToPages(root, [entry]);
        return;
      }
      const live = getLiveFlow();
      if (live?.presentation === "cover") {
        startFlow(entry, live.id);
        return;
      }
      if (live) {
        fadeToPages(live, [entry]);
        return;
      }
      startFlow(entry);
    },
    [
      closingFlowIds,
      createEntry,
      fadeToPages,
      getLiveFlow,
      getRootLiveFlow,
      markClosing,
      startFlow,
      waitForFlows,
    ],
  );

  const show = useCallback(
    (node: ReactNode, options: SheetPageOptions) => {
      const entry = createEntry(node, options);
      const live = getLiveFlow();
      if (!live) {
        startFlow(entry);
        return;
      }
      if (live.presentation === "cover") {
        startFlow(entry, live.id);
        return;
      }
      const existingIndex = live.pages.findIndex(
        (page) => page.options.key === entry.options.key,
      );
      if (existingIndex >= 0) {
        fadeToPages(live, [...live.pages.slice(0, existingIndex), entry]);
        return;
      }
      pushEntry(live, entry);
    },
    [createEntry, fadeToPages, getLiveFlow, pushEntry, startFlow],
  );

  const replace = useCallback(
    (node: ReactNode, options: SheetPageOptions) => {
      const entry = createEntry(node, options);
      const live = getLiveFlow();
      if (!live) {
        startFlow(entry);
        return;
      }
      fadeToPages(live, [...live.pages.slice(0, -1), entry]);
    },
    [createEntry, fadeToPages, getLiveFlow, startFlow],
  );

  const pop = useCallback(() => {
    const live = getLiveFlow();
    if (!live) return;
    const nextLength = live.pages.length - 1;
    if (nextLength < 1) {
      markClosing(live.id);
      return;
    }
    popToLength(live, nextLength);
  }, [getLiveFlow, markClosing, popToLength]);

  const close = useCallback(() => {
    const root = getRootLiveFlow();
    if (root) markClosing(root.id);
    return waitForFlows(closingFlowIds());
  }, [closingFlowIds, getRootLiveFlow, markClosing, waitForFlows]);

  const isOpen = useCallback((key?: string) => {
    const liveFlows = flowsRef.current.filter((flow) => !flow.closing);
    if (liveFlows.length === 0) return false;
    if (key === undefined) return true;
    return liveFlows.some((flow) =>
      flow.pages.some((page) => page.options.key === key),
    );
  }, []);

  const openKeys = useCallback(
    () =>
      flowsRef.current
        .filter((flow) => !flow.closing)
        .flatMap((flow) => flow.pages.map((page) => page.options.key)),
    [],
  );

  const openWhenIdle = useCallback(
    (node: ReactNode, options: SheetPageOptions) => {
      if (isOpen(options.key)) return;
      idleRequestsRef.current = [
        ...idleRequestsRef.current.filter(
          (request) => request.options.key !== options.key,
        ),
        { node, options },
      ];
      setIdleRequestCount(idleRequestsRef.current.length);
    },
    [isOpen],
  );

  useEffect(() => {
    if (idleRequestCount === 0) return;
    if (flows.length > 0 || anySheetPresented || hasPresentedSheets()) return;
    const [nextRequest, ...rest] = idleRequestsRef.current;
    idleRequestsRef.current = rest;
    setIdleRequestCount(rest.length);
    if (nextRequest) open(nextRequest.node, nextRequest.options);
  }, [anySheetPresented, flows.length, idleRequestCount, open]);

  const setHostState = useCallback(
    (id: string, priority: number, focused: boolean) => {
      const nextHosts = [
        ...hostsRef.current.filter((host) => host.id !== id),
        { id, priority, focused },
      ];
      hostsRef.current = nextHosts;
      setHosts(nextHosts);
    },
    [],
  );

  const removeHost = useCallback(
    (id: string) => {
      const nextHosts = hostsRef.current.filter((host) => host.id !== id);
      hostsRef.current = nextHosts;
      setHosts(nextHosts);
      setTimeout(() => {
        if (hostsRef.current.some((host) => host.id === id)) return;
        for (const flow of flowsRef.current) {
          if (flow.hostId === id) finalizeFlow(flow.id);
        }
      }, 0);
    },
    [finalizeFlow],
  );

  useEffect(() => {
    const live = getRootLiveFlow();
    if (!live || live.hostId === activeHostId) return;
    if (live.presented) {
      markClosing(live.id);
      return;
    }
    updateFlow(live.id, (flow) => ({ ...flow, hostId: activeHostId }));
  }, [activeHostId, getRootLiveFlow, markClosing, updateFlow]);

  const markFlowPresented = useCallback(
    (flowId: number) => {
      clearPresentFallback(flowId);
      updateFlow(flowId, (flow) =>
        flow.presented ? flow : { ...flow, presented: true },
      );
    },
    [clearPresentFallback, updateFlow],
  );

  const endTransition = useCallback(
    (flowId: number, transitionId: number) => {
      updateFlow(flowId, (flow) =>
        flow.transition?.id === transitionId
          ? { ...flow, transition: null }
          : flow,
      );
    },
    [updateFlow],
  );

  const popFromGesture = useCallback(
    (flowId: number) => {
      updateFlow(flowId, (flow) =>
        flow.pages.length > 1
          ? { ...flow, pages: flow.pages.slice(0, -1), transition: null }
          : flow,
      );
    },
    [updateFlow],
  );

  const popPage = useCallback(
    (flowId: number, instanceId: number) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      if (!flow || flow.closing) return;
      const pageIndex = flow.pages.findIndex(
        (page) => page.instanceId === instanceId,
      );
      if (pageIndex < 0) return;
      if (pageIndex === 0) {
        markClosing(flowId);
        return;
      }
      popToLength(flow, pageIndex);
    },
    [markClosing, popToLength],
  );

  const replacePage = useCallback(
    (
      flowId: number,
      instanceId: number,
      node: ReactNode,
      options: SheetPageOptions,
    ) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      if (!flow || flow.closing) return;
      const pageIndex = flow.pages.findIndex(
        (page) => page.instanceId === instanceId,
      );
      if (pageIndex < 0) return;
      fadeToPages(flow, [
        ...flow.pages.slice(0, pageIndex),
        createEntry(node, options),
      ]);
    },
    [createEntry, fadeToPages],
  );

  const updatePageOptions = useCallback(
    (
      flowId: number,
      instanceId: number,
      changes: Partial<SheetPageOptions>,
    ) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      const page = flow?.pages.find(
        (candidate) => candidate.instanceId === instanceId,
      );
      if (!page) return;
      const changed = (Object.keys(changes) as (keyof SheetPageOptions)[]).some(
        (optionKey) => page.options[optionKey] !== changes[optionKey],
      );
      if (!changed) return;
      updateFlow(flowId, (target) => ({
        ...target,
        pages: target.pages.map((candidate) =>
          candidate.instanceId === instanceId
            ? { ...candidate, options: { ...candidate.options, ...changes } }
            : candidate,
        ),
      }));
    },
    [updateFlow],
  );

  const setPageTitle = useCallback(
    (flowId: number, instanceId: number, title: string) =>
      updatePageOptions(flowId, instanceId, { title }),
    [updatePageOptions],
  );

  const setPageDismissible = useCallback(
    (flowId: number, instanceId: number, dismissible: boolean) =>
      updatePageOptions(flowId, instanceId, { dismissible }),
    [updatePageOptions],
  );

  const setPageUnsaved = useCallback(
    (flowId: number, instanceId: number, unsaved: boolean) =>
      updatePageOptions(flowId, instanceId, { unsaved }),
    [updatePageOptions],
  );

  const setPageTransparent = useCallback(
    (flowId: number, instanceId: number, transparent: boolean) =>
      updatePageOptions(flowId, instanceId, { transparent }),
    [updatePageOptions],
  );

  const setPageSize = useCallback(
    (flowId: number, instanceId: number, size: SheetPageSize) =>
      updatePageOptions(flowId, instanceId, { size }),
    [updatePageOptions],
  );

  const pushOnFlow = useCallback(
    (flowId: number, node: ReactNode, options: SheetPageOptions) => {
      if (getLiveFlow()?.id !== flowId) return;
      show(node, options);
    },
    [getLiveFlow, show],
  );

  const stackOnFlow = useCallback(
    (flowId: number, node: ReactNode, options: SheetPageOptions) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      if (!flow || flow.closing) return;
      const entry = createEntry(node, options);
      const liveChild = flowsRef.current.find(
        (candidate) => candidate.parentFlowId === flowId && !candidate.closing,
      );
      if (liveChild) {
        fadeToPages(liveChild, [entry]);
        return;
      }
      startFlow(entry, flowId);
    },
    [createEntry, fadeToPages, startFlow],
  );

  const closeFlow = useCallback(
    (flowId: number) => {
      const flow = flowsRef.current.find(
        (candidate) => candidate.id === flowId,
      );
      if (!flow) return Promise.resolve();
      if (!flow.closing) {
        markClosing(flowId);
      }
      const stillClosing = flowsRef.current.some(
        (candidate) => candidate.id === flowId,
      );
      return waitForFlows(stillClosing ? new Set([flowId]) : new Set());
    },
    [markClosing, waitForFlows],
  );

  const contextValue = useMemo<SheetContextProps>(
    () => ({
      open,
      show,
      push: show,
      pop,
      replace,
      close,
      openWhenIdle,
      isOpen,
      openKeys,
    }),
    [open, show, pop, replace, close, openWhenIdle, isOpen, openKeys],
  );

  const hostContextValue = useMemo<SheetHostContextProps>(
    () => ({
      flows,
      setHostState,
      removeHost,
      markFlowPresented,
      requestFlowClose: markClosing,
      finalizeFlow,
      endTransition,
      popFromGesture,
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
    }),
    [
      flows,
      setHostState,
      removeHost,
      markFlowPresented,
      markClosing,
      finalizeFlow,
      endTransition,
      popFromGesture,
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
    ],
  );

  return (
    <SheetContext.Provider value={contextValue}>
      <SheetHostContext.Provider value={hostContextValue}>
        {children}
      </SheetHostContext.Provider>
    </SheetContext.Provider>
  );
};
