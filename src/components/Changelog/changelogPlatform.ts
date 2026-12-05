import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";

export const CHANGELOG_PLATFORM: ChangelogPlatform = "mobile";

export const changelogVersionFor = (
  changelog: APIChangelog,
  platform: ChangelogPlatform,
) =>
  ({
    desktop: changelog.desktopVersion,
    desktopRust: changelog.desktopRustVersion,
    mobile: changelog.mobileVersion,
  })[platform] ?? null;
