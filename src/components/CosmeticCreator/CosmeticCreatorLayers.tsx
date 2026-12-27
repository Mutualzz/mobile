import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { frameCardRadius } from "@components/Cosmetics/cosmeticDraw";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { SettingsSliderRow } from "@components/UserSettings/SettingsField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import {
  CDNRoutes,
  COSMETIC_FRAME_MAX_CARD_RADIUS,
  COSMETIC_IMAGE_TYPES,
  COSMETIC_LAYER_TYPES_BY_KIND,
  type CosmeticAnimation,
  type CosmeticAnimationType,
  type CosmeticFillLayer,
  type CosmeticGlowLayer,
  type CosmeticImageLayer,
  type CosmeticKind,
  type CosmeticLayer,
  type CosmeticLayerType,
  type CosmeticOrbitLayer,
  type CosmeticRingLayer,
  type CosmeticRingStyle,
  type CosmeticShimmerLayer,
  type CosmeticSparklesLayer,
  MAX_COSMETIC_IMAGE_BYTES,
} from "@mutualzz/types";
import { type ColorLike, createColor, formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  ADDABLE_COSMETIC_LAYER_TYPES,
  type AddableCosmeticLayerType,
} from "@stores/CosmeticCreator.store";
import { REST } from "@stores/REST.store";
import { pickProfileImageForUpload } from "@utils/profileImagePicker";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CircleDashedIcon,
  DotsSixVerticalIcon,
  GradientIcon,
  type IconProps,
  ImageIcon,
  PlanetIcon,
  PlusIcon,
  ShootingStarIcon,
  ShuffleIcon,
  SparkleIcon,
  SunIcon,
  TrashIcon,
  XIcon,
} from "phosphor-react-native";
import { type ComponentType, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Sortable from "react-native-sortables";
import { CosmeticUploadNote } from "./CosmeticUploadNote";
import { useCosmeticActions } from "./useCosmetics";

const MAX_LAYERS = 8;
const MAX_RING_STOPS = 8;
const DEFAULT_DURATION_MS = 4000;
const NAMEPLATE_CONTRAST_TARGET = 4.5;
const LAYER_ROW_HEIGHT = 44;
const LAYER_ICON_SIZE = 16;

export const LAYER_ICONS: Record<
  CosmeticLayerType,
  ComponentType<IconProps>
> = {
  ring: CircleDashedIcon,
  glow: SunIcon,
  fill: GradientIcon,
  image: ImageIcon,
  sparkles: SparkleIcon,
  orbit: PlanetIcon,
  shimmer: ShootingStarIcon,
};

const layerIds = new WeakMap<CosmeticLayer, string>();
let nextLayerId = 0;

const getLayerId = (layer: CosmeticLayer) => {
  let layerId = layerIds.get(layer);
  if (!layerId) {
    layerId = `layer-${nextLayerId++}`;
    layerIds.set(layer, layerId);
  }
  return layerId;
};

type AnimationChoice = "none" | CosmeticAnimationType;

const nextAnimation = (
  choice: AnimationChoice,
  current: CosmeticAnimation | null | undefined,
): CosmeticAnimation | null =>
  choice === "none"
    ? null
    : {
        type: choice,
        durationMs: current?.durationMs ?? DEFAULT_DURATION_MS,
      };

const lowestContrast = (textColor: ColorLike, stops: string[]) => {
  const text = createColor(textColor);
  return Math.min(
    ...stops.map((stop) => text.contrast(createColor(stop as ColorLike))),
  );
};

const isAllowedImageType = (mimeType: string) =>
  (COSMETIC_IMAGE_TYPES as readonly string[]).includes(mimeType);

const useCosmeticImageUpload = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const actions = useCosmeticActions();
  const [uploading, setUploading] = useState(false);

  const pickAndUpload = async (
    kind: CosmeticKind,
    onUploaded: (assetId: string) => void,
  ) => {
    try {
      const picked = await pickProfileImageForUpload();
      if (!picked) return;
      if (!isAllowedImageType(picked.mime)) {
        app.toasts.error(
          t("cosmeticCreator.upload.formatsMobile", {
            megabytes: MAX_COSMETIC_IMAGE_BYTES / 1024 / 1024,
          }),
        );
        return;
      }
      setUploading(true);
      const asset = await actions.uploadImage(kind, {
        uri: picked.path,
        mimeType: picked.mime,
        name: picked.name,
      });
      onUploaded(asset.id);
    } catch (error) {
      app.toasts.error(
        formatRestError(error, t("cosmeticCreator.actionFailed")),
      );
    } finally {
      setUploading(false);
    }
  };

  return { uploading, pickAndUpload };
};

