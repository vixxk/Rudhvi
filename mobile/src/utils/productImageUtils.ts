import { ImageSourcePropType } from 'react-native';
import { API_BASE_URL } from '../config/env';

const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+\/?$/i, '').replace(/\/+$/, '');

/**
 * Resolves a remote, S3, data-URI, or backend-hosted (/uploads/...) media URL.
 */
export function resolveServerMediaUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/') || trimmed.startsWith('/media/')) {
    const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${SERVER_ORIGIN}${clean}`;
  }
  return trimmed;
}

const localShopImages: Record<string, any> = {
  thali: require('../../assets/shop/brass_thali.jpg'),
  diya: require('../../assets/shop/brass_diya.jpg'),
  havan: require('../../assets/shop/havan_samagri.jpg'),
  gangajal: require('../../assets/shop/gangajal.jpg'),
  samagri: require('../../assets/shop/samagri.jpg'),
  rudraksha: require('../../assets/shop/rudraksha_mala.jpg'),
  bracelet: require('../../assets/shop/chakra_bracelet.jpg'),
  crystal: require('../../assets/shop/crystals.jpg'),
  gemstone: require('../../assets/shop/gemstones.jpg'),
};

/**
 * Resolves a product's image source cleanly.
 * Prioritizes remote URLs (AWS S3, HTTP, data URIs) and maps local files/categories
 * accurately to their corresponding spiritual asset.
 */
export function resolveStoreImage(
  imageUrl?: any,
  title?: string,
  category?: string
): ImageSourcePropType {
  // If already a local require number
  if (typeof imageUrl === 'number') {
    return imageUrl;
  }

  // If already an image source object with uri
  if (imageUrl && typeof imageUrl === 'object' && imageUrl.uri) {
    return imageUrl;
  }

  // If string URL / path
  if (typeof imageUrl === 'string') {
    const trimmed = imageUrl.trim();
    const resolvedRemote = resolveServerMediaUrl(trimmed);
    if (
      resolvedRemote.startsWith('http://') ||
      resolvedRemote.startsWith('https://') ||
      resolvedRemote.startsWith('data:') ||
      resolvedRemote.startsWith('file:') ||
      resolvedRemote.startsWith('blob:')
    ) {
      return { uri: resolvedRemote };
    }

    const lower = trimmed.toLowerCase();
    if (lower.includes('brass_thali') || lower.includes('thali')) return localShopImages.thali;
    if (lower.includes('brass_diya') || lower.includes('diya')) return localShopImages.diya;
    if (lower.includes('havan_samagri') || lower.includes('havan') || lower.includes('hawan')) return localShopImages.havan;
    if (lower.includes('gangajal') || lower.includes('ganga')) return localShopImages.gangajal;
    if (lower.includes('rudraksha')) return localShopImages.rudraksha;
    if (lower.includes('chakra_bracelet') || lower.includes('bracelet')) return localShopImages.bracelet;
    if (lower.includes('crystals') || lower.includes('crystal')) return localShopImages.crystal;
    if (lower.includes('gemstones') || lower.includes('gemstone')) return localShopImages.gemstone;
    if (lower.includes('samagri') || lower.includes('kumkum') || lower.includes('haldi')) return localShopImages.samagri;
  }

  // Semantic mapping based on title & category
  const t = (title || '').toLowerCase();
  const c = (category || '').toLowerCase();

  // 1. Thali & Brass Puja Kits
  if (t.includes('thali') || t.includes('plate') || c.includes('puja_kits')) {
    return localShopImages.thali;
  }

  // 2. Diyas, Lamps & Deepaks
  if (t.includes('diya') || t.includes('deepak') || t.includes('lamp') || t.includes('akhand')) {
    return localShopImages.diya;
  }

  // 3. Havan & Hawan Samagri
  if (t.includes('havan') || t.includes('hawan') || t.includes('yajna') || t.includes('dhoop') || t.includes('kapoor')) {
    return localShopImages.havan;
  }

  // 4. Gangajal & Holy Waters
  if (t.includes('gangajal') || t.includes('ganga') || t.includes('holy water') || t.includes('jal')) {
    return localShopImages.gangajal;
  }

  // 5. Rudraksha & Sacred Beads
  if (t.includes('rudraksha') || t.includes('mala') || c.includes('rudraksha')) {
    return localShopImages.rudraksha;
  }

  // 6. Healing Bracelets
  if (t.includes('bracelet') || c.includes('bracelets')) {
    return localShopImages.bracelet;
  }

  // 7. Crystals & Pyramids
  if (t.includes('crystal') || t.includes('pyramid') || c.includes('crystals')) {
    return localShopImages.crystal;
  }

  // 8. Gemstones & Astrological Stones
  if (t.includes('gemstone') || t.includes('gem') || t.includes('stone') || c.includes('gemstones')) {
    return localShopImages.gemstone;
  }

  // 9. Kumkum, Haldi, Chandan & Puja Samagri powder
  if (
    t.includes('kumkum') ||
    t.includes('haldi') ||
    t.includes('chandan') ||
    t.includes('sindoor') ||
    t.includes('roli') ||
    t.includes('samagri') ||
    c.includes('samagri')
  ) {
    return localShopImages.samagri;
  }

  return localShopImages.thali;
}

