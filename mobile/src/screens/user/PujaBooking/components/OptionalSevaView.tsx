import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { OptionalSeva, PujaPackage } from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';
import { resolvePujaImageSource, RitualImage } from './PujaDetailsView';
import { PrasadDeliveryAddressCard } from './PrasadDeliveryAddressCard';
import { SavedAddress } from '../../Shop/components/CartView';

export interface AddOnGroupSection {
  _id: string;
  groupName: string;
  badge?: string;
  comboDiscountEnabled?: boolean;
  discountType?: 'combo_price' | 'percentage' | 'flat';
  discountValue?: number;
  regularTotal?: number;
  comboPrice?: number;
  comboDiscountAmount?: number;
  comboSavingsPercent?: number;
  addOns: OptionalSeva[];
}

export function computeAppliedAddOnGroupDiscounts(
  groups: AddOnGroupSection[],
  selectedSevas: OptionalSeva[]
) {
  const selectedIds = new Set((selectedSevas || []).map((s) => s.id));
  let totalSavings = 0;
  for (const grp of groups || []) {
    if (!grp?.comboDiscountEnabled || !grp.comboDiscountAmount || grp.comboDiscountAmount <= 0) {
      continue;
    }
    if (!grp.addOns || grp.addOns.length === 0) continue;
    if (grp.addOns.every((a) => selectedIds.has(a.id))) {
      totalSavings += grp.comboDiscountAmount;
    }
  }
  const regularSevaTotal = (selectedSevas || []).reduce((acc, s) => acc + s.price, 0);
  const netSevaTotal = Math.max(0, regularSevaTotal - totalSavings);
  return { regularSevaTotal, totalSavings, netSevaTotal };
}

interface OptionalSevaViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  pujaTitle?: string;
  pujaImage?: any;
  selectedPackage: PujaPackage | null;
  packageSubtotalOverride?: number;
  addOnGroups?: AddOnGroupSection[];
  singleAddOns?: OptionalSeva[];
  selectedSevas: OptionalSeva[];
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  fallbackPhone?: string;
  onOpenAddressModal?: () => void;
  onToggleSeva: (seva: OptionalSeva) => void;
  onToggleSevaGroup?: (group: AddOnGroupSection, selectAll: boolean) => void;
  onBack: () => void;
  onContinue: () => void;
  onChangePackage: () => void;
}

