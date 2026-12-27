import { ColorInput } from "@components/ColorInput";
import {
  useProfileFontLabel,
  ProfileFontPickerPage,
} from "@components/Profile/editor/ProfileFontPickerPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import {
  DISPLAY_NAME_EFFECTS,
  PROFILE_BLOCK_BORDER_STYLES,
  PROFILE_BLOCK_ENTRANCES,
  PROFILE_BLOCK_SHADOWS,
  PROFILE_BLOCK_TEXT_ALIGNS,
  type APIMobileProfileBlock,
  type DisplayNameEffect,
  type ProfileBlockAppearance,
  type ProfileBlockEntrance,
  type ProfileBlockShadow,
} from "@mutualzz/types";
import {
  clampProfileBlockCornerRadius,
  isCustomProfileBlockCornerRadius,
  PROFILE_BLOCK_BLUR_MAX,
  PROFILE_BLOCK_BORDER_WIDTH_MAX,
  PROFILE_BLOCK_CORNER_RADIUS_MAX,
  PROFILE_BLOCK_CORNER_RADIUS_MIN,
  PROFILE_BLOCK_OPACITY_MAX,
  PROFILE_BLOCK_OPACITY_MIN,
  PROFILE_BLOCK_PADDING_MAX,
  resolveProfileBlockCornerRadius,
  supportsProfileBlockBackgroundColor,
  supportsProfileBlockFont,
  supportsProfileBlockPadding,
  supportsProfileBlockTextAlign,
  type ColorLike,
} from "@mutualzz/ui-core";
import { Slider, Typography } from "@mutualzz/ui-native";
import type { UserProfile } from "@stores/objects/UserProfile";
import { observer } from "mobx-react-lite";
import {
  ArrowCounterClockwiseIcon,
  PaintBrushIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import type { UpdateBlock, WidgetEditSession } from "./WidgetEditPage";
import { ChipGroup, FieldBody } from "./widgetEditFields";

const DEFAULT_BLOCK_BACKGROUND = "#1a1a2e";
const NO_OPTION = "none";
const TEXT_EFFECTS_WITH_COLOR = new Set<string>([
  "glow",
  "neon",
  "shadow",
  "outline",
]);

const sliderNumber = (value: number | number[]) =>
  Array.isArray(value) ? value[0] : value;

const colorString = (color: ColorLike) =>
  typeof color === "string" && color ? color : null;

const normalizeAppearance = (
  appearance: ProfileBlockAppearance,
): ProfileBlockAppearance | null => {
  const normalized: ProfileBlockAppearance = {};
  if (appearance.borderWidth) {
    normalized.borderWidth = appearance.borderWidth;
    if (appearance.borderStyle && appearance.borderStyle !== "solid") {
      normalized.borderStyle = appearance.borderStyle;
    }
    if (appearance.borderColor) normalized.borderColor = appearance.borderColor;
  }
  if (appearance.hideOutline) normalized.hideOutline = true;
  if (appearance.shadow) {
    normalized.shadow = appearance.shadow;
    if (appearance.shadowColor) normalized.shadowColor = appearance.shadowColor;
  }
  if (
    appearance.opacity != null &&
    appearance.opacity < PROFILE_BLOCK_OPACITY_MAX
  ) {
    normalized.opacity = appearance.opacity;
  }
  if (appearance.blur) normalized.blur = appearance.blur;
  if (appearance.padding != null) normalized.padding = appearance.padding;
  if (appearance.textAlign && appearance.textAlign !== "left") {
    normalized.textAlign = appearance.textAlign;
  }
  if (appearance.font) normalized.font = appearance.font;
  if (appearance.entrance) normalized.entrance = appearance.entrance;
  if (appearance.textEffect) {
    normalized.textEffect = appearance.textEffect;
    if (appearance.textEffectColor) {
      normalized.textEffectColor = appearance.textEffectColor;
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : null;
};

function BackgroundColorCard({
  block,
  update,
}: {
  block: APIMobileProfileBlock;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");

  if (!supportsProfileBlockBackgroundColor(block.type)) return null;

  return (
    <SheetSection label={t("profile.inspector.backgroundColor")}>
      <FieldBody>
        <Typography level="body-xs" textColor="muted">
          {t("profile.inspector.blockBackgroundColorDescription")}
        </Typography>
        <ColorInput
          pickerTitle={t("profile.inspector.backgroundColor")}
          value={
            (block.backgroundColor || DEFAULT_BLOCK_BACKGROUND) as ColorLike
          }
          onChange={(color: ColorLike) =>
            update({ backgroundColor: String(color) })
          }
          allowGradient
          fullWidth
        />
      </FieldBody>
      {block.backgroundColor ? (
        <SheetRow
          label={t("profile.inspector.resetBackgroundColor")}
          icon={ArrowCounterClockwiseIcon}
          onPress={() => update({ backgroundColor: null })}
        />
      ) : null}
    </SheetSection>
  );
}

function CornerRadiusCard({
  block,
  update,
}: {
  block: APIMobileProfileBlock;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const radius = resolveProfileBlockCornerRadius(block, "mobile");

  return (
    <SheetSection
      label={t("profile.inspector.cornerRadius.title", { value: radius })}
    >
      <FieldBody>
        <Typography level="body-xs" textColor="muted">
          {t("profile.inspector.cornerRadius.hint", {
            min: PROFILE_BLOCK_CORNER_RADIUS_MIN,
            max: PROFILE_BLOCK_CORNER_RADIUS_MAX,
          })}
        </Typography>
        <Slider
          min={PROFILE_BLOCK_CORNER_RADIUS_MIN}
          max={PROFILE_BLOCK_CORNER_RADIUS_MAX}
          step={1}
          value={radius}
          onChange={(value) => {
            const next = Array.isArray(value) ? value[0] : value;
            update({ cornerRadius: clampProfileBlockCornerRadius(next) });
          }}
        />
      </FieldBody>
      {isCustomProfileBlockCornerRadius(block) ? (
        <SheetRow
          label={t("profile.inspector.cornerRadius.resetToDefault")}
          icon={ArrowCounterClockwiseIcon}
          onPress={() => update({ cornerRadius: undefined })}
        />
      ) : null}
    </SheetSection>
  );
}

const WidgetStylePage = observer(
  ({ session }: { session: WidgetEditSession; profile: UserProfile }) => {
    const { t } = useTranslation("settings");
    const page = useSheetPage();
    const block = session.block;
    const update: UpdateBlock = (patch) => session.update(patch);
    const current = block.appearance ?? {};
    const fontLabel = useProfileFontLabel(current.font);
    const updateAppearance = (patch: Partial<ProfileBlockAppearance>) =>
      session.update({
        appearance: normalizeAppearance({ ...current, ...patch }),
      });

    const borderWidth = current.borderWidth ?? 0;
    const opacity = current.opacity ?? PROFILE_BLOCK_OPACITY_MAX;
    const blur = current.blur ?? 0;
    const showPadding = supportsProfileBlockPadding(block.type);
    const showTextAlign = supportsProfileBlockTextAlign(block.type);
    const showFont = supportsProfileBlockFont(block.type);
    const showTextEffect = showTextAlign;
    const textEffectUsesColor =
      !!current.textEffect && TEXT_EFFECTS_WITH_COLOR.has(current.textEffect);
    const hasStyleValues =
      !!current.borderWidth ||
      !!current.hideOutline ||
      !!current.shadow ||
      current.opacity != null ||
      !!current.blur ||
      !!current.font ||
      !!current.textEffect;

    const openFontPicker = () =>
      page.push(
        <ProfileFontPickerPage
          value={current.font ?? null}
          description={t("profile.inspector.blockStyle.fontDescription")}
          onChange={(font) => updateAppearance({ font })}
        />,
        {
          key: "widget-font",
          title: t("profile.inspector.blockStyle.font"),
          size: "tall",
        },
      );

    return (
      <SheetPage>
        <SheetSections>
          <BackgroundColorCard block={block} update={update} />
          <CornerRadiusCard block={block} update={update} />

          {showTextAlign ? (
            <SheetSection label={t("profile.inspector.blockStyle.textAlign")}>
              <FieldBody>
                <ChipGroup
                  options={PROFILE_BLOCK_TEXT_ALIGNS.map((textAlign) => ({
                    value: textAlign,
                    label: t(
                      `profile.inspector.blockStyle.textAligns.${textAlign}`,
                    ),
                  }))}
                  value={current.textAlign ?? "left"}
                  onChange={(textAlign) => updateAppearance({ textAlign })}
                />
              </FieldBody>
            </SheetSection>
          ) : null}

          {showPadding ? (
            <SheetSection
              label={
                current.padding != null
                  ? t("profile.inspector.blockStyle.padding", {
                      value: current.padding,
                    })
                  : t("profile.inspector.blockStyle.paddingDefault")
              }
            >
              <FieldBody>
                <Slider
                  min={0}
                  max={PROFILE_BLOCK_PADDING_MAX}
                  step={2}
                  value={current.padding ?? 12}
                  onChange={(value) =>
                    updateAppearance({ padding: sliderNumber(value) })
                  }
                />
              </FieldBody>
              {current.padding != null ? (
                <SheetRow
                  label={t("profile.inspector.blockStyle.paddingReset")}
                  icon={ArrowCounterClockwiseIcon}
                  onPress={() => updateAppearance({ padding: undefined })}
                />
              ) : null}
            </SheetSection>
          ) : null}

          {showFont ? (
            <SheetSection label={t("profile.inspector.blockStyle.font")}>
              <SheetRow
                label={fontLabel}
                description={t("profile.inspector.blockStyle.fontDescription")}
                caret
                onPress={openFontPicker}
              />
            </SheetSection>
          ) : null}

          {showTextEffect ? (
            <SheetSection label={t("profile.inspector.blockStyle.textEffect")}>
              <FieldBody>
                <ChipGroup
                  options={[NO_OPTION, ...DISPLAY_NAME_EFFECTS].map(
                    (textEffect) => ({
                      value: textEffect,
                      label: t(
                        `profile.inspector.appearance.effects.${textEffect}`,
                      ),
                    }),
                  )}
                  value={current.textEffect ?? NO_OPTION}
                  onChange={(textEffect) =>
                    updateAppearance({
                      textEffect:
                        textEffect === NO_OPTION
                          ? undefined
                          : (textEffect as DisplayNameEffect),
                    })
                  }
                />
                {textEffectUsesColor ? (
                  <ColorInput
                    pickerTitle={t("profile.inspector.blockStyle.textEffect")}
                    value={(current.textEffectColor ?? "#ffffff") as ColorLike}
                    onChange={(color: ColorLike) => {
                      const textEffectColor = colorString(color);
                      if (textEffectColor)
                        updateAppearance({ textEffectColor });
                    }}
                    fullWidth
                  />
                ) : null}
              </FieldBody>
            </SheetSection>
          ) : null}

          <SheetSection
            label={t("profile.inspector.blockStyle.opacity", {
              value: opacity,
            })}
          >
            <FieldBody>
              <Slider
                min={PROFILE_BLOCK_OPACITY_MIN}
                max={PROFILE_BLOCK_OPACITY_MAX}
                step={5}
                value={opacity}
                onChange={(value) =>
                  updateAppearance({ opacity: sliderNumber(value) })
                }
              />
            </FieldBody>
          </SheetSection>

          <SheetSection
            label={t("profile.inspector.blockStyle.glass", { value: blur })}
          >
            <FieldBody>
              <Slider
                min={0}
                max={PROFILE_BLOCK_BLUR_MAX}
                step={1}
                value={blur}
                onChange={(value) =>
                  updateAppearance({ blur: sliderNumber(value) })
                }
              />
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.blockStyle.glassHint")}
              </Typography>
            </FieldBody>
          </SheetSection>

          <SheetSection
            label={t("profile.inspector.blockStyle.border", {
              value: borderWidth,
            })}
          >
            <FieldBody>
              <Slider
                min={0}
                max={PROFILE_BLOCK_BORDER_WIDTH_MAX}
                step={1}
                value={borderWidth}
                onChange={(value) =>
                  updateAppearance({ borderWidth: sliderNumber(value) })
                }
              />
              {borderWidth > 0 ? (
                <>
                  <ChipGroup
                    options={PROFILE_BLOCK_BORDER_STYLES.map((borderStyle) => ({
                      value: borderStyle,
                      label: t(
                        `profile.inspector.blockStyle.borderStyles.${borderStyle}`,
                      ),
                    }))}
                    value={current.borderStyle ?? "solid"}
                    onChange={(borderStyle) =>
                      updateAppearance({ borderStyle })
                    }
                  />
                  <Typography level="body-xs" textColor="muted">
                    {t("profile.inspector.blockStyle.borderColor")}
                  </Typography>
                  <ColorInput
                    pickerTitle={t("profile.inspector.blockStyle.borderColor")}
                    value={(current.borderColor ?? "#ffffff") as ColorLike}
                    onChange={(color: ColorLike) => {
                      const borderColor = colorString(color);
                      if (borderColor) updateAppearance({ borderColor });
                    }}
                    fullWidth
                  />
                </>
              ) : null}
            </FieldBody>
          </SheetSection>

          <SheetSection label={t("profile.inspector.blockStyle.outline")}>
            <FieldBody>
              <ChipGroup
                options={(["show", "hide"] as const).map((outline) => ({
                  value: outline,
                  label: t(`profile.inspector.blockStyle.outlines.${outline}`),
                }))}
                value={current.hideOutline ? "hide" : "show"}
                onChange={(outline) =>
                  updateAppearance({ hideOutline: outline === "hide" })
                }
              />
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.blockStyle.outlineHint")}
              </Typography>
            </FieldBody>
          </SheetSection>

          <SheetSection label={t("profile.inspector.blockStyle.shadow")}>
            <FieldBody>
              <ChipGroup
                options={[NO_OPTION, ...PROFILE_BLOCK_SHADOWS].map(
                  (shadow) => ({
                    value: shadow,
                    label: t(`profile.inspector.blockStyle.shadows.${shadow}`),
                  }),
                )}
                value={current.shadow ?? NO_OPTION}
                onChange={(shadow) =>
                  updateAppearance({
                    shadow:
                      shadow === NO_OPTION
                        ? null
                        : (shadow as ProfileBlockShadow),
                  })
                }
              />
              {current.shadow ? (
                <>
                  <Typography level="body-xs" textColor="muted">
                    {t("profile.inspector.blockStyle.shadowColor")}
                  </Typography>
                  <ColorInput
                    pickerTitle={t("profile.inspector.blockStyle.shadowColor")}
                    value={
                      (current.shadowColor ??
                        (current.shadow === "glow"
                          ? "#ffffff"
                          : "#000000")) as ColorLike
                    }
                    onChange={(color: ColorLike) => {
                      const shadowColor = colorString(color);
                      if (shadowColor) updateAppearance({ shadowColor });
                    }}
                    fullWidth
                  />
                </>
              ) : null}
            </FieldBody>
          </SheetSection>

          <SheetSection label={t("profile.inspector.blockStyle.entrance")}>
            <FieldBody>
              <ChipGroup
                options={[NO_OPTION, ...PROFILE_BLOCK_ENTRANCES].map(
                  (entrance) => ({
                    value: entrance,
                    label: t(
                      `profile.inspector.blockStyle.entrances.${entrance}`,
                    ),
                  }),
                )}
                value={current.entrance ?? NO_OPTION}
                onChange={(entrance) =>
                  updateAppearance({
                    entrance:
                      entrance === NO_OPTION
                        ? undefined
                        : (entrance as ProfileBlockEntrance),
                  })
                }
              />
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.blockStyle.entranceHint")}
              </Typography>
            </FieldBody>
          </SheetSection>

          {hasStyleValues ? (
            <SheetSection>
              <SheetRow
                label={t("profile.inspector.blockStyle.reset")}
                icon={ArrowCounterClockwiseIcon}
                onPress={() =>
                  updateAppearance({
                    borderWidth: undefined,
                    borderStyle: undefined,
                    borderColor: undefined,
                    hideOutline: undefined,
                    shadow: undefined,
                    shadowColor: undefined,
                    opacity: undefined,
                    blur: undefined,
                    font: undefined,
                    textEffect: undefined,
                    textEffectColor: undefined,
                  })
                }
              />
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

export function WidgetStyleRow({
  session,
  profile,
}: {
  session: WidgetEditSession;
  profile: UserProfile;
}) {
  const { t } = useTranslation("settings");
  const page = useSheetPage();

  return (
    <SheetRow
      label={t("profile.inspector.blockStyle.title")}
      icon={PaintBrushIcon}
      caret
      onPress={() =>
        page.push(<WidgetStylePage session={session} profile={profile} />, {
          key: "widget-style",
          title: t("profile.inspector.blockStyle.title"),
        })
      }
    />
  );
}
