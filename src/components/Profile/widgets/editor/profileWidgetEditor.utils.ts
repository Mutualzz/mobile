import {
  getSupportedWidgetSizes,
  isShownWidgetBlock,
} from "@components/Profile/widgets/profileWidget.constants";
import type {
  APIMobileProfileBlock,
  APIProfileBlock,
  ProfileBlockSize,
  ProfileBlockType,
} from "@mutualzz/types";
import { Snowflake } from "@mutualzz/client";
import { PROFILE_COUNTDOWN_DEFAULT_DAYS } from "@mutualzz/ui-core";
import dayjs from "dayjs";
import i18n from "../../../../i18n";

type DistributiveOmit<T, K extends keyof T> = T extends unknown
  ? Omit<T, K>
  : never;

type MobileBlockContent = DistributiveOmit<
  APIMobileProfileBlock,
  "id" | "size" | "order"
>;

export type MobileWidgetType = ProfileBlockType;

export function createDefaultMobileBlockContent(
  type: MobileWidgetType,
): MobileBlockContent {
  switch (type) {
    case "text":
      return {
        type,
        content: i18n.t("profile.widgets.defaults.text", { ns: "settings" }),
      };
    case "image":
      return { type, src: "", objectFit: "cover" };
    case "header":
      return { type };
    case "music":
      return {
        type,
        title: i18n.t("profile.widgets.defaults.musicTitle", {
          ns: "settings",
        }),
        artists: null,
        image: null,
        previewUrl: null,
        trackUrl: null,
        track: null,
      };
    case "links":
      return {
        type,
        links: [
          {
            label: i18n.t("profile.widgets.defaults.linkLabel", {
              ns: "settings",
            }),
            url: "https://example.com",
          },
        ],
      };
    case "activity":
      return { type, showCustomStatus: true };
    case "roles":
      return { type, maxRoles: 6 };
    case "connections":
      return { type };
    case "mutual":
      return { type, mode: "spaces", maxItems: 6 };
    case "divider":
      return { type, style: "line" };
    case "quote":
      return {
        type,
        content: i18n.t("profile.widgets.defaults.quoteContent", {
          ns: "settings",
        }),
        variant: "default",
        attribution: null,
      };
    case "draw":
      return { type, svgData: null, paths: null, backgroundColor: null };
    case "sticker":
      return { type, expressionId: "" };
    case "nowPlaying":
      return { type };
    case "embed":
      return { type, kind: "youtube", url: null };
    case "gallery":
      return { type, images: [], layout: "grid" };
    case "countdown":
      return {
        type,
        targetAt: dayjs()
          .add(PROFILE_COUNTDOWN_DEFAULT_DAYS, "day")
          .startOf("hour")
          .toISOString(),
        title: null,
      };
  }
}

export function addMobileWidget(
  blocks: APIMobileProfileBlock[],
  type: MobileWidgetType,
): APIMobileProfileBlock[] {
  const content = createDefaultMobileBlockContent(type);
  const block = {
    ...content,
    id: Snowflake.generate(),
    size: "m",
    order: blocks.reduce(
      (highest, current) => Math.max(highest, current.order + 1),
      0,
    ),
  } as APIMobileProfileBlock;

  return [...blocks, block];
}

export function reorderMobileBlocks(
  blocks: APIMobileProfileBlock[],
  fromIndex: number,
  toIndex: number,
): APIMobileProfileBlock[] {
  const sorted = [...blocks].sort((a, b) => a.order - b.order);
  if (
    fromIndex < 0 ||
    fromIndex >= sorted.length ||
    toIndex < 0 ||
    toIndex >= sorted.length ||
    fromIndex === toIndex
  ) {
    return blocks;
  }

  const [moved] = sorted.splice(fromIndex, 1);
  sorted.splice(toIndex, 0, moved);

  return sorted.map((block, index) => ({ ...block, order: index }));
}

export function removeMobileWidget(
  blocks: APIMobileProfileBlock[],
  blockId: string,
): APIMobileProfileBlock[] {
  return blocks
    .filter((block) => block.id !== blockId)
    .sort((a, b) => a.order - b.order)
    .map((block, index) => ({ ...block, order: index }));
}

