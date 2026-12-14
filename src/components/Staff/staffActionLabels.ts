import type { TFunction } from "i18next";

export const describeStaffAction = (action: string, t: TFunction<"staff">) => {
  const actionLabels: Record<string, string> = {
    "user.disable": t("auditActions.disabledAccount"),
    "user.enable": t("auditActions.enabledAccount"),
    "user.delete": t("auditActions.softDeletedAccount"),
    "user.hard_delete": t("auditActions.hardDeletedAccount"),
    "user.force_logout": t("auditActions.forcedLogout"),
    "user.session_revoke": t("auditActions.revokedSession"),
    "user.profile_update": t("auditActions.updatedProfile"),
    "user.warn": t("auditActions.warnedUser"),
    "user.restrict": t("auditActions.restrictedUser"),
    "user.restrict_lift": t("auditActions.liftedRestriction"),
    "space.lockdown_lift": t("auditActions.liftedSpaceLockdown"),
    "space.vanity_update": t("auditActions.changedSpaceVanity"),
    "space.application_reject": t("auditActions.rejectedApplication"),
    "child_safety.purge": t("auditActions.purgedQuarantine"),
    "child_safety.legal_hold": t("auditActions.placedLegalHold"),
    "child_safety.legal_hold_clear": t("auditActions.clearedLegalHold"),
    "child_safety.retry": t("auditActions.retriedReport"),
    "child_safety.link_signal_review": t("auditActions.reviewedLinkSignal"),
  };

  if (actionLabels[action]) return actionLabels[action];

  const flagMatch = action.match(/^user\.flag\.(.+)\.(grant|revoke)$/);
  if (flagMatch) {
    const [, flag, verb] = flagMatch;
    return verb === "grant"
      ? t("auditActions.grantedFlag", { flag })
      : t("auditActions.revokedFlag", { flag });
  }

  const spaceFlagMatch = action.match(/^space\.flag\.(.+)\.(grant|revoke)$/);
  if (spaceFlagMatch) {
    const [, flag, verb] = spaceFlagMatch;
    return verb === "grant"
      ? t("auditActions.grantedSpaceFlag", { flag })
      : t("auditActions.revokedSpaceFlag", { flag });
  }

  const nsfwMatch = action.match(/^nsfw\.(.+)\.(mark|unmark)$/);
  if (nsfwMatch) {
    const [, type, verb] = nsfwMatch;
    return verb === "mark"
      ? t("auditActions.markedNsfw", { type })
      : t("auditActions.unmarkedNsfw", { type });
  }

  const removedMediaMatch = action.match(/^content\.remove_media\.(.+)$/);
  if (removedMediaMatch)
    return t("auditActions.removedMedia", { type: removedMediaMatch[1] });

  const takedownMatch = action.match(/^content\.takedown\.(.+)$/);
  if (takedownMatch)
    return t("auditActions.tookDownContent", { type: takedownMatch[1] });

  if (action === "space.delete") return t("auditActions.shutDownSpace");
  if (action === "space.lockdown") return t("auditActions.lockedDownSpace");

  return action;
};
