import type { Message } from "@stores/objects/Message";
import { makeAutoObservable, observable } from "mobx";
import { AccessibilityInfo } from "react-native";

export type ToastKind = "success" | "error" | "info" | "message";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  chatMessage?: Message;
  durationMs: number;
  timerStartedAt: number;
}

const TOAST_DURATION_MS = 3500;
const MESSAGE_TOAST_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 3;

export class ToastStore {
  toasts: Toast[] = [];
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  constructor() {
    makeAutoObservable<ToastStore, "nextId" | "timers">(
      this,
      { nextId: false, timers: false, toasts: observable.shallow },
      { autoBind: true },
    );
  }

  show(message: string, kind: ToastKind = "info") {
    const text = message.trim();
    if (!text) return;

    const duplicate = this.toasts.find(
      (toast) => toast.kind === kind && toast.message === text,
    );
    if (duplicate) {
      this.toasts = this.toasts.map((toast) =>
        toast.id === duplicate.id
          ? { ...toast, timerStartedAt: Date.now() }
          : toast,
      );
      this.startTimer(duplicate.id);
      return;
    }

    const toast: Toast = {
      id: this.nextId,
      kind,
      message: text,
      durationMs: TOAST_DURATION_MS,
      timerStartedAt: Date.now(),
    };
    this.nextId += 1;
    this.toasts.push(toast);

    while (this.toasts.length > MAX_VISIBLE_TOASTS) {
      this.dismiss(this.toasts[0].id);
    }

    this.startTimer(toast.id);
    AccessibilityInfo.announceForAccessibility(text);
  }

  success(message: string) {
    this.show(message, "success");
  }

  error(message: string) {
    this.show(message, "error");
  }

  info(message: string) {
    this.show(message, "info");
  }

  showMessage(chatMessage: Message, accessibilityText: string) {
    const existing = this.toasts.find(
      (toast) => toast.chatMessage?.channelId === chatMessage.channelId,
    );
    if (existing) this.dismiss(existing.id);

    const toast: Toast = {
      id: this.nextId,
      kind: "message",
      message: accessibilityText,
      chatMessage,
      durationMs: MESSAGE_TOAST_DURATION_MS,
      timerStartedAt: Date.now(),
    };
    this.nextId += 1;
    this.toasts.push(toast);

    while (this.toasts.length > MAX_VISIBLE_TOASTS) {
      this.dismiss(this.toasts[0].id);
    }

    this.startTimer(toast.id, MESSAGE_TOAST_DURATION_MS);
    AccessibilityInfo.announceForAccessibility(accessibilityText);
  }

  dismiss(id: number) {
    const timer = this.timers.get(id);
    if (timer) clearTimeout(timer);
    this.timers.delete(id);
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
  }

  private startTimer(id: number, durationMs = TOAST_DURATION_MS) {
    const existingTimer = this.timers.get(id);
    if (existingTimer) clearTimeout(existingTimer);
    this.timers.set(
      id,
      setTimeout(() => this.dismiss(id), durationMs),
    );
  }
}
