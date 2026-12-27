import { type APISpaceGuide, SpaceGuideTodoAction } from "@mutualzz/types";
import { newDraftKey } from "../onboardingDraft";

export interface GuideImageFile {
  uri: string;
  mime: string;
}

export interface GuideTodoDraft {
  key: string;
  id?: string;
  title: string;
  channelId: string | null;
  action: SpaceGuideTodoAction;
  emojiUnicode: string | null;
  emojiId: string | null;
}

export interface GuideResourceDraft {
  key: string;
  id?: string;
  channelId: string | null;
  title: string;
  description: string;
  image: string | null;
  file: GuideImageFile | null;
}

export interface GuideDraft {
  enabled: boolean;
  welcomeAuthorId: string | null;
  welcomeMessage: string;
  todos: GuideTodoDraft[];
  resources: GuideResourceDraft[];
}

export const emptyTodo = (): GuideTodoDraft => ({
  key: newDraftKey(),
  title: "",
  channelId: null,
  action: SpaceGuideTodoAction.View,
  emojiUnicode: null,
  emojiId: null,
});

export const emptyResource = (): GuideResourceDraft => ({
  key: newDraftKey(),
  channelId: null,
  title: "",
  description: "",
  image: null,
  file: null,
});

export const toGuideDraft = (guide: APISpaceGuide): GuideDraft => ({
  enabled: guide.enabled,
  welcomeAuthorId: guide.welcomeAuthorId,
  welcomeMessage: guide.welcomeMessage,
  todos: guide.todos.map((todo) => ({
    key: todo.id,
    id: todo.id,
    title: todo.title,
    channelId: todo.channelId,
    action: todo.action,
    emojiUnicode: todo.emojiUnicode,
    emojiId: todo.emojiId,
  })),
  resources: guide.resources.map((resource) => ({
    key: resource.id,
    id: resource.id,
    channelId: resource.channelId,
    title: resource.title,
    description: resource.description ?? "",
    image: resource.image,
    file: null,
  })),
});

export const isTodoComplete = (todo: GuideTodoDraft) =>
  todo.title.trim().length > 0 && !!todo.channelId;

export const isResourceComplete = (resource: GuideResourceDraft) =>
  resource.title.trim().length > 0 && !!resource.channelId;

export const toGuideBody = (draft: GuideDraft) => ({
  enabled: draft.enabled,
  welcomeAuthorId: draft.welcomeAuthorId,
  welcomeMessage: draft.welcomeMessage.trim(),
  todos: draft.todos.map((todo) => ({
    ...(todo.id && { id: todo.id }),
    title: todo.title.trim(),
    channelId: todo.channelId ?? "",
    action: todo.action,
    emojiUnicode: todo.emojiUnicode,
    emojiId: todo.emojiId,
  })),
  resources: draft.resources.map((resource) => ({
    ...(resource.id && { id: resource.id }),
    channelId: resource.channelId ?? "",
    title: resource.title.trim(),
    description: resource.description.trim() || null,
    image: resource.image,
  })),
});

export const sameGuideDraft = (first: GuideDraft, second: GuideDraft) =>
  JSON.stringify(toGuideBody(first)) === JSON.stringify(toGuideBody(second)) &&
  first.resources.every((resource) => !resource.file) &&
  second.resources.every((resource) => !resource.file);
