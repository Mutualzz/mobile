import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import {
  Box,
  Divider,
  Radio,
  Slider,
  Switch,
  Typography,
} from "@mutualzz/ui-native";
import {
  Pressable,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { formatColor } from "@mutualzz/ui-core";
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowCounterClockwiseIcon,
  CaretRightIcon,
} from "phosphor-react-native";
import { useTheme } from "@mutualzz/ui-native";
import Animated, { type AnimatedRef } from "react-native-reanimated";

export function SettingsScroll({
  children,
  scrollRef,
}: {
  children: ReactNode;
  scrollRef?: AnimatedRef<Animated.ScrollView>;
}) {
  return (
    <Animated.ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: 32,
        gap: 16,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </Animated.ScrollView>
  );
}

function SettingsRowText({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
}) {
  return (
    <Box style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2 }}>
      <Typography level="body-md" weight="bold">
        {title}
      </Typography>
      {description ? (
        typeof description === "string" ? (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        ) : (
          description
        )
      ) : null}
    </Box>
  );
}

function flattenChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flattenChildren(child.props.children)
      : [child],
  );
}

export function SettingsCard({
  title,
  description,
  gap = 8,
  style,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <Paper
      variant="outlined"
      style={[
        {
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 12,
          gap,
          minWidth: 0,
        },
        style,
      ]}
    >
      {title || description ? (
        <Box style={{ gap: 2 }}>
          {title ? (
            <Typography level="body-md" weight="bold">
              {title}
            </Typography>
          ) : null}
          {description ? (
            <Typography level="body-sm" textColor="muted">
              {description}
            </Typography>
          ) : null}
        </Box>
      ) : null}
      {children}
    </Paper>
  );
}

export function SettingsSection({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <Box style={{ gap: 10 }}>
      {title ? (
        <Typography level="title-sm" weight={700}>
          {title}
        </Typography>
      ) : null}
      <SettingsCard gap={12} description={description}>
        {flattenChildren(children).map((child, index) => (
          <Fragment key={`${index}:${isValidElement(child) ? child.key : ""}`}>
            {index > 0 && (
              <Divider lineColor="muted" style={{ opacity: 0.25 }} />
            )}
            {child}
          </Fragment>
        ))}
      </SettingsCard>
    </Box>
  );
}

export function SettingsStackSection({
  title,
  description,
  first = false,
  children,
}: {
  title: string;
  description?: string;
  first?: boolean;
  children?: ReactNode;
}) {
  const { theme } = useTheme();

  return (
    <Box
      style={[
        { gap: 12 },
        !first && {
          marginTop: 8,
          paddingTop: 24,
          borderTopWidth: 1,
          borderTopColor: formatColor(theme.typography.colors.primary, {
            alpha: 12,
            format: "hexa",
          }),
        },
      ]}
    >
      <Box style={{ gap: 2 }}>
        <Typography level="title-md" weight={700} accessibilityRole="header">
          {title}
        </Typography>
        {description ? (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        ) : null}
      </Box>
      {children}
    </Box>
  );
}

export interface SettingsTabOption {
  id: string;
  label: string;
}

export function SettingsTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: SettingsTabOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
      }}
      accessibilityRole="tablist"
    >
      {tabs.map((tab) => (
        <Button
          key={tab.id}
          size="sm"
          variant={tab.id === value ? "soft" : "plain"}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab.id === value }}
          onPress={() => onChange(tab.id)}
        >
          {tab.label}
        </Button>
      ))}
    </ScrollView>
  );
}

export function SettingsActionRow({
  title,
  description,
  actionLabel,
  onPress,
  actionColor,
  actionDisabled,
}: {
  title: string;
  description?: ReactNode;
  actionLabel: string;
  onPress: () => void;
  actionColor?: "primary" | "danger" | "neutral";
  actionDisabled?: boolean;
}) {
  return (
    <Box
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <SettingsRowText title={title} description={description} />
      <Button
        variant="outlined"
        color={actionColor}
        size="sm"
        disabled={actionDisabled}
        onPress={onPress}
        style={{ flexShrink: 0 }}
      >
        {actionLabel}
      </Button>
    </Box>
  );
}