const FieldLabel = ({ children }: { children: string }) => (
  <Typography level="label-sm">{children}</Typography>
);

const ChoiceButtons = <Choice extends string>({
  label,
  value,
  choices,
  labelFor,
  disabledFor,
  onChange,
}: {
  label: string;
  value: Choice;
  choices: Choice[];
  labelFor: (choice: Choice) => string;
  disabledFor?: (choice: Choice) => boolean;
  onChange: (choice: Choice) => void;
}) => (
  <Box gap={1}>
    <FieldLabel>{label}</FieldLabel>
    <Box flexDirection="row" flexWrap="wrap" gap={0.75}>
      {choices.map((choice) => (
        <Button
          key={choice}
          size="sm"
          color="neutral"
          variant={choice === value ? "soft" : "plain"}
          disabled={disabledFor?.(choice)}
          accessibilityState={{ selected: choice === value }}
          onPress={() => onChange(choice)}
        >
          {labelFor(choice)}
        </Button>
      ))}
    </Box>
  </Box>
);

const AnimationFields = ({
  animation,
  choices,
  onChange,
}: {
  animation: CosmeticAnimation | null | undefined;
  choices: AnimationChoice[];
  onChange: (animation: CosmeticAnimation | null) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={3}>
      <ChoiceButtons
        label={t("cosmeticCreator.layers.animation")}
        value={animation?.type ?? "none"}
        choices={choices}
        labelFor={(choice) => t(`cosmeticCreator.layers.animations.${choice}`)}
        onChange={(choice) => onChange(nextAnimation(choice, animation))}
      />
      {animation ? (
        <SettingsSliderRow
          title={t("cosmeticCreator.layers.duration")}
          min={0.5}
          max={20}
          step={0.5}
          value={animation.durationMs / 1000}
          formatValueLabel={(seconds) => `${seconds}s`}
          onChange={(seconds) =>
            onChange({ ...animation, durationMs: Math.round(seconds * 1000) })
          }
        />
      ) : null}
    </Box>
  );
};

const PercentSlider = ({
  label,
  description,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) => (
  <SettingsSliderRow
    title={label}
    description={description}
    min={min}
    max={max}
    step={1}
    value={Math.round(value * 100)}
    formatValueLabel={(percent) => `${percent}%`}
    onChange={(percent) => onChange(percent / 100)}
  />
);

const AngleSlider = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <SettingsSliderRow
      title={t("cosmeticCreator.layers.angle")}
      min={0}
      max={360}
      step={5}
      value={value}
      formatValueLabel={(degrees) => `${degrees}°`}
      onChange={onChange}
    />
  );
};

const ColorField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) => (
  <Box gap={1}>
    <FieldLabel>{label}</FieldLabel>
    <ColorInput
      pickerTitle={label}
      value={value as ColorLike}
      showRandom
      fullWidth
      onChange={(color: ColorLike) => onChange(String(color))}
    />
  </Box>
);

const ColorStopsField = ({
  stops,
  onChange,
}: {
  stops: string[];
  onChange: (stops: string[]) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={1}>
      <FieldLabel>{t("cosmeticCreator.layers.colors")}</FieldLabel>
      <Box gap={1.25}>
        {stops.map((stop, stopIndex) => (
          <Box key={stopIndex} flexDirection="row" alignItems="center" gap={1}>
            <Box flex={1} minWidth={0}>
              <ColorInput
                pickerTitle={t("cosmeticCreator.layers.colors")}
                value={stop as ColorLike}
                showRandom
                fullWidth
                onChange={(color: ColorLike) =>
                  onChange(
                    stops.map((current, index) =>
                      index === stopIndex ? String(color) : current,
                    ),
                  )
                }
              />
            </Box>
            {stops.length > 1 ? (
              <IconButton
                variant="plain"
                size={18}
                padding={6}
                accessibilityLabel={t("cosmeticCreator.layers.removeColor")}
                onPress={() =>
                  onChange(stops.filter((_, index) => index !== stopIndex))
                }
              >
                <XIcon />
              </IconButton>
            ) : null}
          </Box>
        ))}
        {stops.length < MAX_RING_STOPS ? (
          <Button
            size="sm"
            color="neutral"
            startDecorator={<PlusIcon size={16} />}
            onPress={() => onChange([...stops, stops.at(-1) ?? "#ffffff"])}
          >
            {t("cosmeticCreator.layers.addColor")}
          </Button>
        ) : null}
      </Box>
    </Box>
  );
};

