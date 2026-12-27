import { Button } from "@components/Button";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { DateTimeField } from "@components/DateTimeField";
import { IconButton } from "@components/IconButton";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import {
  EMPTY_IMAGE_DRAFT,
  imageDraftPreview,
  SpaceImageField,
  type SpaceImageDraft,
} from "@components/SpaceSettings/profile/SpaceImageField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEvent,
  ChannelType,
  type HttpException,
  SPACE_EVENT_DESCRIPTION_MAX_LENGTH,
  SPACE_EVENT_LOCATION_MAX_LENGTH,
  SPACE_EVENT_NAME_MAX_LENGTH,
  SpaceEventEntityType,
  SpaceEventStatus,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  ArrowsClockwiseIcon,
  MapPinIcon,
  SpeakerHighIcon,
  XIcon,
  type IconProps,
} from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { SpaceEventCard } from "./SpaceEventCard";
import {
  buildRecurrence,
  canPlaceExternalEvent,
  eventVoiceChannels,
  formatEventTime,
  REPEAT_KINDS,
  type RepeatKind,
  repeatKindOf,
  repeatLabel,
} from "./spaceEvents.utils";
import { type SpaceEventDraftBody, useSaveSpaceEvent } from "./useSpaceEvents";

const HOUR_MS = 60 * 60 * 1000;
const COVER_ASPECT = 800 / 320;
const RADIO_SIZE = 20;
const RADIO_DOT_SIZE = 10;

const nextFullHour = () =>
  new Date(Math.ceil((Date.now() + 1) / HOUR_MS) * HOUR_MS);

const FieldLabel = ({
  label,
  description,
}: {
  label: string;
  description?: string;
}) => (
  <Box gap={0.25}>
    <Typography
      level="body-xs"
      weight={700}
      textColor="secondary"
      style={{ textTransform: "uppercase" }}
    >
      {label}
    </Typography>
    {description ? (
      <Typography level="body-xs" textColor="muted">
        {description}
      </Typography>
    ) : null}
  </Box>
);

const LocationTypeCard = ({
  selected,
  disabled,
  icon,
  title,
  description,
  onSelect,
}: {
  selected: boolean;
  disabled: boolean;
  icon: ReactNode;
  title: string;
  description: string;
  onSelect: () => void;
}) => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onSelect}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Box
        flexDirection="row"
        alignItems="center"
        gap={2.5}
        p={2.5}
        style={{
          borderRadius: 10,
          borderWidth: 1,
          borderColor: selected
            ? theme.colors.primary
            : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" }),
          backgroundColor: selected
            ? formatColor(theme.colors.primary, { alpha: 14, format: "hexa" })
            : "transparent",
        }}
      >
        {icon}
        <Box flex={1} minWidth={0} gap={0.5}>
          <Typography level="body-md" weight={600}>
            {title}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {description}
          </Typography>
        </Box>
        <View
          style={{
            width: RADIO_SIZE,
            height: RADIO_SIZE,
            borderRadius: RADIO_SIZE / 2,
            borderWidth: 2,
            alignItems: "center",
            justifyContent: "center",
            borderColor: selected
              ? theme.colors.primary
              : theme.typography.colors.muted,
          }}
        >
          {selected ? (
            <View
              style={{
                width: RADIO_DOT_SIZE,
                height: RADIO_DOT_SIZE,
                borderRadius: RADIO_DOT_SIZE / 2,
                backgroundColor: theme.colors.primary,
              }}
            />
          ) : null}
        </View>
      </Box>
    </Pressable>
  );
};

const VoiceChannelPickerPage = ({
  channels,
  selected,
  onSelect,
}: {
  channels: Channel[];
  selected: string | null;
  onSelect: (channelId: string) => void;
}) => {
  const page = useSheetPage();
  const { theme } = useTheme();

  return (
    <SheetPage>
      <SheetSection>
        {channels.map((channel) => (
          <SheetRow
            key={channel.id}
            label={channel.name ?? ""}
            labelNode={
              <ChannelName
                name={channel.name}
                spaceId={channel.spaceId}
                level="body-md"
              />
            }
            start={
              <ChannelInlineIcon
                channel={channel}
                size={18}
                color={theme.typography.colors.secondary}
              />
            }
            selectionRole="radio"
            checked={selected === channel.id}
            onPress={() => {
              onSelect(channel.id);
              page.pop();
            }}
          />
        ))}
      </SheetSection>
    </SheetPage>
  );
};

