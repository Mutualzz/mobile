import type { OnboardingDraft } from "@components/SpaceSettings/onboarding/onboardingDraft";
import type { APISpaceOnboarding } from "@mutualzz/types";
import { makeAutoObservable } from "mobx";
import { OnboardingSession } from "./onboardingSession";

interface ActivePreview {
  spaceId: string;
  onboarding: APISpaceOnboarding;
  draft: OnboardingDraft;
  session: OnboardingSession;
}

class OnboardingPreviewStore {
  active: ActivePreview | null = null;
  private returnDrafts = new Map<string, OnboardingDraft>();

  constructor() {
    makeAutoObservable(this);
  }

  start(
    spaceId: string,
    onboarding: APISpaceOnboarding,
    draft: OnboardingDraft,
  ) {
    this.active = {
      spaceId,
      onboarding,
      draft,
      session: new OnboardingSession(),
    };
  }

  exit() {
    if (this.active)
      this.returnDrafts.set(this.active.spaceId, this.active.draft);
    this.active = null;
  }

  cancel() {
    this.active = null;
  }

  returnDraftFor(spaceId: string) {
    return this.returnDrafts.get(spaceId) ?? null;
  }

  clearReturnDraft(spaceId: string) {
    this.returnDrafts.delete(spaceId);
  }

  previewFor(spaceId: string | undefined) {
    return this.active && this.active.spaceId === spaceId ? this.active : null;
  }
}

export const onboardingPreview = new OnboardingPreviewStore();
