import { Button } from "@components/Button";
import { monospaceFontFamily } from "@components/Markdown/components/CodeBlock";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import * as Clipboard from "expo-clipboard";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  title: string;
  description: string;
  value: string | null;
  copyLabel: string;
  children?: ReactNode;
}

export const CopyCard = ({
  title,
  description,
  value,
  copyLabel,
  children,
}: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();

  const copyValue = async () => {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    app.toasts.success(t("applications.copied"));
  };

  return (
    <SettingsCard title={title} description={description}>
      {value ? (
        <Typography
          level="body-sm"
          selectable
          style={{ fontFamily: monospaceFontFamily }}
        >
          {value}
        </Typography>
      ) : null}
      <Box flexDirection="row" flexWrap="wrap" gap={2}>
        {value ? (
          <Button size="sm" variant="outlined" onPress={() => void copyValue()}>
            {copyLabel}
          </Button>
        ) : null}
        {children}
      </Box>
    </SettingsCard>
  );
};
