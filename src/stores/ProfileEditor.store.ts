import {
  draftHistoryReducer,
  type DraftHistoryAction,
  type DraftHistoryState,
  type DraftUpdate,
} from "@hooks/useDraftHistory";
import type { APIMobileProfileBlock } from "@mutualzz/types";
import type { MainProfileForm } from "@utils/profileEditorForm";
import { makeAutoObservable, observable } from "mobx";

const EMPTY_HISTORY: DraftHistoryState<MainProfileForm> = {
  past: [],
  present: null,
  future: [],
  lastChangeAt: 0,
};

export class ProfileEditorStore {
  history: DraftHistoryState<MainProfileForm> = EMPTY_HISTORY;
  appliedSnapshot: string | null = null;
  saving = false;

  constructor() {
    makeAutoObservable(this, { history: observable.ref }, { autoBind: true });
  }

  get form() {
    return this.history.present;
  }

  get canUndo() {
    return this.history.past.length > 0;
  }

  get canRedo() {
    return this.history.future.length > 0;
  }

  private dispatch(action: DraftHistoryAction<MainProfileForm>) {
    this.history = draftHistoryReducer(this.history, action);
  }

  setForm(
    update: DraftUpdate<MainProfileForm>,
    options?: { separate?: boolean },
  ) {
    this.dispatch({
      type: "set",
      update,
      now: Date.now(),
      separate: options?.separate ?? false,
    });
  }

  updateMobileBlocks(
    update: (current: APIMobileProfileBlock[]) => APIMobileProfileBlock[],
    options?: { separate?: boolean },
  ) {
    this.setForm(
      (current) =>
        current
          ? { ...current, mobileBlocks: update(current.mobileBlocks) }
          : current,
      options,
    );
  }

  reset(form: MainProfileForm | null) {
    this.dispatch({ type: "reset", draft: form });
  }

  load(form: MainProfileForm) {
    this.reset(form);
    this.appliedSnapshot = JSON.stringify(form);
  }

  setSaving(saving: boolean) {
    this.saving = saving;
  }

  undo() {
    this.dispatch({ type: "undo" });
  }

  redo() {
    this.dispatch({ type: "redo" });
  }
}