const RepeatPickerPage = ({
  startsAt,
  selected,
  onSelect,
}: {
  startsAt: Date;
  selected: RepeatKind;
  onSelect: (kind: RepeatKind) => void;
}) => {
  const page = useSheetPage();
  const { t, i18n } = useTranslation("space");

  return (
    <SheetPage>
      <SheetSection>
        {REPEAT_KINDS.map((kind) => (
          <SheetRow
            key={kind}
            label={repeatLabel(
              buildRecurrence(kind, startsAt),
              i18n.language,
              t,
            )}
            selectionRole="radio"
            checked={selected === kind}
            onPress={() => {
              onSelect(kind);
              page.pop();
            }}
          />
        ))}
      </SheetSection>
    </SheetPage>
  );
};

interface Props {
  space: Space;
  event?: APISpaceEvent;
}

const SpaceEventEditorPage = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { t, i18n } = useTranslation(["space", "common", "chat"]);
  const me = space.members.me;
  const isEditing = !!event;
  const isLive = event?.status === SpaceEventStatus.Active;
  const voiceChannels = me ? eventVoiceChannels(space, me) : [];
  const canExternal = !!me && canPlaceExternalEvent(me);
  const secondaryColor = theme.typography.colors.secondary;

  const [step, setStep] = useState(isEditing ? 1 : 0);
  const [entityType, setEntityType] = useState<SpaceEventEntityType>(
    event?.entityType ??
      (voiceChannels.length > 0
        ? SpaceEventEntityType.Voice
        : SpaceEventEntityType.External),
  );
  const [channelId, setChannelId] = useState<string | null>(
    event?.channelId ?? voiceChannels[0]?.id ?? null,
  );
  const [location, setLocation] = useState(event?.location ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [initialStart] = useState(() =>
    event ? new Date(event.startsAt) : nextFullHour(),
  );
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState<Date | null>(
    event?.endsAt ? new Date(event.endsAt) : null,
  );
  const initialRepeat = repeatKindOf(event?.recurrence ?? null);
  const [repeat, setRepeat] = useState<RepeatKind>(initialRepeat);
  const [cover, setCover] = useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const currentCoverUrl = event?.image
    ? space.eventCoverUrl(event.image)
    : null;
  const { mutate: save, isPending } = useSaveSpaceEvent(space.id);

  const isVoice = entityType === SpaceEventEntityType.Voice;
  const selectedChannel =
    voiceChannels.find((channel) => channel.id === channelId) ?? null;
  const startChanged = startDate.getTime() !== initialStart.getTime();
  const repeatChanged = repeat !== initialRepeat;

  const { setDismissible } = page;

  useEffect(() => {
    setDismissible(!isPending);
  }, [isPending, setDismissible]);

  const locationIssue = isVoice ? !selectedChannel : !location.trim();

  const detailsIssue = (() => {
    if (!name.trim()) return t("events.editor.nameRequired");
    if (!isLive && (startChanged || !isEditing) && startDate <= new Date())
      return t("events.editor.startInPast");
    if (!isVoice && !endDate) return t("events.editor.endRequired");
    if (endDate && endDate <= startDate)
      return t("events.editor.endBeforeStart");
    return null;
  })();

  const previewEvent: APISpaceEvent = {
    id: event?.id ?? "preview",
    spaceId: space.id,
    creatorId: event?.creatorId ?? me?.userId ?? null,
    name: name.trim() || t("events.editor.namePlaceholder"),
    description: description.trim() || null,
    startsAt: startDate.toISOString(),
    endsAt: endDate?.toISOString() ?? null,
    entityType,
    channelId: isVoice ? channelId : null,
    location: isVoice ? null : location.trim(),
    image: null,
    status: event?.status ?? SpaceEventStatus.Scheduled,
    recurrence: buildRecurrence(repeat, startDate),
    interestedCount: event?.interestedCount ?? 0,
    createdAt: event?.createdAt ?? new Date().toISOString(),
  };

  const submit = () => {
    const sendsSchedule = !isEditing || startChanged || repeatChanged;
    const body: Partial<SpaceEventDraftBody> = {
      name: name.trim(),
      description: description.trim() || null,
      endsAt: endDate?.toISOString() ?? null,
      location: isVoice ? null : location.trim(),
    };
    if (!isLive) {
      body.entityType = entityType;
      body.channelId = isVoice ? channelId : null;
      if (sendsSchedule) {
        body.startsAt = startDate.toISOString();
        body.recurrence = buildRecurrence(repeat, startDate);
      }
    }
    if (cover.remove) body.image = null;

    save(
      {
        eventId: event?.id ?? null,
        body: body as SpaceEventDraftBody,
        cover: cover.uri ? cover : null,
      },
      {
        onSuccess: () => {
          app.toasts.success(
            isEditing ? t("events.editor.saved") : t("events.editor.created"),
          );
          if (isEditing) void page.closeAll();
          else page.pop();
        },
        onError: (error) =>
          app.toasts.error(
            (error as HttpException).message || t("events.editor.saveFailed"),
          ),
      },
    );
  };

  const stepTitle =
    step === 0
      ? t("events.editor.whereTitle")
      : step === 1
        ? t("events.editor.infoTitle")
        : t("events.editor.reviewTitle");
  const stepBody =
    step === 0
      ? t("events.editor.whereBody")
      : step === 1
        ? t("events.editor.infoBody")
        : t("events.editor.reviewBody");
  const canGoNext = step === 0 ? !locationIssue : !detailsIssue;

  const iconFor = (Icon: ComponentType<IconProps>) => (
    <Icon size={20} weight="fill" color={theme.typography.colors.primary} />
  );

  const footer = (
    <Box flexDirection="row" gap={2}>
      {step > (isEditing ? 1 : 0) ? (
        <Button
          color="neutral"
          variant="soft"
          expand
          disabled={isPending}
          onPress={() => setStep(step - 1)}
        >
          {t("common:back")}
        </Button>
      ) : null}
      {step < 2 ? (
        <Button
          color="primary"
          variant="solid"
          expand
          disabled={!canGoNext}
          onPress={() => setStep(step + 1)}
        >
          {t("events.editor.next")}
        </Button>
      ) : (
        <Button
          color="primary"
          variant="solid"
          expand
          loading={isPending}
          disabled={!!detailsIssue || locationIssue || isPending}
          onPress={submit}
        >
          {isEditing ? t("events.editor.save") : t("events.create")}
        </Button>
      )}
    </Box>
  );

  return (
    <SheetPage footer={footer}>
      <Box gap={4} pb={1}>
        <Box gap={1}>
          <Typography level="body-xs" weight={700} textColor="muted">
            {t("events.editor.stepCount", { step: step + 1, total: 3 })}
          </Typography>
          <Typography level="h6" weight={700}>
            {stepTitle}
          </Typography>
          <Typography level="body-sm" textColor="secondary">
            {stepBody}
          </Typography>
        </Box>

        {step === 0 ? (
          <>
            <Box gap={1.5} accessibilityRole="radiogroup">
              <LocationTypeCard
                selected={isVoice}
                disabled={isLive || voiceChannels.length === 0}
                icon={
                  <ChannelIcon
                    type={ChannelType.Voice}
                    size={20}
                    color={theme.typography.colors.primary}
                  />
                }
                title={t("events.editor.voiceChannel")}
                description={t("events.editor.voiceDescription")}
                onSelect={() => setEntityType(SpaceEventEntityType.Voice)}
              />
              <LocationTypeCard
                selected={!isVoice}
                disabled={isLive || !canExternal}
                icon={iconFor(MapPinIcon)}
                title={t("events.editor.somewhereElse")}
                description={t("events.editor.somewhereElseDescription")}
                onSelect={() => setEntityType(SpaceEventEntityType.External)}
              />
            </Box>
            {isVoice ? (
              <Box gap={1}>
                <FieldLabel label={t("events.editor.channel")} />
                <SheetSection>
                  <SheetRow
                    label={
                      selectedChannel?.name ?? t("events.editor.pickChannel")
                    }
                    labelNode={
                      selectedChannel ? (
                        <ChannelName
                          name={selectedChannel.name}
                          spaceId={selectedChannel.spaceId}
                          level="body-md"
                        />
                      ) : undefined
                    }
                    start={
                      selectedChannel ? (
                        <ChannelInlineIcon
                          channel={selectedChannel}
                          size={18}
                          color={secondaryColor}
                        />
                      ) : undefined
                    }
                    icon={selectedChannel ? undefined : SpeakerHighIcon}
                    caret
                    disabled={isLive}
                    accessibilityLabel={t("events.editor.channel")}
                    onPress={() =>
                      page.push(
                        <VoiceChannelPickerPage
                          channels={voiceChannels}
                          selected={channelId}
                          onSelect={setChannelId}
                        />,
                        {
                          key: "space-event-channel",
                          title: t("events.editor.channel"),
                          size: "tall",
                        },
                      )
                    }
                  />
                </SheetSection>
              </Box>
            ) : (
              <SheetField
                label={t("events.editor.location")}
                value={location}
                maxLength={SPACE_EVENT_LOCATION_MAX_LENGTH}
                placeholder={t("events.editor.locationPlaceholder")}
                onChangeText={setLocation}
              />
            )}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <SheetField
              label={t("events.editor.name")}
              value={name}
              autoCapitalize="sentences"
              maxLength={SPACE_EVENT_NAME_MAX_LENGTH}
              placeholder={t("events.editor.namePlaceholder")}
              onChangeText={setName}
            />
            <Box gap={1}>
              <FieldLabel label={t("events.editor.start")} />
              <DateTimeField
                value={startDate}
                text={formatEventTime(startDate.toISOString(), i18n.language)}
                min={isLive ? undefined : new Date()}
                disabled={isLive}
                onChange={setStartDate}
              />
            </Box>
            <Box gap={1}>
              <FieldLabel label={t("events.editor.end")} />
              <Box flexDirection="row" alignItems="center" gap={1}>
                <Box flex={1}>
                  <DateTimeField
                    value={endDate ?? new Date(startDate.getTime() + HOUR_MS)}
                    text={
                      endDate
                        ? formatEventTime(endDate.toISOString(), i18n.language)
                        : t("chat:feed.composer.pickDateTime")
                    }
                    min={startDate}
                    onChange={setEndDate}
                  />
                </Box>
                {endDate && isVoice ? (
                  <IconButton
                    accessibilityLabel={t("common:clear")}
                    onPress={() => setEndDate(null)}
                  >
                    <XIcon size={18} color={secondaryColor} />
                  </IconButton>
                ) : null}
              </Box>
              {isVoice ? (
                <Typography level="body-xs" textColor="muted">
                  {t("events.editor.endOptional")}
                </Typography>
              ) : null}
            </Box>
            <Box gap={1}>
              <FieldLabel label={t("events.editor.repeat")} />
              <SheetSection>
                <SheetRow
                  label={repeatLabel(
                    buildRecurrence(repeat, startDate),
                    i18n.language,
                    t,
                  )}
                  icon={ArrowsClockwiseIcon}
                  iconWeight="bold"
                  caret
                  disabled={isLive}
                  accessibilityLabel={t("events.editor.repeat")}
                  onPress={() =>
                    page.push(
                      <RepeatPickerPage
                        startsAt={startDate}
                        selected={repeat}
                        onSelect={setRepeat}
                      />,
                      {
                        key: "space-event-repeat",
                        title: t("events.editor.repeat"),
                      },
                    )
                  }
                />
              </SheetSection>
            </Box>
            <SheetField
              label={t("events.editor.description")}
              value={description}
              multiline
              autoCapitalize="sentences"
              maxLength={SPACE_EVENT_DESCRIPTION_MAX_LENGTH}
              placeholder={t("events.editor.descriptionPlaceholder")}
              onChangeText={setDescription}
            />
            <Box gap={1}>
              <FieldLabel
                label={t("events.editor.cover")}
                description={t("events.editor.coverHint")}
              />
              <SpaceImageField
                currentUrl={currentCoverUrl}
                draft={cover}
                onChange={setCover}
                disabled={isPending}
                aspectRatio={COVER_ASPECT}
              />
            </Box>
            {detailsIssue ? (
              <Typography level="body-xs" textColor="muted">
                {detailsIssue}
              </Typography>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <SpaceEventCard
            space={space}
            event={previewEvent}
            coverUrl={imageDraftPreview(currentCoverUrl, cover)}
            fullDescription
            showInterested={isEditing}
          />
        ) : null}
      </Box>
    </SheetPage>
  );
});

export function useSpaceEventEditorPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, event?: APISpaceEvent) =>
      push(<SpaceEventEditorPage space={space} event={event} />, {
        key: event ? `space-event-editor-${event.id}` : "space-event-editor",
        title: event ? t("events.edit") : t("events.create"),
        size: "large",
      }),
    [push, t],
  );
}
