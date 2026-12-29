import { useAppStore } from "@hooks/useStores";
import { type APIButton, ButtonStyle } from "@mutualzz/types";
import type { Color } from "@mutualzz/ui-core";
import { Button } from "@mutualzz/ui-native";
import { openExternalLink } from "@utils/openExternalLink";
import { ArrowSquareOutIcon } from "phosphor-react-native";
import { ComponentEmoji } from "./ComponentEmoji";

const BUTTON_COLORS: Record<ButtonStyle, Color> = {
  [ButtonStyle.Primary]: "primary",
  [ButtonStyle.Secondary]: "neutral",
  [ButtonStyle.Success]: "success",
  [ButtonStyle.Danger]: "danger",
  [ButtonStyle.Link]: "neutral",
};

interface Props {
  button: APIButton;
  isBusy: boolean;
  isPending: boolean;
  onPress: (customId: string) => void;
}

export const MessageButton = ({
  button,
  isBusy,
  isPending,
  onPress,
}: Props) => {
  const app = useAppStore();
  const { emoji, label } = button;
  const isLink = button.style === ButtonStyle.Link;

  const press = () => {
    if (button.style === ButtonStyle.Link)
      void openExternalLink(app, button.url);
    else onPress(button.customId);
  };

  return (
    <Button
      size="sm"
      color={BUTTON_COLORS[button.style]}
      accessibilityLabel={label ?? emoji?.name}
      startDecorator={
        emoji && label ? <ComponentEmoji emoji={emoji} /> : undefined
      }
      endDecorator={isLink ? <ArrowSquareOutIcon /> : undefined}
      loading={isPending}
      disabled={button.disabled || (isBusy && !isLink)}
      style={{ maxWidth: "100%" }}
      onPress={press}
    >
      {label ?? (emoji && <ComponentEmoji emoji={emoji} />)}
    </Button>
  );
};
