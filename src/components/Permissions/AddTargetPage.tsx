import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { RoleName } from "@components/Role/RoleName";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { makeOverwriteKey } from "@mutualzz/client";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { ShieldIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const MEMBER_PICKER_PAGE_SIZE = 50;
const TARGET_AVATAR_SIZE = 24;

export const AddTargetPage = observer(
  ({
    space,
    existingKeys,
    onPick,
  }: {
    space: Space | null | undefined;
    existingKeys: Set<string>;
    onPick: (id: string, kind: "role" | "member") => void;
  }) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const [search, setSearch] = useState("");

    useEffect(() => {
      space?.members.requestSome(MEMBER_PICKER_PAGE_SIZE);
    }, [space]);

    useEffect(() => {
      space?.members.search(search);
    }, [space, search]);

    const query = search.trim().toLowerCase();
    const roles =
      space?.roles.assignable.filter(
        (role) =>
          !existingKeys.has(makeOverwriteKey(role.id, "role")) &&
          (!query ||
            markdownToPlainText(role.name).toLowerCase().includes(query)),
      ) ?? [];
    const members =
      space?.members.all.filter(
        (member) =>
          !existingKeys.has(makeOverwriteKey(member.id, "member")) &&
          (!query ||
            member.displayName.toLowerCase().includes(query) ||
            member.user?.username.toLowerCase().includes(query)),
      ) ?? [];

    return (
      <SheetPage scrollable={false}>
        <View style={styles.body}>
          <InputDefault
            value={search}
            onChangeText={setSearch}
            placeholder={t("channels.searchTargets")}
          />
          <ScrollView
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <SheetSections>
              {roles.length > 0 ? (
                <SheetSection label={t("channels.permissions.roles")}>
                  {roles.map((role) => (
                    <SheetRow
                      key={role.id}
                      label={markdownToPlainText(role.name)}
                      labelNode={
                        <RoleName name={role.name} spaceId={role.spaceId} />
                      }
                      start={
                        <ShieldIcon
                          size={20}
                          weight="fill"
                          color={role.color || theme.colors.info}
                        />
                      }
                      onPress={() => onPick(role.id, "role")}
                    />
                  ))}
                </SheetSection>
              ) : null}
              {members.length > 0 ? (
                <SheetSection label={t("channels.permissions.members")}>
                  {members.map((member) => (
                    <SheetRow
                      key={member.id}
                      label={member.displayName}
                      description={
                        member.user ? `@${member.user.username}` : undefined
                      }
                      start={
                        <UserAvatar
                          user={member.user}
                          size={TARGET_AVATAR_SIZE}
                        />
                      }
                      onPress={() => onPick(member.id, "member")}
                    />
                  ))}
                </SheetSection>
              ) : null}
              {roles.length === 0 && members.length === 0 ? (
                <Typography level="body-sm" textColor="muted">
                  {t("channels.permissions.noResults")}
                </Typography>
              ) : null}
            </SheetSections>
          </ScrollView>
        </View>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  list: {
    flex: 1,
  },
});
