import { Paper } from "@components/Paper";
import { Box, Typography } from "@mutualzz/ui-native";

interface Props {
  rules: string[];
}

export const SpaceRulesList = ({ rules }: Props) => (
  <Box gap={1}>
    {rules.map((rule, index) => (
      <Paper
        key={index}
        variant="outlined"
        px={2}
        py={1.5}
        gap={1.5}
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          borderRadius: 12,
        }}
      >
        <Typography level="body-md" weight={700} style={{ flexShrink: 0 }}>
          {index + 1}.
        </Typography>
        <Typography level="body-md" style={{ flex: 1, minWidth: 0 }}>
          {rule}
        </Typography>
      </Paper>
    ))}
  </Box>
);
