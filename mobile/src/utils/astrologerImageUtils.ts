import { ImageSourcePropType } from 'react-native';
import { resolveServerMediaUrl } from './productImageUtils';

const localAstrologerImages: Record<string, any> = {
  verified_acharya: require('../../assets/astrologers/verified_acharya.jpg'),
  mentor_hero: require('../../assets/astrologers/mentor_hero.jpg'),
  portal_hero: require('../../assets/astrologers/portal_hero.jpg'),
  ai_guru: require('../../assets/astrologers/ai_guru.jpg'),
  ai_pandit_arjun: require('../../assets/astrologers/ai_pandit_arjun.jpg'),
  ai_dr_raghav: require('../../assets/astrologers/ai_dr_raghav.jpg'),
  ai_acharya_somesh: require('../../assets/astrologers/ai_acharya_somesh.jpg'),
  ai_guru_nandita: require('../../assets/astrologers/ai_guru_nandita.jpg'),
  ai_tarot_rajiv: require('../../assets/astrologers/ai_tarot_rajiv.jpg'),
  ai_vedika_maam: require('../../assets/astrologers/ai_vedika_maam.jpg'),
};

/**
 * Robust image resolver for Astrologer avatars.
 * - Handles real uploaded images (S3 URLs, https://, http://, data:image, file://, content://).
 * - Correctly maps local/relative path strings from seed/backend (e.g. "/assets/astrologers/mentor_hero.jpg", "/astrologers/anand_krishna.jpg")
 *   to actual bundled static image requires instead of broken { uri: '/...' } objects.
 * - Gracefully falls back based on astrologer name or default verified acharya portrait.
 */
export function isPortableImageUri(uri?: any): boolean {
  if (!uri || typeof uri !== 'string') return false;
  const t = uri.trim();
  if (!t || t === 'null' || t === 'undefined') return false;
  return (
    t.startsWith('http://') ||
    t.startsWith('https://') ||
    t.startsWith('data:image')
  );
}

export function resolveRemoteAvatarUrl(avatarUrl?: any): ImageSourcePropType | null {
  if (!avatarUrl) return null;
  if (typeof avatarUrl === 'object' && avatarUrl.uri) {
    return isPortableImageUri(avatarUrl.uri) ? { uri: String(avatarUrl.uri).trim() } : null;
  }
  if (typeof avatarUrl === 'string' && isPortableImageUri(avatarUrl)) {
    return { uri: avatarUrl.trim() };
  }
  return null;
}

export function resolveAstrologerAvatar(
  avatarUrl?: any,
  astrologerName?: string
): ImageSourcePropType {
  // If already a local require number
  if (typeof avatarUrl === 'number') {
    return avatarUrl;
  }

  // If already an image source object with a valid uri
  if (avatarUrl && typeof avatarUrl === 'object' && avatarUrl.uri) {
    const u = String(avatarUrl.uri).trim();
    if (isPortableImageUri(u)) {
      return avatarUrl;
    }
    // If it was an object with a relative or stale file:// uri, resolve cleanly below
    return resolveAstrologerAvatar(u, astrologerName);
  }

  if (typeof avatarUrl === 'string') {
    const trimmed = avatarUrl.trim();
    if (trimmed.length > 0) {
      // 1. Genuine remote, backend-hosted, or data-URI uploaded images
      const resolvedUrl = resolveServerMediaUrl(trimmed);
      if (isPortableImageUri(resolvedUrl)) {
        return { uri: resolvedUrl };
      }

      // Skip device-local file:// or content:// URIs from remote users/Expo Go caches
      if (
        trimmed.startsWith('file://') ||
        trimmed.startsWith('content://') ||
        trimmed.startsWith('/data/')
      ) {
        // Fall through to astrologer fallback portrait below
      } else {
        // 2. Map relative paths and asset filenames
        const lower = trimmed.toLowerCase();
        if (lower.includes('mentor_hero')) return localAstrologerImages.mentor_hero;
        if (lower.includes('verified_acharya')) return localAstrologerImages.verified_acharya;
        if (lower.includes('portal_hero')) return localAstrologerImages.portal_hero;
        if (lower.includes('somesh')) return localAstrologerImages.ai_acharya_somesh;
        if (lower.includes('raghav')) return localAstrologerImages.ai_dr_raghav;
        if (lower.includes('nandita')) return localAstrologerImages.ai_guru_nandita;
        if (lower.includes('rajiv')) return localAstrologerImages.ai_tarot_rajiv;
        if (lower.includes('vedika')) return localAstrologerImages.ai_vedika_maam;
        if (lower.includes('anand_krishna') || lower.includes('anand')) return localAstrologerImages.mentor_hero;
        if (lower.includes('arjun')) return localAstrologerImages.ai_pandit_arjun;
        if (lower.includes('arya')) return localAstrologerImages.ai_guru;
        if (lower.includes('sameer')) return localAstrologerImages.mentor_hero;
        if (lower.includes('nisha')) return localAstrologerImages.ai_vedika_maam;
        if (lower.includes('ravi')) return localAstrologerImages.portal_hero;
        if (lower.includes('ai_guru')) return localAstrologerImages.ai_guru;
      }
    }
  }

  // 3. Fallback based on astrologer name
  if (astrologerName) {
    const nameLower = astrologerName.toLowerCase();
    if (nameLower.includes('somesh')) return localAstrologerImages.ai_acharya_somesh;
    if (nameLower.includes('raghav')) return localAstrologerImages.ai_dr_raghav;
    if (nameLower.includes('nandita')) return localAstrologerImages.ai_guru_nandita;
    if (nameLower.includes('rajiv')) return localAstrologerImages.ai_tarot_rajiv;
    if (nameLower.includes('vedika')) return localAstrologerImages.ai_vedika_maam;
    if (nameLower.includes('arjun')) return localAstrologerImages.ai_pandit_arjun;
    if (nameLower.includes('anand')) return localAstrologerImages.mentor_hero;
    if (nameLower.includes('ravi')) return localAstrologerImages.portal_hero;
    if (nameLower.includes('arya')) return localAstrologerImages.ai_guru;
    if (nameLower.includes('sameer')) return localAstrologerImages.mentor_hero;
    if (nameLower.includes('nisha')) return localAstrologerImages.ai_vedika_maam;
  }

  return localAstrologerImages.verified_acharya;
}

