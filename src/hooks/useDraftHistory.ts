import { useCallback, useReducer } from "react";

const HISTORY_LIMIT = 100;
const COALESCE_WINDOW_MS = 400;

export type DraftUpdate<Draft> =
  | Draft
  | null
  | ((current: Draft | null) => Draft | null);

export interface DraftHistoryState<Draft> {
  past: Draft[];
  present: Draft | null;
  future: Draft[];
  lastChangeAt: number;
}

export type DraftHistoryAction<Draft> =
  | { type: "set"; update: DraftUpdate<Draft>; now: number; separate: boolean }
  | { type: "reset"; draft: Draft | null }
  | { type: "undo" }
  | { type: "redo" };

export function draftHistoryReducer<Draft>(
  state: DraftHistoryState<Draft>,
  action: DraftHistoryAction<Draft>,
): DraftHistoryState<Draft> {
  switch (action.type) {
    case "set": {
      const nextDraft =
        typeof action.update === "function"
          ? (action.update as (current: Draft | null) => Draft | null)(
              state.present,
            )
          : action.update;
      if (nextDraft === state.present) return state;

      const shouldCoalesce =
        !action.separate &&
        action.now - state.lastChangeAt < COALESCE_WINDOW_MS;
      const past =
        state.present && !shouldCoalesce
          ? [...state.past, state.present].slice(-HISTORY_LIMIT)
          : state.past;

      return {
        past,
        present: nextDraft,
        future: [],
        lastChangeAt: action.separate ? 0 : action.now,
      };
    }
    case "undo": {
      const previousDraft = state.past.at(-1);
      if (!previousDraft) return state;
      return {
        past: state.past.slice(0, -1),
        present: previousDraft,
        future: state.present ? [state.present, ...state.future] : state.future,
        lastChangeAt: 0,
      };
    }
    case "redo": {
      const [nextDraft, ...remainingFuture] = state.future;
      if (!nextDraft) return state;
      return {
        past: state.present ? [...state.past, state.present] : state.past,
        present: nextDraft,
        future: remainingFuture,
        lastChangeAt: 0,
      };
    }
    case "reset":
      return { past: [], present: action.draft, future: [], lastChangeAt: 0 };
  }
}

export function useDraftHistory<Draft>(initialDraft: Draft | null = null) {
  const [history, dispatch] = useReducer(
    draftHistoryReducer<Draft>,
    undefined,
    () => ({ past: [], present: initialDraft, future: [], lastChangeAt: 0 }),
  );

  const setDraft = useCallback(
    (update: DraftUpdate<Draft>, options?: { separate?: boolean }) =>
      dispatch({
        type: "set",
        update,
        now: Date.now(),
        separate: options?.separate ?? false,
      }),
    [],
  );
  const resetDraft = useCallback(
    (draft: Draft | null) => dispatch({ type: "reset", draft }),
    [],
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  return {
    draft: history.present,
    setDraft,
    resetDraft,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
