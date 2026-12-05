import type { APIUser, Snowflake } from "@mutualzz/types";
import { MAX_LINKS_PER_RESOLVE } from "@mutualzz/validators";
import { makeAutoObservable, observable, type ObservableMap } from "mobx";
import type { AppStore } from "./App.store";

const BATCH_DELAY_MS = 50;
const RETRY_DELAY_MS = 30_000;

interface ResolvedLinks {
  posts: { id: Snowflake; author?: APIUser | null }[];
  users: APIUser[];
}

export class LinkResolverStore {
  readonly postAuthors: ObservableMap<string, Snowflake> = observable.map();
  private readonly requestedPosts = new Set<string>();
  private readonly requestedUsers = new Set<string>();
  private queuedPosts: string[] = [];
  private queuedUsers: string[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly app: AppStore) {
    makeAutoObservable<
      this,
      | "app"
      | "requestedPosts"
      | "requestedUsers"
      | "queuedPosts"
      | "queuedUsers"
      | "flushTimer"
    >(
      this,
      {
        app: false,
        requestedPosts: false,
        requestedUsers: false,
        queuedPosts: false,
        queuedUsers: false,
        flushTimer: false,
      },
      { autoBind: true },
    );
  }

  clear() {
    this.postAuthors.clear();
    this.requestedPosts.clear();
    this.requestedUsers.clear();
    this.queuedPosts = [];
    this.queuedUsers = [];
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = null;
  }

  getPostAuthor(postId: Snowflake) {
    const authorId = this.postAuthors.get(postId);
    return (
      this.app.posts.get(postId)?.author ??
      (authorId ? this.app.users.get(authorId) : undefined)
    );
  }

  requestPost(postId: Snowflake) {
    if (this.requestedPosts.has(postId)) return;
    this.requestedPosts.add(postId);
    this.queuedPosts.push(postId);
    this.scheduleFlush();
  }

  requestUser(username: string) {
    const normalized = username.toLowerCase();
    if (this.requestedUsers.has(normalized)) return;
    this.requestedUsers.add(normalized);
    this.queuedUsers.push(normalized);
    this.scheduleFlush();
  }

  private scheduleFlush() {
    this.flushTimer ??= setTimeout(() => {
      this.flushTimer = null;
      void this.flush();
    }, BATCH_DELAY_MS);
  }

  private async flush() {
    const postIds = this.queuedPosts.splice(0, MAX_LINKS_PER_RESOLVE);
    const usernames = this.queuedUsers.splice(0, MAX_LINKS_PER_RESOLVE);
    if (this.queuedPosts.length > 0 || this.queuedUsers.length > 0)
      this.scheduleFlush();

    const result = await this.app.rest
      .post<ResolvedLinks>("/links/resolve", { postIds, usernames })
      .catch(() => null);
    if (!result) {
      setTimeout(() => {
        for (const postId of postIds) this.requestedPosts.delete(postId);
        for (const username of usernames) this.requestedUsers.delete(username);
      }, RETRY_DELAY_MS);
      return;
    }

    this.app.users.addAll(result.users);
    for (const { id, author } of result.posts)
      if (author) {
        this.app.users.add(author);
        this.setPostAuthor(id, author.id);
      }
  }

  private setPostAuthor(postId: Snowflake, authorId: Snowflake) {
    this.postAuthors.set(postId, authorId);
  }
}
