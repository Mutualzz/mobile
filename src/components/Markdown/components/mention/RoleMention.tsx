import type { ColorLike } from "@mutualzz/ui-core";
import { RoleName } from "@components/Role/RoleName";
import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  roleId: Snowflake;
  spaceId?: Snowflake | null;
}

export const RoleMention = observer(({ roleId, spaceId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");

  const role =
    (spaceId ? app.spaces.get(spaceId)?.roles.get(roleId) : undefined) ??
    app.spaces.findRole(roleId);

  if (!role) {
    return (
      <LinkPill>
        <Typography level="body-sm" textColor="secondary">
          @{t("mentions.unknownRole")}
        </Typography>
      </LinkPill>
    );
  }

  return (
    <Box style={[styles.pill, { backgroundColor: `${role.color}22` }]}>
      <RoleName
        name={role.name}
        spaceId={role.spaceId}
        prefix="@"
        level="body-sm"
        textColor={role.color as ColorLike}
      />
    </Box>
  );
});

const styles = StyleSheet.create({
  pill: {
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 1,
    overflow: "hidden",
  },
});
