import type { ColorLike } from "@mutualzz/ui-core";
import type { Role } from "@stores/objects/Role";
import { RoleName } from "@components/Role/RoleName";
import { RoleIcon } from "@components/Role/RoleIcon";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import {
  AutocompletePanel,
  AutocompleteRow,
} from "@components/Markdown/MarkdownInput/AutocompletePanel";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { MentionType, Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useScaledSquareSize } from "@utils/accessibilityLayout";

interface Candidate {
  id: string;
  displayName: string;
  mentionLabel: string;
  type: MentionType;
  userId?: Snowflake;
  role?: Role;
  iconRole?: Role | null;
}

interface Props {
  channel: Channel;
  search: string;
  onSelect: (type: MentionType, id: string, label: string) => void;
}

export const MentionAutocomplete = observer(
  ({ channel, search, onSelect }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const avatarSize = useScaledSquareSize(24);

    const space = channel.spaceId ? app.spaces.get(channel.spaceId) : null;
    const loadedMemberCount = space?.members.size ?? 0;

    useEffect(() => {
      if (space && search) space.members.search(search);
    }, [space, search]);

    const canMentionEveryone =
      space?.members.me?.hasPermission("MentionEveryone", channel) ?? false;

    const candidates = useMemo(() => {
      const userCandidates: Candidate[] = space
        ? [...space.members.all.values()].map((member) => {
            const label =
              member.user?.displayName ??
              member.user?.username ??
              member.userId;
            return {
              id: member.userId,
              displayName: label,
              mentionLabel: label,
              type: "user" as const,
              userId: member.userId,
              iconRole: member.iconRole,
            };
          })
        : channel.dmRecipientsList.map((user) => {
            const label = user.displayName ?? user.username ?? user.id;
            return {
              id: user.id,
              displayName: label,
              mentionLabel: label,
              type: "user" as const,
              userId: user.id,
            };
          });

      const roleCandidates: Candidate[] =
        space && space.roles
          ? space.roles.all
              .filter((role) => role.mentionable || canMentionEveryone)
              .filter((role) => role.id !== space.id)
              .map((role) => ({
                id: role.id,
                displayName: `@${markdownToPlainText(role.name)}`,
                mentionLabel: markdownToPlainText(role.name),
                type: "role" as const,
                role,
              }))
          : [];

      const specialCandidates: Candidate[] = [];
      if (canMentionEveryone && space) {
        if (search.toLowerCase().includes("everyone")) {
          specialCandidates.push({
            id: "everyone",
            displayName: "@everyone",
            mentionLabel: "everyone",
            type: "everyone",
          });
        }
        if (search.toLowerCase().includes("here")) {
          specialCandidates.push({
            id: "here",
            displayName: "@here",
            mentionLabel: "here",
            type: "here",
          });
        }
      }

      const lowerSearch = search.toLowerCase();

      return [...specialCandidates, ...userCandidates, ...roleCandidates]
        .filter((candidate) =>
          candidate.displayName.toLowerCase().includes(lowerSearch),
        )
        .slice(0, 8);
    }, [
      canMentionEveryone,
      channel.dmRecipientsList,
      search,
      space,
      loadedMemberCount,
    ]);

    if (candidates.length === 0) return null;

    const describe = (candidate: Candidate) => {
      if (candidate.type === "role") return t("mentions.notifyRole");
      if (candidate.type === "everyone") return t("mentions.notifyEveryone");
      if (candidate.type === "here") return t("mentions.notifyHere");
      return candidate.userId
        ? (app.users.get(candidate.userId)?.username ?? "")
        : "";
    };

    return (
      <AutocompletePanel
        title={
          search.length === 0
            ? t("mentions.members")
            : t("mentions.membersMatching", { query: search })
        }
      >
        {candidates.map((candidate) => (
          <AutocompleteRow
            key={`${candidate.type}:${candidate.id}`}
            accessibilityLabel={candidate.displayName}
            onPress={() =>
              onSelect(candidate.type, candidate.id, candidate.mentionLabel)
            }
            start={
              <>
                {candidate.type === "user" && candidate.userId ? (
                  <UserAvatar
                    user={app.users.get(candidate.userId)}
                    size={avatarSize}
                  />
                ) : null}
                {candidate.role ? (
                  <RoleName
                    name={candidate.role.name}
                    textColor={candidate.role.color as ColorLike}
                    spaceId={candidate.role.spaceId}
                    prefix="@"
                    level="body-sm"
                    textStyle={{ fontWeight: "600" }}
                  />
                ) : (
                  <Typography
                    level="body-sm"
                    weight={600}
                    truncate="single"
                    style={{ flexShrink: 1 }}
                  >
                    {candidate.displayName}
                  </Typography>
                )}
                {candidate.role ? (
                  <RoleIcon role={candidate.role} respectSetting={false} />
                ) : (
                  <RoleIcon role={candidate.iconRole} />
                )}
              </>
            }
            end={
              <Typography
                level="body-xs"
                textColor="secondary"
                numberOfLines={2}
                style={{ textAlign: "right" }}
              >
                {describe(candidate)}
              </Typography>
            }
          />
        ))}
      </AutocompletePanel>
    );
  },
);
