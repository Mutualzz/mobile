import type { Snowflake } from "@mutualzz/types";
import { type APIMessage, MessageType } from "@mutualzz/types";
import {
  type IObservableArray,
  makeAutoObservable,
  observable,
  runInAction,
} from "mobx";
import type { AppStore } from "./App.store";
import { Message, type MessageLike } from "./objects/Message";
import type { User } from "./objects/User";
import { omitBooleanRelations } from "@utils/apiRelations";

export interface MessageGroup {
  author: User;
  messages: MessageLike[];
  createdAt: Date;
  showDateSeparator: boolean;
  blockedCount?: number;
  isBlockedExpanded?: boolean;
}

const PAGE_SIZE = 50;
const INITIAL_RETRY_DELAYS_MS = [1000, 2000, 4000];
const PAGE_RETRY_DELAY_MS = 5000;

interface HistoryWindow {
  startId: Snowflake;
  endId: Snowflake;
  hasOlder: boolean;
}

const isBefore = (first: Snowflake, second: Snowflake) =>
  BigInt(first) < BigInt(second);

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const isSameDay = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

const hasInteraction = (message: MessageLike) =>
  message instanceof Message && !!message.interaction;

const isEphemeral = (message: MessageLike) =>
  message instanceof Message && message.isEphemeral;

const groupMessages = (newestFirstMessages: MessageLike[]) =>
  newestFirstMessages.reduce<MessageGroup[]>((groups, message) => {
    const lastGroup = groups[groups.length - 1];
    const lastMessage = lastGroup?.messages[lastGroup.messages.length - 1];
    if (
      lastMessage &&
      lastMessage.author?.id === message.author?.id &&
      lastMessage.type === message.type &&
      message.type === MessageType.Default &&
      !hasInteraction(lastMessage) &&
      isEphemeral(lastMessage) === isEphemeral(message) &&
      isSameDay(lastMessage.createdAt, message.createdAt) &&
      lastMessage.createdAt.getTime() - message.createdAt.getTime() <=
        10 * 60 * 1000
    ) {
      lastGroup.messages.push(message);
      lastGroup.createdAt = message.createdAt;
    } else {
      groups.push({
        author: message.author!,
        messages: [message],
        createdAt: message.createdAt,
        showDateSeparator: false,
      });
    }
    return groups;
  }, []);

export class MessageStore {
  private readonly app: AppStore;
  private readonly channelId: Snowflake;

  private readonly messages: IObservableArray<Message>;
  expandedBlockedIds = observable.set<Snowflake>();
  isLoadingOlder = false;
  isLoadingNewer = false;
  hasLoaded = false;
  historyWindow: HistoryWindow | null = null;
  viewVersion = 0;
  generation = 0;
  private liveStartId: Snowflake | null = null;
  private hasOlderLive = true;
  private initialLoad: Promise<void> | null = null;

  constructor(app: AppStore, channelId: Snowflake) {
    this.app = app;
    this.channelId = channelId;

    this.messages = observable.array([]);

    makeAutoObservable(this, {}, { autoBind: true });
  }

  get hasOlder() {
    return this.historyWindow?.hasOlder ?? this.hasOlderLive;
  }

  get hasNewer() {
    return !!this.historyWindow;
  }

  get visible(): MessageLike[] {
    const { historyWindow, liveStartId } = this;

    if (historyWindow)
      return this.messages.filter(
        (message) =>
          !isBefore(message.id, historyWindow.startId) &&
          !isBefore(historyWindow.endId, message.id),
      );

    return [
      ...this.messages.filter(
        (message) => !liveStartId || !isBefore(message.id, liveStartId),
      ),
      ...this.app.queue.get(this.channelId),
    ];
  }

  async fetchPage(query: Record<string, Snowflake>) {
    const page = await this.app.rest.get<APIMessage[]>(
      `/channels/${this.channelId}/messages`,
      { limit: PAGE_SIZE, includeBlocked: true, ...query },
    );
    return [...page].sort((first, second) =>
      isBefore(first.id, second.id) ? -1 : 1,
    );
  }

  async fetchInitialPage() {
    for (const delay of INITIAL_RETRY_DELAYS_MS) {
      try {
        return await this.fetchPage({});
      } catch {
        await wait(delay);
      }
    }
    return this.fetchPage({});
  }

