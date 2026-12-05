import { makeAutoObservable, observable } from "mobx";

export interface DialogAction {
  label: string;
  danger?: boolean;
  onConfirm?: () => unknown;
}

export interface DialogRequest {
  title: string;
  description?: string;
  actions: DialogAction[];
  cancelLabel?: string;
}

export interface OpenDialog extends DialogRequest {
  id: number;
}

interface QueuedDialog {
  dialog: OpenDialog;
  resolve: (chosenIndex: number | null) => void;
}

export interface ConfirmDialogOptions {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}

export class DialogStore {
  current: OpenDialog | null = null;
  private currentResolve: ((chosenIndex: number | null) => void) | null = null;
  private readonly waiting: QueuedDialog[] = [];
  private nextId = 1;

  constructor() {
    makeAutoObservable<DialogStore, "currentResolve" | "waiting" | "nextId">(
      this,
      {
        current: observable.ref,
        currentResolve: false,
        waiting: false,
        nextId: false,
      },
      { autoBind: true },
    );
  }

  choose(request: DialogRequest): Promise<number | null> {
    return new Promise((resolve) => {
      const dialog: OpenDialog = { ...request, id: this.nextId };
      this.nextId += 1;

      if (this.current) {
        this.waiting.push({ dialog, resolve });
        return;
      }

      this.current = dialog;
      this.currentResolve = resolve;
    });
  }

  async confirm({
    title,
    description,
    confirmLabel,
    cancelLabel,
    danger,
  }: ConfirmDialogOptions) {
    const chosenIndex = await this.choose({
      title,
      description,
      cancelLabel,
      actions: [{ label: confirmLabel, danger }],
    });
    return chosenIndex === 0;
  }

  finish(dialogId: number, chosenIndex: number | null) {
    if (this.current?.id !== dialogId) return;

    const resolve = this.currentResolve;
    const next = this.waiting.shift() ?? null;
    this.current = next?.dialog ?? null;
    this.currentResolve = next?.resolve ?? null;
    resolve?.(chosenIndex);
  }

  dismissAll() {
    const resolvers = [
      this.currentResolve,
      ...this.waiting.map((queued) => queued.resolve),
    ];
    this.waiting.length = 0;
    this.current = null;
    this.currentResolve = null;
    for (const resolve of resolvers) resolve?.(null);
  }
}
