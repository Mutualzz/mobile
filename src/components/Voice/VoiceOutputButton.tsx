import {
  AnchoredPopover,
  useAnchoredPopover,
} from "@components/AnchoredPopover";
import { IconButton } from "@components/IconButton";
import { SheetRow } from "@components/Sheet/SheetRow";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import {
  DeviceMobileSpeakerIcon,
  HeadphonesIcon,
  SpeakerHighIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { type StyleProp, View, type ViewStyle } from "react-native";

interface Props {
  size?: number;
  padding?: number;
  variant?: "plain" | "soft";
  style?: StyleProp<ViewStyle>;
}

export function useVoiceOutputRows(onChosen?: () => void) {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { voice } = app;
  const headset = voice.headsetConnected && !voice.headsetBypassed;
  const hasHeadset = voice.headsetConnected || voice.headsetBypassed;

  const chooseSpeaker = (speakerOn: boolean) => {
    if (hasHeadset) voice.setHeadsetBypassed(true);
    else voice.setSpeakerOutput(speakerOn);
    onChosen?.();
  };

  const chooseHeadset = () => {
    if (voice.headsetBypassed) voice.setHeadsetBypassed(false);
    onChosen?.();
  };

  return [
    <SheetRow
      key="speaker"
      label={t("voice.controls.outputSpeaker")}
      icon={SpeakerHighIcon}
      selectionRole="radio"
      checked={voice.headsetBypassed || (voice.speakerOn && !headset)}
      disabled={headset && !voice.canBypassHeadset}
      onPress={() => chooseSpeaker(true)}
    />,
    <SheetRow
      key="phone"
      label={t("voice.controls.outputPhone")}
      icon={DeviceMobileSpeakerIcon}
      selectionRole="radio"
      checked={!voice.speakerOn && !hasHeadset}
      disabled={hasHeadset}
      onPress={() => chooseSpeaker(false)}
    />,
    ...(hasHeadset
      ? [
          <SheetRow
            key="headset"
            label={t("voice.controls.outputHeadset")}
            icon={HeadphonesIcon}
            selectionRole="radio"
            checked={headset}
            onPress={chooseHeadset}
          />,
        ]
      : []),
  ];
}

export const VoiceOutputButton = observer(
  ({ size = 22, padding = 11, variant = "plain", style }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const popover = useAnchoredPopover();
    const outputRows = useVoiceOutputRows(popover.close);
    const { voice } = app;

    if (!voice.audioRouteAvailable) return null;

    const headset = voice.headsetConnected && !voice.headsetBypassed;
    const speakerActive =
      voice.headsetBypassed || (voice.speakerOn && !headset);
    const outputLabel = t("voice.controls.audioOutput");

    return (
      <View ref={popover.anchorRef} collapsable={false}>
        <IconButton
          padding={padding}
          variant={speakerActive ? "solid" : variant}
          color={speakerActive ? "primary" : undefined}
          style={style}
          accessibilityLabel={outputLabel}
          accessibilityState={{ expanded: popover.isOpen }}
          onPress={popover.open}
        >
          {headset ? (
            <HeadphonesIcon size={size} weight="fill" />
          ) : (
            <SpeakerHighIcon size={size} weight="fill" />
          )}
        </IconButton>
        <AnchoredPopover
          anchor={popover.anchor}
          title={outputLabel}
          onClose={popover.close}
        >
          {outputRows}
        </AnchoredPopover>
      </View>
    );
  },
);