const FillFields = ({
  layer,
  checkContrast,
  onChange,
}: {
  layer: CosmeticFillLayer;
  checkContrast: boolean;
  onChange: (layer: CosmeticFillLayer) => void;
}) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const ratio = lowestContrast(theme.typography.colors.primary, layer.stops);

  return (
    <Box gap={3}>
      <ColorStopsField
        stops={layer.stops}
        onChange={(stops) => onChange({ ...layer, stops })}
      />
      {layer.stops.length > 1 ? (
        <AngleSlider
          value={layer.angle ?? 90}
          onChange={(angle) => onChange({ ...layer, angle })}
        />
      ) : null}
      <AnimationFields
        animation={layer.animation}
        choices={["none", "shift", "flow", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
      {(layer.animation?.type === "shift" ||
        layer.animation?.type === "flow") &&
      layer.stops.length < 2 ? (
        <Typography level="body-xs" textColor="muted">
          {t("cosmeticCreator.layers.shiftNeedsColors")}
        </Typography>
      ) : null}
      {checkContrast && layer.animation ? (
        <Typography level="body-xs" textColor="muted">
          {t("cosmeticCreator.layers.nameplateAnimationHint")}
        </Typography>
      ) : null}
      {checkContrast && ratio < NAMEPLATE_CONTRAST_TARGET ? (
        <Typography level="body-xs" textColor={theme.colors.warning}>
          {t("cosmeticCreator.layers.lowContrast", {
            ratio: ratio.toFixed(1),
            target: NAMEPLATE_CONTRAST_TARGET,
          })}
        </Typography>
      ) : null}
    </Box>
  );
};

const RingFields = ({
  layer,
  onChange,
}: {
  layer: CosmeticRingLayer;
  onChange: (layer: CosmeticRingLayer) => void;
}) => {
  const { t } = useTranslation("settings");
  const ringStyles: CosmeticRingStyle[] = ["smooth", "bands", "dashed"];

  return (
    <Box gap={3}>
      <ColorStopsField
        stops={layer.stops}
        onChange={(stops) => onChange({ ...layer, stops })}
      />
      <ChoiceButtons
        label={t("cosmeticCreator.layers.style")}
        value={layer.style ?? "smooth"}
        choices={ringStyles}
        labelFor={(style) => t(`cosmeticCreator.layers.styles.${style}`)}
        disabledFor={(style) => style === "bands" && layer.stops.length < 2}
        onChange={(style) => onChange({ ...layer, style })}
      />
      {layer.style === "dashed" ? (
        <SettingsSliderRow
          title={t("cosmeticCreator.layers.dashes")}
          min={4}
          max={48}
          step={1}
          value={layer.dashes ?? 16}
          onChange={(dashes) => onChange({ ...layer, dashes })}
        />
      ) : null}
      <PercentSlider
        label={t("cosmeticCreator.layers.thickness")}
        value={layer.thickness}
        min={1}
        max={30}
        onChange={(thickness) => onChange({ ...layer, thickness })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.offset")}
        description={t("cosmeticCreator.layers.offsetHint")}
        value={layer.offset ?? 0}
        min={-30}
        max={30}
        onChange={(offset) => onChange({ ...layer, offset })}
      />
      <AnimationFields
        animation={layer.animation}
        choices={["none", "rotate", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
      {layer.animation?.type === "rotate" && layer.stops.length < 2 ? (
        <Typography level="body-xs" textColor="muted">
          {t("cosmeticCreator.layers.rotateNeedsColors")}
        </Typography>
      ) : null}
    </Box>
  );
};

const ImageFields = ({
  layer,
  kind,
  uploading,
  onReplace,
}: {
  layer: CosmeticImageLayer;
  kind: CosmeticKind;
  uploading: boolean;
  onReplace: () => void;
}) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();

  return (
    <Box gap={1.5} alignItems="flex-start">
      <Image
        source={{
          uri: REST.makeCDNUrl(CDNRoutes.cosmeticAsset(layer.assetId)),
        }}
        contentFit="contain"
        style={{
          width: 96,
          height: 96,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: formatColor(theme.typography.colors.primary, {
            alpha: 16,
            format: "hexa",
          }),
        }}
      />
      <CosmeticUploadNote kind={kind} />
      <Button size="sm" color="neutral" loading={uploading} onPress={onReplace}>
        {t("cosmeticCreator.layers.replaceImage")}
      </Button>
    </Box>
  );
};

const SparklesFields = ({
  layer,
  onChange,
}: {
  layer: CosmeticSparklesLayer;
  onChange: (layer: CosmeticSparklesLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={3}>
      <ColorField
        label={t("cosmeticCreator.layers.color")}
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <SettingsSliderRow
        title={t("cosmeticCreator.layers.count")}
        min={1}
        max={24}
        step={1}
        value={layer.count}
        onChange={(count) => onChange({ ...layer, count })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.sparkleSize")}
        value={layer.size}
        min={2}
        max={15}
        onChange={(size) => onChange({ ...layer, size })}
      />
      <Box alignItems="flex-start">
        <Button
          size="sm"
          color="neutral"
          startDecorator={<ShuffleIcon size={16} />}
          onPress={() =>
            onChange({ ...layer, seed: Math.floor(Math.random() * 10000) })
          }
        >
          {t("cosmeticCreator.layers.shuffle")}
        </Button>
      </Box>
      <AnimationFields
        animation={layer.animation}
        choices={["none", "twinkle"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Box>
  );
};

const OrbitFields = ({
  layer,
  onChange,
}: {
  layer: CosmeticOrbitLayer;
  onChange: (layer: CosmeticOrbitLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={3}>
      <ColorField
        label={t("cosmeticCreator.layers.color")}
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <SettingsSliderRow
        title={t("cosmeticCreator.layers.count")}
        min={1}
        max={12}
        step={1}
        value={layer.count}
        onChange={(count) => onChange({ ...layer, count })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.dotSize")}
        value={layer.size}
        min={2}
        max={12}
        onChange={(size) => onChange({ ...layer, size })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.offset")}
        value={layer.offset ?? 0}
        min={-30}
        max={30}
        onChange={(offset) => onChange({ ...layer, offset })}
      />
      <AnimationFields
        animation={layer.animation}
        choices={["none", "rotate", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Box>
  );
};

const ShimmerFields = ({
  layer,
  onChange,
}: {
  layer: CosmeticShimmerLayer;
  onChange: (layer: CosmeticShimmerLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={3}>
      <ColorField
        label={t("cosmeticCreator.layers.color")}
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.bandWidth")}
        value={layer.width}
        min={5}
        max={50}
        onChange={(width) => onChange({ ...layer, width })}
      />
      <AngleSlider
        value={layer.angle ?? 20}
        onChange={(angle) => onChange({ ...layer, angle })}
      />
      <SettingsSliderRow
        title={t("cosmeticCreator.layers.duration")}
        min={1}
        max={20}
        step={0.5}
        value={layer.durationMs / 1000}
        formatValueLabel={(seconds) => `${seconds}s`}
        onChange={(seconds) =>
          onChange({ ...layer, durationMs: Math.round(seconds * 1000) })
        }
      />
      <Typography level="body-xs" textColor="muted">
        {t("cosmeticCreator.layers.shimmerHint")}
      </Typography>
    </Box>
  );
};

const GlowFields = ({
  layer,
  onChange,
}: {
  layer: CosmeticGlowLayer;
  onChange: (layer: CosmeticGlowLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Box gap={3}>
      <ColorField
        label={t("cosmeticCreator.layers.color")}
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.glowSize")}
        value={layer.blur}
        min={0}
        max={50}
        onChange={(blur) => onChange({ ...layer, blur })}
      />
      <AnimationFields
        animation={layer.animation}
        choices={["none", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Box>
  );
};

const CosmeticLayerEditPage = observer(
  ({ layerIndex }: { layerIndex: number }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const creator = app.cosmeticCreator;
    const { values } = creator;
    const layer = values.spec.layers[layerIndex];
    const { uploading, pickAndUpload } = useCosmeticImageUpload();

    useEffect(() => {
      if (!layer) page.pop();
    }, [layer, page]);

    if (!layer) return null;

    const update = (nextLayer: CosmeticLayer) =>
      creator.updateLayer(layerIndex, nextLayer);

    return (
      <SheetPage>
        <Box gap={3} pb={1}>
          {layer.type === "ring" ? (
            <RingFields layer={layer} onChange={update} />
          ) : null}
          {layer.type === "fill" ? (
            <FillFields
              layer={layer}
              checkContrast={values.kind === "nameplate"}
              onChange={update}
            />
          ) : null}
          {layer.type === "image" ? (
            <ImageFields
              layer={layer}
              kind={values.kind}
              uploading={uploading}
              onReplace={() =>
                void pickAndUpload(values.kind, (assetId) =>
                  update({ type: "image", assetId }),
                )
              }
            />
          ) : null}
          {layer.type === "sparkles" ? (
            <SparklesFields layer={layer} onChange={update} />
          ) : null}
          {layer.type === "orbit" ? (
            <OrbitFields layer={layer} onChange={update} />
          ) : null}
          {layer.type === "shimmer" ? (
            <ShimmerFields layer={layer} onChange={update} />
          ) : null}
          {layer.type === "glow" ? (
            <GlowFields layer={layer} onChange={update} />
          ) : null}
        </Box>
      </SheetPage>
    );
  },
);

const CosmeticImageStepPage = observer(({ kind }: { kind: CosmeticKind }) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const { uploading, pickAndUpload } = useCosmeticImageUpload();

  return (
    <SheetPage>
      <Box gap={2} pb={1}>
        <CosmeticUploadNote kind={kind} />
        <Button
          color="primary"
          loading={uploading}
          onPress={() =>
            void pickAndUpload(kind, (assetId) => {
              app.cosmeticCreator.addImageLayer(assetId);
              page.pop();
              page.pop();
            })
          }
        >
          {t("cosmeticCreator.layers.chooseImage")}
        </Button>
      </Box>
    </SheetPage>
  );
});

const CosmeticAddLayerPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const creator = app.cosmeticCreator;
  const kind = creator.values.kind;
  const allowedTypes: readonly string[] = COSMETIC_LAYER_TYPES_BY_KIND[kind];
  const addableTypes = ADDABLE_COSMETIC_LAYER_TYPES.filter(
    (type): type is AddableCosmeticLayerType => allowedTypes.includes(type),
  );
  const canAddImage = allowedTypes.includes("image");

  return (
    <SheetPage>
      <SheetSection>
        {addableTypes.map((type) => (
          <SheetRow
            key={type}
            label={t(`cosmeticCreator.layers.types.${type}`)}
            description={t(`cosmeticCreator.layers.hints.${type}`)}
            icon={LAYER_ICONS[type]}
            onPress={() => {
              creator.addLayer(type);
              page.pop();
            }}
          />
        ))}
        {canAddImage ? (
          <SheetRow
            label={t("cosmeticCreator.layers.types.image")}
            description={t("cosmeticCreator.layers.hints.imageMobile")}
            icon={LAYER_ICONS.image}
            caret
            onPress={() =>
              page.push(<CosmeticImageStepPage kind={kind} />, {
                key: "cosmetic-creator-add-image",
                title: t("cosmeticCreator.layers.types.image"),
              })
            }
          />
        ) : null}
      </SheetSection>
      {addableTypes.length === 0 && !canAddImage ? (
        <Typography level="body-sm" textColor="muted">
          {t("cosmeticCreator.layers.empty")}
        </Typography>
      ) : null}
    </SheetPage>
  );
});

interface LayerEntry {
  id: string;
  index: number;
  layer: CosmeticLayer;
}

const LayerRow = observer(({ entry }: { entry: LayerEntry }) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const creator = app.cosmeticCreator;
  const { layer, index } = entry;
  const layerCount = creator.values.spec.layers.length;
  const selected = creator.selectedLayerIndex === index;
  const Icon = LAYER_ICONS[layer.type];
  const label = t(`cosmeticCreator.layers.types.${layer.type}`);
  const mutedText = theme.typography.colors.muted;

  const openLayer = () => {
    creator.selectLayer(index);
    page.push(<CosmeticLayerEditPage layerIndex={index} />, {
      key: `cosmetic-creator-layer-${entry.id}`,
      title: label,
    });
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        height: LAYER_ROW_HEIGHT,
        borderRadius: 6,
        borderWidth: selected ? 2 : 1,
        borderColor: selected
          ? String(theme.colors.primary)
          : formatColor(theme.typography.colors.primary, {
              alpha: 16,
              format: "hexa",
            }),
        backgroundColor: String(theme.colors.surface),
      }}
    >
      <Sortable.Handle>
        <Box
          px={1}
          justifyContent="center"
          style={{ alignSelf: "stretch" }}
          accessibilityLabel={t("cosmeticCreator.layers.drag")}
        >
          <DotsSixVerticalIcon size={LAYER_ICON_SIZE} color={mutedText} />
        </Box>
      </Sortable.Handle>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={openLayer}
        style={{ flex: 1, alignSelf: "stretch", justifyContent: "center" }}
      >
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Icon size={LAYER_ICON_SIZE} color={String(theme.colors.primary)} />
          <Typography level="body-sm" weight={600} numberOfLines={1}>
            {label}
          </Typography>
        </Box>
      </Pressable>
      <Box flexDirection="row" alignItems="center" pr={0.5}>
        <IconButton
          variant="plain"
          size={LAYER_ICON_SIZE}
          padding={6}
          disabled={index >= layerCount - 1}
          accessibilityLabel={t("cosmeticCreator.layers.moveUp")}
          onPress={() => creator.moveLayer(index, 1)}
        >
          <ArrowUpIcon />
        </IconButton>
        <IconButton
          variant="plain"
          size={LAYER_ICON_SIZE}
          padding={6}
          disabled={index <= 0}
          accessibilityLabel={t("cosmeticCreator.layers.moveDown")}
          onPress={() => creator.moveLayer(index, -1)}
        >
          <ArrowDownIcon />
        </IconButton>
        <IconButton
          variant="plain"
          size={LAYER_ICON_SIZE}
          padding={6}
          color={theme.colors.danger}
          accessibilityLabel={t("cosmeticCreator.layers.remove")}
          onPress={() => creator.removeLayer(index)}
        >
          <TrashIcon />
        </IconButton>
      </Box>
    </View>
  );
});

const SpecError = ({
  fieldErrors,
}: {
  fieldErrors: Record<string, string>;
}) => {
  const { theme } = useTheme();
  const message = Object.entries(fieldErrors).find(([path]) =>
    path.startsWith("spec"),
  )?.[1];

  return message ? (
    <Typography level="body-xs" textColor={theme.colors.danger}>
      {message}
    </Typography>
  ) : null;
};

export const CosmeticCreatorLayersPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const creator = app.cosmeticCreator;
  const { values } = creator;
  const layers = values.spec.layers;
  const entries: LayerEntry[] = layers
    .map((layer, index) => ({ layer, index, id: getLayerId(layer) }))
    .reverse();

  return (
    <SheetPage>
      <Box gap={3} pb={1}>
        <Box gap={1.75}>
          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography level="label-xs" textColor="muted">
              {t("cosmeticCreator.layers.usage", {
                count: layers.length,
                max: MAX_LAYERS,
              })}
            </Typography>
            <Button
              size="sm"
              color="primary"
              startDecorator={<PlusIcon size={16} />}
              disabled={layers.length >= MAX_LAYERS}
              onPress={() =>
                page.push(<CosmeticAddLayerPage />, {
                  key: "cosmetic-creator-add-layer",
                  title: t("cosmeticCreator.layers.add"),
                })
              }
            >
              {t("cosmeticCreator.layers.add")}
            </Button>
          </Box>
          {entries.length ? (
            <Sortable.Grid
              columns={1}
              rowGap={10}
              data={entries}
              keyExtractor={(entry) => entry.id}
              customHandle
              activeItemScale={1.02}
              onDragEnd={({ fromIndex, toIndex }) => {
                const fromEntry = entries[fromIndex];
                const toEntry = entries[toIndex];
                if (fromEntry && toEntry)
                  creator.reorderLayer(fromEntry.index, toEntry.index);
              }}
              renderItem={({ item }) => <LayerRow entry={item} />}
            />
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("cosmeticCreator.layers.empty")}
            </Typography>
          )}
          <SpecError fieldErrors={creator.errors} />
        </Box>

        {values.kind === "profileFrame" ? (
          <SettingsSliderRow
            title={t("cosmeticCreator.layers.cardRadius")}
            min={0}
            max={COSMETIC_FRAME_MAX_CARD_RADIUS}
            step={1}
            value={frameCardRadius(values.spec)}
            onChange={(radius) => creator.setCardRadius(radius)}
          />
        ) : null}

        {layers.length > 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("cosmeticCreator.layers.selectLayer")}
          </Typography>
        ) : null}
      </Box>
    </SheetPage>
  );
});
