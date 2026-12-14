import { Paper } from "@components/Paper";
import { useOpenThread } from "@hooks/useOpenThread";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Message } from "@stores/objects/Message";
import { observer } from "mobx-react-lite";
import { CaretRightIcon, ChatsCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

const CHIP_MAX_WIDTH = 480;

export const ThreadChip = observer(({ message }: { message: Message }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const openThread = useOpenThread();
  const liveThread = app.channels.threadForStarterMessage(message.id);
  const summary = message.threadSummary;
  const threadId = liveThread?.id ?? summary?.id;
  if (!threadId) return null;

  const name = liveThread?.name ?? summary?.name ?? "";
  const messageCount =
    liveThread?.thread?.messageCount ?? summary?.messageCount ?? 0;
  const iconColor = theme.typography.colors.primary;

  return (
    <Pressable
      onPress={() => void openThread(threadId)}
      accessibilityRole="button"
      accessibilityLabel={`${t("threads.open")}, ${name}`}
      style={{ maxWidth: CHIP_MAX_WIDTH, alignSelf: "flex-start" }}
    >
      <Paper
        elevation={app.settings?.preferEmbossed ? 3 : 1}
        px={2}
        py={1.25}
        my={0.5}
        gap={1.5}
        style={{
          borderRadius: 8,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <ChatsCircleIcon size={18} weight="fill" color={iconColor} />
        <Box flexShrink={1} minWidth={0}>
          <Typography level="body-sm" weight={700} numberOfLines={1}>
            {name}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("threads.messages", { count: messageCount })}
          </Typography>
        </Box>
        <CaretRightIcon size={16} weight="bold" color={iconColor} />
      </Paper>
    </Pressable>
  );
});
