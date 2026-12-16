import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { REST } from "@stores/REST.store";
import { CDNRoutes, ImageFormat } from "@mutualzz/types";
import {
  type ColorLike,
  createColor,
  dynamicElevation,
  randomColor,
} from "@mutualzz/ui-core";
import { Box, Switch, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledAvatarEditorSizes } from "@utils/accessibilityLayout";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable } from "react-native";

const DEFAULT_AVATAR_TYPES = [0, 1, 2, 3, 4, 5];

interface Props {
  saving: boolean;
  onSave: (type: number, color: string | null) => void;
}

export function AvatarDefaultsPanel({ saving, onSave }: Props) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const avatarSizes = useScaledAvatarEditorSizes();

  const [selectedType, setSelectedType] = useState<number | null>(null);
  const [customColor, setCustomColor] = useState<ColorLike | null>(null);

  const backgroundIsLight = customColor
    ? createColor(customColor).isLight()
    : theme.type === "light";
  const version: "light" | "dark" = backgroundIsLight ? "dark" : "light";
  const tileColor = String(
    customColor ?? dynamicElevation(theme.colors.surface, 10),
  );

  return (
    <Box style={{ gap: 16 }}>
      <Box
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 16,
        }}
      >
        {DEFAULT_AVATAR_TYPES.map((type) => {
          const selected = selectedType === type;

          return (
            <Pressable
              key={type}
              disabled={saving}
              onPress={() => setSelectedType(type)}
              accessibilityRole="button"
              accessibilityLabel={t("profile.avatar.presets.defaultAvatarAlt")}
              accessibilityState={{ selected }}
              style={{
                width: avatarSizes.tile,
                height: avatarSizes.tile,
                borderRadius: 9999,
                overflow: "hidden",
                backgroundColor: tileColor,
                borderWidth: selected ? 2 : 0,
                borderColor: theme.colors.primary,
              }}
            >
              <Image
                source={{
                  uri: REST.makeCDNUrl(
                    CDNRoutes.defaultUserAvatar(
                      type,
                      version,
                      128,
                      ImageFormat.PNG,
                    ),
                  ),
                }}
                style={{ width: "100%", height: "100%" }}
              />
            </Pressable>
          );
        })}
      </Box>

      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography level="body-sm">
          {t("profile.avatar.presets.customColor")}
        </Typography>
        <Switch
          checked={customColor !== null}
          disabled={saving}
          onChange={(enabled) =>
            setCustomColor(enabled ? randomColor("hex") : null)
          }
        />
      </Box>
      {customColor !== null && (
        <ColorInput
          pickerTitle={t("profile.avatar.presets.customColor")}
          value={customColor}
          onChange={(color) => setCustomColor(color)}
          fullWidth
        />
      )}

      <Button
        color="success"
        disabled={selectedType === null || saving}
        onPress={() => {
          if (selectedType === null) return;
          onSave(
            selectedType,
            customColor === null ? null : String(customColor),
          );
        }}
      >
        {tCommon("save")}
      </Button>
    </Box>
  );
}
