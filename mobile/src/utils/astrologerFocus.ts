import type React from 'react';
import type { FlatList } from 'react-native';

export function getAstrologerFocusKey(item: any): string {
  if (!item) return '';
  return String(item._id || item.id || item.name || '').trim().toLowerCase();
}

/**
 * Finds the list index matching a search-selected astrologer by ID or normalized name.
 */
export function findAstrologerFocusIndex<T>(list: T[], target: any): number {
  if (!target || !Array.isArray(list) || list.length === 0) return -1;
  const targetId = String(target._id || target.id || '').trim();
  const targetName = String(target.name || '').trim().toLowerCase();

  return list.findIndex((item: any) => {
    const itemId = String(item?._id || item?.id || '').trim();
    if (targetId && itemId && itemId === targetId) {
      return true;
    }
    const itemName = String(item?.name || '').trim().toLowerCase();
    return Boolean(targetName && itemName && itemName === targetName);
  });
}

export function scrollFlatListToFocusedIndex<T>(
  listRef: React.RefObject<FlatList<T> | null>,
  index: number
): void {
  if (index < 0) return;
  try {
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.25,
    });
  } catch {
    listRef.current?.scrollToOffset({
      offset: Math.max(0, index * 145 - 40),
      animated: true,
    });
  }
}

export function handleAstrologerScrollToIndexFailed<T>(
  listRef: React.RefObject<FlatList<T> | null>,
  info: { index: number; averageItemLength: number }
): void {
  const estOffset = Math.max(0, info.index * (info.averageItemLength || 145) - 48);
  listRef.current?.scrollToOffset({ offset: estOffset, animated: true });
  setTimeout(() => {
    try {
      listRef.current?.scrollToIndex({
        index: info.index,
        animated: true,
        viewPosition: 0.25,
      });
    } catch {
      // Best-effort scroll after layout settle
    }
  }, 220);
}

