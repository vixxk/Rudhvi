import AsyncStorage from '@react-native-async-storage/async-storage';
import { isPujaDateExpired } from './pujaDateUtils';

export interface RitualWishlistItem {
  id: string;
  pujaId?: string;
  moduleType?: 'puja' | 'chadhava';
  title: string;
  subtitle?: string;
  templeLocation?: string;
  pujaDate?: string;
  price: number;
  image: any;
  category?: string;
  savedAt?: string;
}

export function getRitualWishlistKey(kind: 'puja' | 'chadhava', userId?: string): string {
  const uid = userId || 'default_user';
  return `@rudhvi_wishlist_${kind}s_${uid}`;
}

function getLegacySavedKey(kind: 'puja' | 'chadhava'): string {
  return kind === 'chadhava' ? '@rudhvi_saved_chadhavas' : '@rudhvi_saved_pujas';
}

export function isRitualWishlisted(list: RitualWishlistItem[], item: any): boolean {
  if (!item || !Array.isArray(list) || list.length === 0) return false;
  const targetIds = new Set(
    [item.id, item.pujaId, item._id].filter(Boolean).map((v) => String(v))
  );
  return list.some((entry) => {
    const entryIds = [entry.id, entry.pujaId].filter(Boolean).map((v) => String(v));
    return entryIds.some((eid) => targetIds.has(eid));
  });
}

export async function loadRitualWishlist(
  kind: 'puja' | 'chadhava',
  userId?: string
): Promise<RitualWishlistItem[]> {
  try {
    const primaryKey = getRitualWishlistKey(kind, userId);
    const legacyKey = getLegacySavedKey(kind);
    const [rawPrimary, rawLegacy] = await Promise.all([
      AsyncStorage.getItem(primaryKey),
      AsyncStorage.getItem(legacyKey),
    ]);

    let items: RitualWishlistItem[] = rawPrimary ? JSON.parse(rawPrimary) : [];
    if (!Array.isArray(items)) items = [];

    // Migrate any pre-existing bookmarked items once so user favorites aren't lost
    if (rawLegacy) {
      const legacyParsed: RitualWishlistItem[] = JSON.parse(rawLegacy);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const existingIds = new Set(items.map((x) => String(x.id)));
        let merged = false;
        for (const legacy of legacyParsed) {
          if (legacy?.id && !existingIds.has(String(legacy.id))) {
            items.push({ ...legacy, moduleType: kind });
            merged = true;
          }
        }
        if (merged || items.length > 0) {
          await AsyncStorage.setItem(primaryKey, JSON.stringify(items)).catch(() => {});
        }
      }
      await AsyncStorage.removeItem(legacyKey).catch(() => {});
    }

    return items.filter((p) => !isPujaDateExpired(p.pujaDate));
  } catch {
    return [];
  }
}

export async function saveRitualWishlist(
  kind: 'puja' | 'chadhava',
  items: RitualWishlistItem[],
  userId?: string
): Promise<void> {
  const key = getRitualWishlistKey(kind, userId);
  await AsyncStorage.setItem(key, JSON.stringify(items)).catch(() => {});
}

export async function loadAllWishlistsSummary(userId?: string): Promise<{
  shopFavourites: any[];
  pujaWishlist: RitualWishlistItem[];
  chadhavaWishlist: RitualWishlistItem[];
  totalCount: number;
}> {
  const uid = userId || 'default_user';
  const [rawShop, pujaWishlist, chadhavaWishlist] = await Promise.all([
    AsyncStorage.getItem(`@rudhvi_shop_favourites_${uid}`).catch(() => null),
    loadRitualWishlist('puja', uid),
    loadRitualWishlist('chadhava', uid),
  ]);
  let shopFavourites: any[] = [];
  if (rawShop) {
    try {
      const parsed = JSON.parse(rawShop);
      if (Array.isArray(parsed)) shopFavourites = parsed;
    } catch {}
  }
  return {
    shopFavourites,
    pujaWishlist,
    chadhavaWishlist,
    totalCount: shopFavourites.length + pujaWishlist.length + chadhavaWishlist.length,
  };
}

