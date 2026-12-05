import type {
  APIMobileProfileBlock,
  APIProfileBlock,
  APIUserProfile,
} from "@mutualzz/types";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { UserProfile } from "@stores/objects/UserProfile";
import { observable, runInAction } from "mobx";
import type {
  ProfileWidgetsEditorHistory,
  WidgetBlocksUpdate,
} from "./ProfileWidgetsEditorView";

export interface SpaceWidgetsSession {
  spaceId: string;
  blocks: APIMobileProfileBlock[];
  mainBlocks: APIMobileProfileBlock[];
  desktopBlocks: readonly APIProfileBlock[];
  profile: UserProfile;
  previewProfile: APIUserProfile;
  member: SpaceMember | null;
  history: ProfileWidgetsEditorHistory;
  saving: boolean;
  canSave: boolean;
  changeBlocks: (
    update: WidgetBlocksUpdate,
    options?: { separate?: boolean },
  ) => void;
  save: () => void;
}

const currentSession = observable.box<SpaceWidgetsSession | null>(null, {
  deep: false,
});

export const getSpaceWidgetsSession = () => currentSession.get();

export const setSpaceWidgetsSession = (session: SpaceWidgetsSession | null) =>
  runInAction(() => currentSession.set(session));

export const clearSpaceWidgetsSession = (spaceId: string) => {
  if (currentSession.get()?.spaceId === spaceId) setSpaceWidgetsSession(null);
};
