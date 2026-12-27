import { makeAutoObservable } from "mobx";

export class OnboardingSession {
  stepIndex = 0;
  answers: Record<string, string[]> = {};

  constructor() {
    makeAutoObservable(this);
  }

  setStep(stepIndex: number) {
    this.stepIndex = stepIndex;
  }

  setAnswer(promptId: string, optionIds: string[]) {
    this.answers = { ...this.answers, [promptId]: optionIds };
  }

  get selectedOptionIds() {
    return Object.values(this.answers).flat();
  }
}

const liveSessions = new Map<string, OnboardingSession>();

export const getLiveOnboardingSession = (spaceId: string) => {
  let session = liveSessions.get(spaceId);
  if (!session) {
    session = new OnboardingSession();
    liveSessions.set(spaceId, session);
  }
  return session;
};

export const clearLiveOnboardingSession = (spaceId: string) =>
  liveSessions.delete(spaceId);