  async fetchNextPage(query: Record<string, Snowflake>) {
    try {
      return await this.fetchPage(query);
    } catch (error) {
      await wait(PAGE_RETRY_DELAY_MS);
      throw error;
    }
  }

  async runInitialLoad() {
    const generation = this.generation;

    try {
      const page = await this.fetchInitialPage();
      if (generation !== this.generation) return;

      runInAction(() => {
        this.addAll(page);
        this.liveStartId = page[0]?.id ?? null;
        this.hasOlderLive = page.length >= PAGE_SIZE;
        this.hasLoaded = true;
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.initialLoad = null;
        });
    }
  }

  async loadInitial() {
    if (this.hasLoaded) return;

    this.initialLoad ??= this.runInitialLoad();
    await this.initialLoad;
  }

  async loadOlder() {
    const startId = this.historyWindow?.startId ?? this.liveStartId;
    if (!startId || !this.hasOlder || this.isLoadingOlder) return;

    const { generation } = this;
    this.isLoadingOlder = true;

    try {
      const page = await this.fetchNextPage({ before: startId });
      const currentStartId = this.historyWindow?.startId ?? this.liveStartId;
      if (generation !== this.generation || startId !== currentStartId) return;

      runInAction(() => {
        this.addAll(page);
        const oldestId = page[0]?.id;
        const isLastPage = page.length < PAGE_SIZE;

        if (this.historyWindow) {
          if (oldestId) this.historyWindow.startId = oldestId;
          if (!oldestId || isLastPage) this.historyWindow.hasOlder = false;
        } else {
          if (oldestId) this.liveStartId = oldestId;
          if (!oldestId || isLastPage) this.hasOlderLive = false;
        }
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.isLoadingOlder = false;
        });
    }
  }

  async loadNewer() {
    const endId = this.historyWindow?.endId;
    if (!endId || !this.hasLoaded || this.isLoadingNewer) return;

    const { generation } = this;
    this.isLoadingNewer = true;

    try {
      const page = await this.fetchNextPage({ after: endId });
      if (generation !== this.generation) return;

      runInAction(() => {
        if (this.historyWindow?.endId !== endId) return;
        this.addAll(page);

        const newestId = page[page.length - 1]?.id;
        const reachedLive =
          !newestId ||
          newestId === endId ||
          !this.liveStartId ||
          !isBefore(newestId, this.liveStartId);

        if (reachedLive) this.joinLive(this.historyWindow.startId);
        else this.historyWindow.endId = newestId;
      });
    } finally {
      if (generation === this.generation)
        runInAction(() => {
          this.isLoadingNewer = false;
        });
    }
  }

  async jumpTo(id: Snowflake) {
    this.expandedBlockedIds.add(id);

    if (this.visible.some((message) => message.id === id)) return true;

    await this.loadInitial();
    if (this.visible.some((message) => message.id === id)) return true;

    if (this.has(id) && this.liveStartId && !isBefore(id, this.liveStartId)) {
      this.jumpToPresent();
      return true;
    }

    const generation = this.generation;
    const page = await this.fetchPage({ around: id });
    if (generation !== this.generation) return false;
    if (!page.some((message) => message.id === id)) return false;

    runInAction(() => {
      const startId = page[0].id;
      const endId = page[page.length - 1].id;

      this.addAll(page);
      this.historyWindow = { startId, endId, hasOlder: true };
      this.viewVersion += 1;

      if (this.liveStartId && !isBefore(endId, this.liveStartId))
        this.joinLive(startId);
    });
    return true;
  }

  jumpToPresent() {
    if (!this.historyWindow) return;
    this.historyWindow = null;
    this.viewVersion += 1;
  }

  joinLive(startId: Snowflake) {
    if (!this.liveStartId || isBefore(startId, this.liveStartId)) {
      this.liveStartId = startId;
      this.hasOlderLive = this.historyWindow?.hasOlder ?? true;
    }
    this.historyWindow = null;
  }

  prune(keepCount: number) {
    this.historyWindow = null;
    this.expandedBlockedIds.clear();

    const { liveStartId } = this;
    const live = this.messages
      .filter((message) => !liveStartId || !isBefore(message.id, liveStartId))
      .sort((first, second) => (isBefore(first.id, second.id) ? -1 : 1));
    const kept = live.slice(-keepCount);

    if (kept.length < live.length && this.hasLoaded) {
      this.liveStartId = kept[0].id;
      this.hasOlderLive = true;
    }

    if (kept.length < this.messages.length) this.messages.replace(kept);
  }

