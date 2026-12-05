import { IconButton } from "@components/IconButton";
import { useChatPanels } from "@contexts/ChatPanels.context";
import { ArrowLeftIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

const BACK_ICON_SIZE = 22;

export function MembersPanelBackButton() {
  const chatPanels = useChatPanels();
  const { t } = useTranslation("common");

  if (!chatPanels) return null;

  return (
    <IconButton
      padding={6}
      accessibilityLabel={t("back")}
      onPress={chatPanels.showChat}
    >
      <ArrowLeftIcon size={BACK_ICON_SIZE} weight="bold" />
    </IconButton>
  );
}