export const OptionalSevaView: React.FC<OptionalSevaViewProps> = ({
  strings,
  currentLanguage = 'English',
  pujaTitle = '',
  pujaImage,
  selectedPackage,
  packageSubtotalOverride,
  addOnGroups = [],
  singleAddOns = [],
  selectedSevas,
  requiresShipping = false,
  selectedAddress = null,
  fallbackPhone = '',
  onOpenAddressModal,
  onToggleSeva,
  onToggleSevaGroup,
  onBack,
  onContinue,
  onChangePackage,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const effectivePackagePrice = packageSubtotalOverride ?? selectedPackage?.price ?? 0;
  const { totalSavings: comboSavings, netSevaTotal: totalSevaAmount } = useMemo(
    () => computeAppliedAddOnGroupDiscounts(addOnGroups, selectedSevas),
    [addOnGroups, selectedSevas]
  );
  const hasAnyAddOns =
    addOnGroups.some((g) => g.addOns && g.addOns.length > 0) || singleAddOns.length > 0;

  const renderAddOnCard = (seva: OptionalSeva) => {
    const isSelected = selectedSevas.some((s) => s.id === seva.id);
    return (
      <TouchableOpacity
        key={seva.id}
        style={[
          styles.sevaCard,
          { borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) },
          isSelected && styles.sevaCardSelected,
        ]}
        onPress={() => onToggleSeva(seva)}
        activeOpacity={0.88}
      >
        {Boolean(seva.tag) && (
          <View style={[styles.sevaBadge, { borderTopLeftRadius: scaleWidth(14), borderBottomRightRadius: scaleWidth(10) }]}>
            <Text style={[styles.sevaBadgeText, { fontSize: scaleFont(10) }]}>{seva.tag}</Text>
          </View>
        )}

        <View style={[styles.sevaMainRow, { padding: scaleWidth(12) }]}>
          <RitualImage
            source={seva.image}
            style={[styles.sevaImage, { width: scaleWidth(96), height: scaleWidth(68), borderRadius: scaleWidth(8) }]}
            resizeMode="stretch"
          />

          <View style={[styles.sevaInfo, { marginLeft: scaleWidth(12) }]}>
            <Text style={[styles.sevaName, { fontSize: scaleFont(15.5) }]}>{seva.name}</Text>
            {Boolean(seva.description) && (
              <Text style={[styles.sevaDescription, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                {seva.description}
              </Text>
            )}
            <Text style={[styles.sevaPrice, { fontSize: scaleFont(17), marginTop: scaleHeight(4) }]}>
              ₹{seva.price.toLocaleString('en-IN')}
            </Text>
          </View>

          <View
            style={[
              styles.checkboxCircle,
              { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) },
              isSelected && styles.checkboxCircleSelected,
            ]}
          >
            {isSelected && <Text style={[styles.checkText, { fontSize: scaleFont(14) }]}>✓</Text>}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: scaleHeight(100) + Math.max(insets.bottom, 12),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }}>
          <Text style={[styles.sectionOverline, { fontSize: scaleFont(11) }]}>
            {strings.sacredPujaBooking}
          </Text>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(23), marginVertical: scaleHeight(2) }]}>
            {strings.completeYourSankalp}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(13) }]}>
            {strings.enhancePujaExperience}
          </Text>
        </View>

        {/* Dynamic Selected Package Summary Card */}
        <View style={[styles.summaryCard, { borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
          <RitualImage
            source={pujaImage}
            style={[styles.summaryImage, { width: scaleWidth(74), height: scaleHeight(54), borderRadius: scaleWidth(8) }]}
            resizeMode="stretch"
          />
          <View style={[styles.summaryTextGroup, { marginLeft: scaleWidth(12) }]}>
            <Text style={[styles.summaryPujaTitle, { fontSize: scaleFont(14) }]} numberOfLines={1}>
              {pujaTitle}
            </Text>
            <Text style={[styles.summaryPackageTag, { fontSize: scaleFont(10), marginTop: scaleHeight(2) }]}>
              {strings.selectedPackageLabel}
            </Text>
            <View style={styles.summaryPackageRow}>
              <Text style={[styles.summaryPackageName, { fontSize: scaleFont(12), flexShrink: 1 }]} numberOfLines={1}>
                {selectedPackage?.name || '—'}
              </Text>
              <TouchableOpacity onPress={onChangePackage} activeOpacity={0.7}>
                <Text style={[styles.changeButtonText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                  {strings.change}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={[styles.summaryPrice, { fontSize: scaleFont(18) }]}>
            ₹{effectivePackagePrice.toLocaleString('en-IN')}
          </Text>
        </View>

        <PujaBookingStepper
          currentStep="sankalp"
          strings={strings}
          onStepPress={(step) => {
            if (step === 'package') onChangePackage();
          }}
          style={{ marginBottom: scaleHeight(16) }}
        />

        <View style={{ marginBottom: scaleHeight(12) }}>
          <Text style={[styles.stepHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(2) }]}>
            {strings.addOptionalSeva}
          </Text>
          <Text style={[styles.stepSubtitle, { fontSize: scaleFont(12) }]}>
            {strings.enhancePujaExperience}
          </Text>
        </View>

        {!hasAnyAddOns ? (
          <View style={[styles.emptyCard, { borderRadius: scaleWidth(12), padding: scaleWidth(16) }]}>
            <Text style={{ fontSize: scaleFont(13), color: '#64748B', textAlign: 'center' }}>
              {revStrings.noAddOnsMessage}
            </Text>
          </View>
        ) : (
          <>
            {addOnGroups.map((group) => {
              if (!group.addOns || group.addOns.length === 0) return null;
              const selectedSet = new Set(selectedSevas.map((s) => s.id));
              const isComboActive =
                Boolean(group.comboDiscountEnabled) &&
                Number(group.comboDiscountAmount || 0) > 0;
              const isGroupFullySelected = group.addOns.every((a) => selectedSet.has(a.id));

              return (
                <View key={group._id || group.groupName} style={{ marginBottom: scaleHeight(8) }}>
                  <Text style={[styles.groupTitle, { fontSize: scaleFont(14.5), marginBottom: scaleHeight(8) }]}>
                    {group.groupName}
                  </Text>

                  {isComboActive && (
                    <TouchableOpacity
                      activeOpacity={0.88}
                      onPress={() => onToggleSevaGroup?.(group, !isGroupFullySelected)}
                      style={[
                        styles.comboBannerCard,
                        isGroupFullySelected && styles.comboBannerCardActive,
                        {
                          borderRadius: scaleWidth(12),
                          padding: scaleWidth(12),
                          marginBottom: scaleHeight(10),
                        },
                      ]}
                    >
                      <View style={{ flex: 1, paddingRight: scaleWidth(8) }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: scaleWidth(6) }}>
                          <View style={[styles.comboBadgePill, { borderRadius: scaleWidth(6), paddingHorizontal: scaleWidth(7), paddingVertical: scaleHeight(2) }]}>
                            <Text style={[styles.comboBadgeText, { fontSize: scaleFont(9.5) }]}>
                              {group.badge || revStrings.comboOfferLabel}
                            </Text>
                          </View>
                          <Text style={[styles.comboSavingsTag, { fontSize: scaleFont(10.5) }]}>
                            {revStrings.savePrefix} ₹{Number(group.comboDiscountAmount || 0).toLocaleString('en-IN')}
                            {group.comboSavingsPercent ? ` (${group.comboSavingsPercent}% OFF)` : ''}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: scaleHeight(5), gap: scaleWidth(6) }}>
                          <Text style={[styles.comboPriceNow, { fontSize: scaleFont(16) }]}>
                            ₹{Number(group.comboPrice || 0).toLocaleString('en-IN')}
                          </Text>
                          <Text style={[styles.comboPriceStrike, { fontSize: scaleFont(12) }]}>
                            ₹{Number(group.regularTotal || 0).toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.comboActionPill,
                          isGroupFullySelected && styles.comboActionPillApplied,
                          { borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(7) },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.comboActionText,
                            isGroupFullySelected && styles.comboActionTextApplied,
                            { fontSize: scaleFont(11.5) },
                          ]}
                        >
                          {isGroupFullySelected ? `✓ ${revStrings.comboAppliedLabel}` : revStrings.selectComboBtn}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}

                  {group.addOns.map(renderAddOnCard)}
                </View>
              );
            })}
            {singleAddOns.map(renderAddOnCard)}
          </>
        )}

        {/* Prasad Delivery Address Card (appears immediately when Prasad delivery is selected) */}
        {requiresShipping && (
          <View style={{ marginTop: scaleHeight(10) }}>
            <PrasadDeliveryAddressCard
              strings={strings}
              selectedAddress={selectedAddress}
              fallbackPhone={fallbackPhone}
              onOpenAddressModal={onOpenAddressModal}
            />
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: Math.max(insets.bottom, scaleHeight(12)) + scaleHeight(4),
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.backButton, { height: scaleHeight(40), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(14) }]}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Text style={[styles.backButtonText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
        </TouchableOpacity>

        <View style={styles.priceSummaryColumn}>
          <Text style={[styles.priceSummaryLabel, { fontSize: scaleFont(10) }]}>{strings.selectedSeva}</Text>
          <Text style={[styles.priceSummaryValueRed, { fontSize: scaleFont(14) }]}>
            ₹{totalSevaAmount.toLocaleString('en-IN')}
          </Text>
          {comboSavings > 0 && (
            <Text style={{ fontSize: scaleFont(9), fontWeight: '700', color: '#15803D' }}>
              -{`₹${comboSavings}`}
            </Text>
          )}
        </View>

        <View style={styles.priceSummaryDivider} />

        <View style={styles.priceSummaryColumn}>
          <Text style={[styles.priceSummaryLabel, { fontSize: scaleFont(10) }]}>{strings.package}</Text>
          <Text style={[styles.priceSummaryValueRed, { fontSize: scaleFont(14) }]}>
            ₹{effectivePackagePrice.toLocaleString('en-IN')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.continueButton, { height: scaleHeight(44), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(20) }]}
          onPress={onContinue}
          activeOpacity={0.88}
        >
          <Text style={[styles.continueButtonText, { fontSize: scaleFont(13) }]}>
            {strings.continue}  →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCFAF7' },
  scrollContent: { paddingBottom: 90 },
  sectionOverline: { color: '#D48806', fontWeight: '700', letterSpacing: 0.8 },
  mainHeading: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  subHeading: { color: '#555E6D' },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    padding: 10,
  },
  summaryImage: { backgroundColor: '#4A080C' },
  summaryTextGroup: { flex: 1 },
  summaryPujaTitle: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  summaryPackageTag: { color: '#8C95A6', fontWeight: '700', letterSpacing: 0.5 },
  summaryPackageRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  summaryPackageName: { color: '#1E293B', fontWeight: '700' },
  changeButtonText: { color: '#D48806', fontWeight: '700', textDecorationLine: 'underline' },
  summaryPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  stepHeading: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  stepSubtitle: { color: '#555E6D' },
  groupTitle: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  comboBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: '#FCD34D',
  },
  comboBannerCardActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  comboBadgePill: {
    backgroundColor: '#92400E',
  },
  comboBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  comboSavingsTag: {
    color: '#15803D',
    fontWeight: '700',
  },
  comboPriceNow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '800',
    color: '#800000',
  },
  comboPriceStrike: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  comboActionPill: {
    backgroundColor: '#8B0D18',
  },
  comboActionPillApplied: {
    backgroundColor: '#15803D',
  },
  comboActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  comboActionTextApplied: {
    color: '#FFFFFF',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  sevaCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE5D5',
    position: 'relative',
    overflow: 'hidden',
  },
  sevaCardSelected: { borderColor: '#E29E25', backgroundColor: '#FFFCF7' },
  sevaBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 3,
    zIndex: 2,
  },
  sevaBadgeText: { color: '#FFFFFF', fontWeight: '800' },
  sevaMainRow: { flexDirection: 'row', alignItems: 'center' },
  sevaImage: { backgroundColor: '#F0E6D8' },
  sevaInfo: { flex: 1 },
  sevaName: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  sevaDescription: { color: '#64748B', lineHeight: 16 },
  sevaPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#1E293B',
  },
  checkboxCircle: {
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCircleSelected: { borderColor: '#F59E0B', backgroundColor: '#F59E0B' },
  checkText: { color: '#FFFFFF', fontWeight: '800' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#D4B895',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: { color: '#800000', fontWeight: '700' },
  priceSummaryColumn: { alignItems: 'center' },
  priceSummaryLabel: { color: '#64748B', fontWeight: '600' },
  priceSummaryValueRed: { fontWeight: '800', color: '#800000' },
  priceSummaryDivider: { width: 1, height: 26, backgroundColor: '#E5DEC9' },
  continueButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  continueButtonText: { color: '#FFFFFF', fontWeight: '700' },
});
