import type {
  APIApplicationCommandChoice,
  APIModalAnswer,
  GatewayInteractionAutocompletePayload,
  GatewayInteractionDeferredPayload,
  GatewayInteractionModalCreatePayload,
  GatewayInteractionSuccessPayload,
  SentOptionValue,
} from "@mutualzz/types";
import { makeAutoObservable, observable } from "mobx";
import type { AppStore } from "./App.store";
import type { Message } from "./objects/Message";

const FIRST_ANSWER_MS = 4000;

interface AutocompleteRequest {
  commandId: string;
  subcommand: string[];
  options: { name: string; value: SentOptionValue }[];
  focused: { name: string; value: string };
}

interface WaitingInteraction {
  finish: (isAnswered: boolean) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class InteractionStore {
  modal: GatewayInteractionModalCreatePayload | null = null;

  private readonly waiting = new Map<string, WaitingInteraction>();
  private readonly waitingChoices = new Map<
    string,
    (choices: APIApplicationCommandChoice[] | null) => void
  >();
  private readonly ownIds = new Set<string>();
  private readonly earlyAnswers = new Set<string>();
  private readonly earlyModals = new Map<
    string,
    GatewayInteractionModalCreatePayload
  >();
  private readonly earlyDeferrals = new Map<
    string,
    GatewayInteractionDeferredPayload
  >();
  private readonly earlyChoices = new Map<
    string,
    APIApplicationCommandChoice[]
  >();
  private sendingCount = 0;

  constructor(private readonly app: AppStore) {
    makeAutoObservable<
      this,
      | "app"
      | "waiting"
      | "waitingChoices"
      | "ownIds"
      | "earlyAnswers"
      | "earlyModals"
      | "earlyDeferrals"
      | "earlyChoices"
      | "sendingCount"
    >(
      this,
      {
        app: false,
        modal: observable.ref,
        waiting: false,
        waitingChoices: false,
        ownIds: false,
        earlyAnswers: false,
        earlyModals: false,
        earlyDeferrals: false,
        earlyChoices: false,
        sendingCount: false,
      },
      { autoBind: true },
    );
  }

  clear() {
    this.waiting.forEach(({ finish }) => finish(false));
    this.waitingChoices.forEach((finish) => finish(null));
    this.ownIds.clear();
    this.earlyAnswers.clear();
    this.earlyModals.clear();
    this.earlyDeferrals.clear();
    this.earlyChoices.clear();
    this.modal = null;
  }

  interactWithComponent(message: Message, customId: string, values?: string[]) {
    return this.send(
      `/channels/${message.channelId}/messages/${message.id}/interactions`,
      { customId, values },
    );
  }

  submitModal(
    interactionId: string,
    submission: { values: APIModalAnswer[] } | FormData,
  ) {
    return this.send(`/interactions/modals/${interactionId}`, submission);
  }

  async requestChoices(channelId: string, request: AutocompleteRequest) {
    const { id, choices } = await this.start(
      `/channels/${channelId}/interactions/autocomplete`,
      request,
    );
    this.ownIds.delete(id);

    const answer = choices ?? (await this.waitForChoices(id));
    if (!answer) throw new Error("The bot didn't send choices");
    return answer;
  }

  async start(path: string, body: object) {
    this.sendingCount += 1;

    try {
      const { id } =
        body instanceof FormData
          ? await this.app.rest.postFormData<{ id: string }>(path, body)
          : await this.app.rest.post<{ id: string }>(path, body);
      this.ownIds.add(id);

      const earlyModal = this.earlyModals.get(id);
      if (earlyModal) this.showModal(earlyModal);
      return {
        id,
        isAnswered: this.earlyAnswers.has(id),
        deferral: this.earlyDeferrals.get(id),
        choices: this.earlyChoices.get(id),
      };
    } finally {
      this.sendingCount -= 1;
      if (this.sendingCount === 0) {
        this.earlyAnswers.clear();
        this.earlyModals.clear();
        this.earlyDeferrals.clear();
        this.earlyChoices.clear();
      }
    }
  }

  handleSuccess({ id }: GatewayInteractionSuccessPayload) {
    const waiting = this.waiting.get(id);
    if (waiting) waiting.finish(true);
    else if (this.sendingCount > 0) this.earlyAnswers.add(id);
  }

  handleDeferred(payload: GatewayInteractionDeferredPayload) {
    const waiting = this.waiting.get(payload.id);
    if (waiting) {
      this.app.commands.showThinking(payload);
      waiting.finish(true);
    } else if (this.sendingCount > 0)
      this.earlyDeferrals.set(payload.id, payload);
  }

  handleAutocomplete({ id, choices }: GatewayInteractionAutocompletePayload) {
    const finish = this.waitingChoices.get(id);
    if (finish) finish(choices);
    else if (this.sendingCount > 0) this.earlyChoices.set(id, choices);
  }

  handleModalCreate(payload: GatewayInteractionModalCreatePayload) {
    if (this.ownIds.has(payload.id)) this.showModal(payload);
    else if (this.sendingCount > 0) this.earlyModals.set(payload.id, payload);
  }

  closeModal(interactionId: string) {
    if (this.modal?.id === interactionId) this.modal = null;
  }

  private showModal(payload: GatewayInteractionModalCreatePayload) {
    this.ownIds.delete(payload.id);
    this.modal = payload;
  }

  private async send(path: string, body: object) {
    const { id, isAnswered, deferral } = await this.start(path, body);
    if (isAnswered) return true;
    if (!deferral) return this.waitForAnswer(id);

    this.app.commands.showThinking(deferral);
    return true;
  }

  private waitForChoices(id: string) {
    return new Promise<APIApplicationCommandChoice[] | null>((resolve) => {
      const finish = (choices: APIApplicationCommandChoice[] | null) => {
        clearTimeout(timer);
        this.waitingChoices.delete(id);
        resolve(choices);
      };
      const timer = setTimeout(() => finish(null), FIRST_ANSWER_MS);
      this.waitingChoices.set(id, finish);
    });
  }

  private waitForAnswer(id: string) {
    return new Promise<boolean>((resolve) => {
      const finish = (isAnswered: boolean) => {
        clearTimeout(this.waiting.get(id)?.timer);
        this.waiting.delete(id);
        resolve(isAnswered);
      };
      const timer = setTimeout(() => finish(false), FIRST_ANSWER_MS);
      this.waiting.set(id, { finish, timer });
    });
  }
}
