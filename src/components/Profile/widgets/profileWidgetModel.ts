import {
  normalizeMobileLayout,
  placeBlocksAtDesktopBottom,
  PROFILE_MOBILE_EXCLUDED_BLOCK_TYPES,
  resolveMobileLayout,
  type APIMobileProfileBlock,
  type APIProfileBlock,
  type APIProfileMobileLayoutEntry,
} from "@mutualzz/types";

export type ProfileMobileWidget = APIMobileProfileBlock & {
  hidden?: boolean;
  mobileHidden?: boolean;
};

export const blocksToMobileWidgets = (
  blocks: readonly APIProfileBlock[],
  layout: readonly APIProfileMobileLayoutEntry[],
): ProfileMobileWidget[] =>
  resolveMobileLayout(blocks, layout).map((widget) => {
    const {
      x: _x,
      y: _y,
      width: _width,
      height: _height,
      zIndex: _zIndex,
      locked: _locked,
      groupId: _groupId,
      rotation: _rotation,
      hiddenOnDesktop: _hiddenOnDesktop,
      ...content
    } = widget.block;

    return {
      ...content,
      size: widget.size,
      order: widget.order,
      ...(widget.hidden ? { mobileHidden: true } : {}),
    } as ProfileMobileWidget;
  });

interface WidgetSource {
  blocks?: readonly APIProfileBlock[] | null;
  mobileLayout?: readonly APIProfileMobileLayoutEntry[] | null;
}

const cloneJson = <Value>(value: Value): Value =>
  JSON.parse(JSON.stringify(value)) as Value;

export const widgetsFromProfile = (
  source: WidgetSource,
): { blocks: APIProfileBlock[]; widgets: ProfileMobileWidget[] } => {
  const blocks = cloneJson([...(source.blocks ?? [])]);
  return {
    blocks,
    widgets: blocksToMobileWidgets(
      blocks,
      cloneJson([...(source.mobileLayout ?? [])]),
    ),
  };
};

export const shownProfileWidgets = (
  source: WidgetSource,
): ProfileMobileWidget[] =>
  widgetsFromProfile(source).widgets.filter((widget) => !widget.mobileHidden);

const DESKTOP_ONLY_FIELDS = [
  "x",
  "y",
  "width",
  "height",
  "zIndex",
  "locked",
  "groupId",
  "rotation",
  "hiddenOnDesktop",
] as const;

export const applyMobileWidgets = (
  baseBlocks: readonly APIProfileBlock[],
  widgets: readonly ProfileMobileWidget[],
): {
  blocks: APIProfileBlock[];
  mobileLayout: APIProfileMobileLayoutEntry[];
} => {
  const widgetById = new Map(widgets.map((widget) => [widget.id, widget]));
  const keptBlocks: APIProfileBlock[] = [];

  for (const block of baseBlocks) {
    if (PROFILE_MOBILE_EXCLUDED_BLOCK_TYPES.includes(block.type)) {
      keptBlocks.push(block);
      continue;
    }
    const widget = widgetById.get(block.id);
    if (!widget) continue;

    const {
      size: _size,
      order: _order,
      mobileHidden: _mobileHidden,
      ...content
    } = widget;
    const desktopFields = Object.fromEntries(
      DESKTOP_ONLY_FIELDS.filter((field) => block[field] !== undefined).map(
        (field) => [field, block[field]],
      ),
    );
    keptBlocks.push({ ...content, ...desktopFields } as APIProfileBlock);
  }

  const existingIds = new Set(baseBlocks.map((block) => block.id));
  const newWidgets = [...widgets]
    .sort((first, second) => first.order - second.order)
    .filter((widget) => !existingIds.has(widget.id));
  const placements = placeBlocksAtDesktopBottom(
    keptBlocks,
    newWidgets.map((widget) => widget.size),
  );
  const addedBlocks = newWidgets.map((widget, index) => {
    const {
      size: _size,
      order: _order,
      mobileHidden: _mobileHidden,
      ...content
    } = widget;
    return { ...content, ...placements[index] } as APIProfileBlock;
  });

  const blocks = [...keptBlocks, ...addedBlocks];
  const mobileLayout = normalizeMobileLayout(
    blocks,
    widgets.map((widget) => ({
      id: widget.id,
      size: widget.size,
      order: widget.order,
      ...(widget.mobileHidden ? { hidden: true } : {}),
    })),
  );

  return { blocks, mobileLayout };
};
