import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { StyleSheet, View } from "react-native";

interface Props {
  mentionId: string;
}

export const DefaultMention = observer(({ mentionId }: Props) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.pill, { backgroundColor: `${theme.colors.info}22` }]}>
      <Typography level="body-sm" style={{ color: theme.colors.info }}>
        @{mentionId}
      </Typography>
    </View>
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
