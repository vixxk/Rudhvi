import { CouponValidationResult } from '../types/product';
import { RevisionTranslationDictionary } from '../i18n/revisionTranslations';

/**
 * Maps backend coupon rejection reason codes to the user's selected Profile language,
 * falling back to the detailed server reasonMessage (e.g. exact ₹ minimum order threshold).
 */
export function getLocalizedCouponError(
  result: Partial<CouponValidationResult> | null | undefined,
  rev: RevisionTranslationDictionary
): string {
  if (!result) return rev.couponErrInvalid;
  const code = result.reasonCode || '';
  switch (code) {
    case 'EXPIRED':
      return rev.couponErrExpired;
    case 'NOT_STARTED':
      return rev.couponErrNotStarted;
    case 'INACTIVE':
      return rev.couponErrInactive;
    case 'MIN_ORDER_NOT_MET':
      return result.reasonMessage || rev.couponErrMinOrder;
    case 'NOT_APPLICABLE':
    case 'BUY_X_GET_Y_NOT_MET':
      return result.reasonMessage || rev.couponErrNotApplicable;
    case 'TOTAL_USAGE_LIMIT_REACHED':
      return rev.couponErrTotalLimit;
    case 'USER_USAGE_LIMIT_REACHED':
      return rev.couponErrUserLimit;
    case 'FIRST_ORDER_ONLY':
      return rev.couponErrFirstOrder;
    case 'USER_NOT_ELIGIBLE':
      return rev.couponErrUserNotEligible;
    case 'INVALID_CODE':
    default:
      return result.reasonMessage || rev.couponErrInvalid;
  }
}

export function buildCouponBenefitLabel(
  coupon: CouponValidationResult,
  rev: RevisionTranslationDictionary
): string {
  const parts: string[] = [];
  if (coupon.discountAmount > 0) {
    parts.push(`-₹${Math.round(coupon.discountAmount)}`);
  }
  if (coupon.freeShipping) {
    parts.push(rev.freeShippingLabel);
  }
  if (Array.isArray(coupon.freeItems) && coupon.freeItems.length > 0) {
    const giftNames = coupon.freeItems.map((g) => g.title).join(', ');
    parts.push(`${rev.freeGiftLabel}: ${giftNames}`);
  }
  return parts.length > 0 ? parts.join(' + ') : rev.couponApplied;
}

