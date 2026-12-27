import {
  PROFILE_BLOCK_MOBILE_SIZES,
  type APIMobileProfileBlock,
  type ProfileBlockSize,
  type ProfileBlockType,
} from "@mutualzz/types";

import { isProfileBlockOnlyMe } from "@mutualzz/ui-core";
import { getIframeEmbedUrl } from "@components/Profile/widgets/blocks/profileEmbed.utils";

export const WIDGET_GRID_GAP = 10;

const SMALL_TILE_HEIGHT = 132;
const DEFAULT_TILE_HEIGHTS: Record<"m" | "l", number> = { m: 180, l: 260 };

interface WidgetDefinition {
  heights?: Partial<Record<"m" | "l", number>>;
  maximizable?: boolean;
  retired?: boolean;
  isEmpty?: (block: APIMobileProfileBlock) => boolean;
}

const hasText = (value: string | null | undefined) => !!value?.trim();

const WIDGET_DEFINITIONS: Record<ProfileBlockType, WidgetDefinition> = {
  header: { heights: { m: 156, l: 236 }, retired: true },
  countdown: {},
  gallery: {
    isEmpty: (block) =>
      block.type === "gallery" &&
      !(block.images ?? []).some((image) => hasText(image.src)),
  },
  nowPlaying: {},
  embed: {
    isEmpty: (block) =>
      block.type === "embed" && !getIframeEmbedUrl(block.kind, block.url),
  },
  text: {
    maximizable: true,
    isEmpty: (block) => block.type === "text" && !hasText(block.content),
  },
  image: {
    isEmpty: (block) => block.type === "image" && !hasText(block.src),
  },
  sticker: {
    isEmpty: (block) =>
      block.type === "sticker" && !hasText(block.expressionId),
  },
  music: {
    isEmpty: (block) =>
      block.type === "music" &&
      !block.track &&
      !hasText(block.title) &&
      !hasText(block.previewUrl) &&
      !hasText(block.youtubeUrl) &&
      !hasText(block.spotifyUrl) &&
      !hasText(block.audioHash),
  },
  links: {
    heights: { m: 168, l: 248 },
    maximizable: true,
    isEmpty: (block) =>
      block.type === "links" &&
      !(block.links ?? []).some(
        (link) => hasText(link.label) && hasText(link.url),
      ),
  },
  activity: { heights: { m: 168 }, maximizable: true },
  roles: { maximizable: true },
  connections: { maximizable: true },
  mutual: { maximizable: true },
  divider: { heights: { m: 32, l: 40 } },
  quote: {
    maximizable: true,
    isEmpty: (block) => block.type === "quote" && !hasText(block.content),
  },
  draw: {
    maximizable: true,
    isEmpty: (block) => block.type === "draw" && !hasText(block.svgData),
  },
};

export const getSupportedWidgetSizes = (
  type: ProfileBlockType,
): ProfileBlockSize[] => [...PROFILE_BLOCK_MOBILE_SIZES[type]];

export const clampWidgetSize = (
  type: ProfileBlockType,
  size: ProfileBlockSize,
): ProfileBlockSize => {
  const supported = getSupportedWidgetSizes(type);
  if (supported.includes(size)) return size;
  return supported[supported.length - 1];
};

export const getWidgetTileHeight = (
  type: ProfileBlockType,
  size: ProfileBlockSize,
): number => {
  if (size === "s") return SMALL_TILE_HEIGHT;
  return (
    WIDGET_DEFINITIONS[type]?.heights?.[size] ?? DEFAULT_TILE_HEIGHTS[size]
  );
};

export const getWidgetTileWidth = (
  size: ProfileBlockSize,
  containerWidth: number,
): number =>
  size === "s"
    ? Math.floor((containerWidth - WIDGET_GRID_GAP) / 2)
    : Math.floor(containerWidth);

export const isWidgetMaximizable = (type: ProfileBlockType) =>
  WIDGET_DEFINITIONS[type]?.maximizable === true;

export const isShownWidgetBlock = (block: { type: ProfileBlockType }) =>
  WIDGET_DEFINITIONS[block.type]?.retired !== true;

export const isWidgetEmpty = (block: APIMobileProfileBlock) =>
  WIDGET_DEFINITIONS[block.type]?.isEmpty?.(block) ?? false;

export const isVisitorVisibleWidget = (block: APIMobileProfileBlock) =>
  isShownWidgetBlock(block) &&
  !isWidgetEmpty(block) &&
  !isProfileBlockOnlyMe(block);

export const sortWidgetBlocks = <Block extends { order: number }>(
  blocks: readonly Block[],
): Block[] => [...blocks].sort((first, second) => first.order - second.order);
