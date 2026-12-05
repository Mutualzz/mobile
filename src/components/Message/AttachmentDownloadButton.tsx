import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import type { APIAttachment } from "@mutualzz/types";
import { CircularProgress } from "@mutualzz/ui-native";
import { shareAttachment } from "@utils/attachments";
import { DownloadSimpleIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  attachment: APIAttachment;
  iconSize?: number;
  color?: string;
}

export const AttachmentDownloadButton = ({
  attachment,
  iconSize = 16,
  color,
}: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const [downloading, setDownloading] = useState(false);

  const handlePress = async () => {
    if (downloading) return;
    setDownloading(true);
    await shareAttachment(app, attachment);
    setDownloading(false);
  };

  return (
    <IconButton
      variant="plain"
      size="sm"
      accessibilityLabel={t("media.download")}
      disabled={downloading}
      hitSlop={6}
      onPress={() => void handlePress()}
    >
      {downloading ? (
        <CircularProgress size="sm" />
      ) : (
        <DownloadSimpleIcon size={iconSize} color={color} />
      )}
    </IconButton>
  );
};
