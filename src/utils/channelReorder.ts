import { ChannelType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { arrayMove } from "@utils/arrayMove";
import { runInAction } from "mobx";

export function flattenChannels(channels: Channel[]) {
  const childIds = new Set(
    channels.filter((channel) => channel.parent).map((channel) => channel.id),
  );

  const result: Channel[] = [];
  for (const channel of channels) {
    if (childIds.has(channel.id)) continue;

    result.push(channel);

    if (channel.type === ChannelType.Category) {
      const children = channels.filter(
        (candidate) => candidate.parent?.id === channel.id,
      );
      children.sort(
        (first, second) => (first.position ?? 0) - (second.position ?? 0),
      );
      result.push(...children);
    }
  }

  return result;
}

function splitIntoCategoryGroups(flatChannels: Channel[]) {
  const uncategorized: Channel[] = [];
  const categoryGroups: Channel[][] = [];

  for (const channel of flatChannels) {
    if (channel.type === ChannelType.Category) {
      categoryGroups.push([channel]);
      continue;
    }

    const currentGroup = categoryGroups[categoryGroups.length - 1];
    if (currentGroup && channel.parent?.id === currentGroup[0].id) {
      currentGroup.push(channel);
      continue;
    }

    uncategorized.push(channel);
  }

  return { uncategorized, categoryGroups };
}

function findCategoryGroupIndex(
  categoryGroups: Channel[][],
  categoryId: string,
) {
  return categoryGroups.findIndex((group) => group[0].id === categoryId);
}

function buildCompleteOrder(newOrder: Channel[]): Channel[] {
  return runInAction(() => {
    const completeOrder: Channel[] = [];
    let currentCategory: Channel | null = null;
    const siblingPositions = new Map<string | null, number>();

    for (const channel of newOrder) {
      if (channel.type === ChannelType.Category) {
        currentCategory = channel;
        channel.setParent(null);
      } else {
        channel.setParent(currentCategory);
      }

      const parentKey = channel.parent?.id ?? null;
      const nextPosition = siblingPositions.get(parentKey) ?? 0;
      channel.position = nextPosition;
      siblingPositions.set(parentKey, nextPosition + 1);

      completeOrder.push(channel);
    }

    return completeOrder;
  });
}

function moveCategoryGroup(
  flatChannels: Channel[],
  fromGroupIndex: number,
  toGroupIndex: number,
): Channel[] | null {
  const { uncategorized, categoryGroups } =
    splitIntoCategoryGroups(flatChannels);

  if (fromGroupIndex === toGroupIndex) return null;
  if (fromGroupIndex < 0 || fromGroupIndex >= categoryGroups.length)
    return null;
  if (toGroupIndex < 0 || toGroupIndex >= categoryGroups.length) return null;

  const reorderedGroups = arrayMove(
    categoryGroups,
    fromGroupIndex,
    toGroupIndex,
  );

  return buildCompleteOrder([...uncategorized, ...reorderedGroups.flat()]);
}

function getDropGroupIndex(
  flatChannels: Channel[],
  fromIndex: number,
  toIndex: number,
) {
  let precedingCategoryCount = 0;
  for (let i = 0; i <= toIndex; i++) {
    if (flatChannels[i].type === ChannelType.Category) precedingCategoryCount++;
  }

  const groupIndexAtRow = precedingCategoryCount - 1;
  if (toIndex > fromIndex) return groupIndexAtRow;

  const targetChannel = flatChannels[toIndex];
  const targetBelongsToGroup =
    targetChannel.type === ChannelType.Category || !!targetChannel.parent;

  return targetBelongsToGroup ? groupIndexAtRow : groupIndexAtRow + 1;
}

export function reorderChannelInList(
  flatChannels: Channel[],
  fromIndex: number,
  toIndex: number,
): Channel[] | null {
  if (fromIndex === toIndex) return null;
  if (fromIndex < 0 || fromIndex >= flatChannels.length) return null;
  if (toIndex < 0 || toIndex >= flatChannels.length) return null;

  const movingChannel = flatChannels[fromIndex];

  if (movingChannel.type === ChannelType.Category) {
    const { categoryGroups } = splitIntoCategoryGroups(flatChannels);

    return moveCategoryGroup(
      flatChannels,
      findCategoryGroupIndex(categoryGroups, movingChannel.id),
      getDropGroupIndex(flatChannels, fromIndex, toIndex),
    );
  }

  return buildCompleteOrder(arrayMove(flatChannels, fromIndex, toIndex));
}

export function getChannelCategoryLabel(
  flatChannels: Channel[],
  index: number,
): string | null {
  const channel = flatChannels[index];
  if (!channel || channel.type === ChannelType.Category) return null;

  for (let i = index - 1; i >= 0; i--) {
    const candidate = flatChannels[i];
    if (candidate.type === ChannelType.Category) {
      return candidate.name ?? null;
    }
  }

  return null;
}