export function SettingsToggleRow({
  title,
  description,
  checked,
  disabled,
  onChange,
  beforeSwitch,
}: {
  title: string;
  description?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  beforeSwitch?: ReactNode;
}) {
  return (
    <Box
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <SettingsRowText title={title} description={description} />
      <Box style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {beforeSwitch}
        <Switch checked={checked} disabled={disabled} onChange={onChange} />
      </Box>
    </Box>
  );
}

export function SettingsRadioRow({
  title,
  description,
  selected,
  disabled,
  onSelect,
}: {
  title: string;
  description?: ReactNode;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onSelect}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Box
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
        gap={1}
      >
        <SettingsRowText title={title} description={description} />
        <Radio
          checked={selected}
          disabled={disabled}
          color={selected ? "primary" : "neutral"}
          variant="outlined"
          size="sm"
          onChange={() => onSelect()}
        />
      </Box>
    </Pressable>
  );
}

export function SettingsSelectRow({
  title,
  description,
  value,
  valueNode,
  disabled = false,
  onPress,
}: {
  title: string;
  description?: string;
  value: string;
  valueNode?: ReactNode;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ gap: 5, opacity: disabled ? 0.5 : 1 }}
    >
      <SettingsRowText title={title} description={description} />
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: 10,
          backgroundColor: "rgba(127,127,127,0.12)",
        }}
      >
        {valueNode ? (
          <Box style={{ flex: 1, minWidth: 0 }}>{valueNode}</Box>
        ) : (
          <Typography level="body-sm" style={{ flex: 1 }} truncate="single">
            {value}
          </Typography>
        )}
        <CaretRightIcon
          size={16}
          color={theme.typography.colors.muted}
          weight="bold"
        />
      </Box>
    </Pressable>
  );
}

const SLIDER_COMMIT_DEBOUNCE_MS = 300;

export function SettingsSliderRow({
  title,
  description,
  value,
  min,
  max,
  step,
  valueLabel,
  formatValueLabel,
  onChange,
  onPreviewChange,
  onReset,
  resetLabel,
  commitDebounceMs = SLIDER_COMMIT_DEBOUNCE_MS,
}: {
  title: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  valueLabel?: string;
  formatValueLabel?: (value: number) => string;
  onChange: (value: number) => void;
  onPreviewChange?: (value: number) => void;
  onReset?: () => void;
  resetLabel?: string;
  commitDebounceMs?: number;
}) {
  const [localValue, setLocalValue] = useState(value);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current) {
        clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
        onChange(localValue);
      }
    };
  }, [localValue, onChange]);

  const scheduleCommit = (next: number) => {
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    commitTimerRef.current = setTimeout(() => {
      commitTimerRef.current = null;
      onChange(next);
    }, commitDebounceMs);
  };

  const resolvedLabel =
    formatValueLabel?.(localValue) ?? valueLabel ?? String(localValue);

  return (
    <Box style={{ gap: 5 }}>
      <Box
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 8,
        }}
      >
        <SettingsRowText title={title} description={description} />
        <Typography level="body-sm" textColor="muted">
          {resolvedLabel}
        </Typography>
        {onReset ? (
          <IconButton
            size="sm"
            variant="plain"
            accessibilityLabel={resetLabel}
            onPress={onReset}
          >
            <ArrowCounterClockwiseIcon size={14} />
          </IconButton>
        ) : null}
      </Box>
      <Slider
        min={min}
        max={max}
        step={step}
        value={localValue}
        onChange={(next) => {
          const resolved = Array.isArray(next) ? (next[0] ?? min) : next;
          setLocalValue(resolved);
          onPreviewChange?.(resolved);
          scheduleCommit(resolved);
        }}
        onChangeCommitted={(next) => {
          const resolved = Array.isArray(next) ? (next[0] ?? min) : next;
          setLocalValue(resolved);
          onPreviewChange?.(resolved);
          if (commitTimerRef.current) {
            clearTimeout(commitTimerRef.current);
            commitTimerRef.current = null;
          }
          onChange(resolved);
        }}
      />
    </Box>
  );
}

export function SettingsListRow({
  onPress,
  children,
  accessibilityLabel,
}: {
  onPress: () => void;
  children: ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    >
      {children}
    </Pressable>
  );
}