  clear() {
    this.generation += 1;
    this.messages.clear();
    this.liveStartId = null;
    this.hasOlderLive = true;
    this.historyWindow = null;
    this.hasLoaded = false;
    this.initialLoad = null;
    this.expandedBlockedIds.clear();
    this.isLoadingOlder = false;
    this.isLoadingNewer = false;
  }

  add(message: APIMessage) {
    const data = omitBooleanRelations(message, ["author", "channel", "space"]);
    const existing = this.get(data.id);
    if (existing) return existing;

    const newMessage = new Message(this.app, data);
    this.messages.push(newMessage);
    return newMessage;
  }

  addAll(messages: APIMessage[]) {
    return messages.map((message) => this.add(message));
  }

  get(id: string) {
    return this.messages.find((message) => message.id === id);
  }

  has(id: string) {
    return this.messages.some((message) => message.id === id);
  }

  remove(id: Snowflake) {
    const message = this.get(id);
    if (!message) return;
    this.messages.remove(message);
  }

  removeBulk(ids: Snowflake[]) {
    ids.forEach((id) => this.remove(id));
  }

  update(message: APIMessage) {
    const data = omitBooleanRelations(message, ["author", "channel", "space"]);
    const oldMessage = this.get(data.id);
    if (!oldMessage) return;

    oldMessage.update(data);
  }

  get count() {
    return this.messages.length;
  }

  get groups(): MessageGroup[] {
    const sortedMessages: MessageLike[] = [...this.visible].sort(
      (first, second) => second.createdAt.getTime() - first.createdAt.getTime(),
    );

    const groups: MessageGroup[] = [];
    let pendingMessages: MessageLike[] = [];
    const flushPending = () => {
      groups.push(...groupMessages(pendingMessages));
      pendingMessages = [];
    };

    let index = 0;
    while (index < sortedMessages.length) {
      const blockedRun = this.getBlockedRun(sortedMessages, index);
      if (blockedRun.length === 0) {
        pendingMessages.push(sortedMessages[index]);
        index += 1;
        continue;
      }

      flushPending();
      const oldestMessage = blockedRun[blockedRun.length - 1];
      const isBlockedExpanded = blockedRun.some((message) =>
        this.expandedBlockedIds.has(message.id),
      );
      if (isBlockedExpanded) groups.push(...groupMessages(blockedRun));
      groups.push({
        author: oldestMessage.author!,
        messages: blockedRun,
        createdAt: oldestMessage.createdAt,
        showDateSeparator: false,
        blockedCount: blockedRun.length,
        isBlockedExpanded,
      });
      index += blockedRun.length;
    }
    flushPending();

    groups.forEach((group, groupIndex) => {
      const olderGroup = groups[groupIndex + 1];
      group.showDateSeparator =
        !olderGroup ||
        !isSameDay(olderGroup.messages[0].createdAt, group.createdAt);
    });

    return groups;
  }

  getBlockedRun(newestFirstMessages: MessageLike[], startIndex: number) {
    const run: MessageLike[] = [];

    for (let index = startIndex; index < newestFirstMessages.length; index++) {
      const message = newestFirstMessages[index];
      const isHidden =
        (message.type === MessageType.Default ||
          message.type === MessageType.Reply) &&
        !!message.authorId &&
        this.app.relationships.isBlocked(message.authorId);

      if (
        !isHidden ||
        (run.length > 0 && !isSameDay(run[0].createdAt, message.createdAt))
      )
        break;
      run.push(message);
    }

    return run;
  }

  toggleBlocked(runMessages: MessageLike[]) {
    const isExpanded = runMessages.some((message) =>
      this.expandedBlockedIds.has(message.id),
    );
    if (isExpanded) {
      runMessages.forEach((message) =>
        this.expandedBlockedIds.delete(message.id),
      );
      return;
    }
    const oldestMessage = runMessages[runMessages.length - 1];
    if (oldestMessage) this.expandedBlockedIds.add(oldestMessage.id);
  }

  get all() {
    return this.messages;
  }

  async resolve(channelId: string, id: string, force = false) {
    if (this.has(id) && !force) return this.get(id);
    const message = await this.app.rest.get<APIMessage>(
      `/channels/${channelId}/messages/${id}`,
    );
    if (!message) return undefined;
    if (this.has(message.id)) {
      this.update(message);
      return this.get(message.id);
    }
    return this.add(message);
  }
}