export function updateMobileWidget(
  blocks: APIMobileProfileBlock[],
  blockId: string,
  patch: Record<string, unknown>,
): APIMobileProfileBlock[] {
  return blocks.map((block) =>
    block.id === blockId ? { ...block, ...patch } : block,
  );
}

const normalizeEmbedUrl = (url: string | null | undefined) => {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withProtocol).protocol === "https:" ? withProtocol : null;
  } catch {
    return null;
  }
};

export function prepareMobileBlocksForSave(
  blocks: APIMobileProfileBlock[],
): APIMobileProfileBlock[] {
  return blocks
    .filter((block) => {
      if (block.type === "image") return block.src.trim() !== "";
      if (block.type === "sticker") return block.expressionId.trim() !== "";
      return true;
    })
    .map((block) => {
      if (block.type === "links") {
        return {
          ...block,
          links: (block.links ?? []).filter(
            (link) => link.label.trim() !== "" && link.url.trim() !== "",
          ),
        };
      }
      if (block.type === "gallery") {
        return {
          ...block,
          images: (block.images ?? []).filter(
            (image) => image.src.trim() !== "",
          ),
        };
      }
      if (block.type === "embed") {
        return { ...block, url: normalizeEmbedUrl(block.url) };
      }
      return block;
    });
}

export function validateMobileBlocksForSave(
  blocks: APIMobileProfileBlock[],
): string | null {
  const emptyImageCount = blocks.filter(
    (block) => block.type === "image" && block.src.trim() === "",
  ).length;
  if (emptyImageCount > 0) {
    return i18n.t("profile.widgets.validation.emptyImages", {
      ns: "settings",
      count: emptyImageCount,
    });
  }

  const emptyStickerCount = blocks.filter(
    (block) => block.type === "sticker" && block.expressionId.trim() === "",
  ).length;
  if (emptyStickerCount > 0) {
    return i18n.t("profile.widgets.validation.emptyStickers", {
      ns: "settings",
      count: emptyStickerCount,
    });
  }

  return null;
}

const DESKTOP_SMALL_MAX_WIDTH = 34;
const DESKTOP_LARGE_MIN_HEIGHT = 30;
const DESKTOP_LARGE_MIN_AREA = 1500;
const ROW_OVERLAP_RATIO = 0.5;

const desktopReadingOrder = (blocks: APIProfileBlock[]) => {
  const byTop = [...blocks].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: APIProfileBlock[][] = [];

  for (const block of byTop) {
    const row = rows[rows.length - 1];
    const rowTop = row ? Math.min(...row.map((member) => member.y)) : 0;
    const rowBottom = row
      ? Math.max(...row.map((member) => member.y + member.height))
      : 0;
    const overlap = row
      ? Math.min(rowBottom, block.y + block.height) - block.y
      : 0;
    const joinsRow =
      !!row &&
      block.y < rowBottom &&
      overlap >= Math.min(block.height, rowBottom - rowTop) * ROW_OVERLAP_RATIO;

    if (joinsRow) row.push(block);
    else rows.push([block]);
  }

  return rows.flatMap((row) => [...row].sort((a, b) => a.x - b.x));
};

const desktopFootprintSize = (block: APIProfileBlock): ProfileBlockSize => {
  if (block.width <= DESKTOP_SMALL_MAX_WIDTH) return "s";
  if (
    block.height >= DESKTOP_LARGE_MIN_HEIGHT ||
    block.width * block.height >= DESKTOP_LARGE_MIN_AREA
  )
    return "l";
  return "m";
};

const nearestSupportedSize = (
  type: ProfileBlockType,
  size: ProfileBlockSize,
): ProfileBlockSize => {
  const supported = getSupportedWidgetSizes(type);
  if (supported.includes(size)) return size;
  return size === "s" ? supported[0] : supported[supported.length - 1];
};

export function copyDesktopBlocksToMobile(
  blocks: APIProfileBlock[],
): APIMobileProfileBlock[] {
  return desktopReadingOrder(
    blocks.filter((block) => isShownWidgetBlock(block)),
  ).map((block, index) => {
    const {
      x: _x,
      y: _y,
      width: _width,
      height: _height,
      zIndex: _z,
      ...content
    } = block;
    return {
      ...content,
      id: Snowflake.generate(),
      size: nearestSupportedSize(block.type, desktopFootprintSize(block)),
      order: index,
    } as APIMobileProfileBlock;
  });
}
