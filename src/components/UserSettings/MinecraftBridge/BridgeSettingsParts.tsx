import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { CheckCircleIcon, CircleIcon } from "phosphor-react-native";
import { type ReactNode, useState } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

export const ChecklistItem = ({
  done,
  label,
  onPress,
}: {
  done: boolean;
  label: string;
  onPress?: () => void;
}) => (
  <Pressable
    disabled={done || !onPress}
    onPress={onPress}
    style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
  >
    {done ? (
      <CheckCircleIcon weight="fill" size={18} />
    ) : (
      <CircleIcon size={18} />
    )}
    <Typography
      level="body-sm"
      textColor={done ? undefined : "muted"}
      weight={done ? "bold" : undefined}
    >
      {label}
    </Typography>
  </Pressable>
);

export const BridgeCard = observer(
  ({
    children,
    style,
  }: {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
  }) => {
    const app = useAppStore();
    return (
      <Paper
        style={[{ padding: 12, borderRadius: 12, gap: 10 }, style]}
        elevation={app.settings?.preferEmbossed ? 3 : 0}
      >
        {children}
      </Paper>
    );
  },
);

export const BridgeSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <BridgeCard>
    <Box style={{ gap: 2 }}>
      <Typography level="label-sm" weight="bold">
        {title}
      </Typography>
      {description && (
        <Typography level="body-xs" textColor="muted">
          {description}
        </Typography>
      )}
    </Box>
    {children}
  </BridgeCard>
);

export const useCopyFeedback = <TKind extends string>() => {
  const [copied, setCopied] = useState<TKind | null>(null);

  const copyText = async (text: string, kind: TKind) => {
    await Clipboard.setStringAsync(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 2000);
  };

  return { copied, copyText };
};
