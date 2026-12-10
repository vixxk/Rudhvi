import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import {
  PujaPackage,
  SelectedChadhavaPackageItem,
  ChadhavaBillingCycle,
} from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';
import RichTextRenderer, { stripRichText } from '../../common/RichTextRenderer';
import { resolvePujaImageSource, RitualImage } from './PujaDetailsView';

interface SelectPackageViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  moduleType?: 'puja' | 'chadhava';
  pujaTitle?: string;
  pujaSubtitle?: string;
  pujaImage?: any;
  selectedPackage: PujaPackage | null;
  packages?: PujaPackage[];
  selectedChadhavaItems?: SelectedChadhavaPackageItem[];
  onUpdateChadhavaItem?: (
    pkg: PujaPackage,
    purchaseType: 'one_time' | 'subscription',
    delta: number
  ) => void;
  onSelectPackage: (pkg: PujaPackage) => void;
  onContinue: () => void;
}

export const SelectPackageView: React.FC<SelectPackageViewProps> = ({
  strings,
  currentLanguage = 'English',
  moduleType = 'puja',
  pujaTitle,
  pujaSubtitle,
  pujaImage,
  selectedPackage,
  packages: propPackages,
  selectedChadhavaItems = [],
  onUpdateChadhavaItem,
  onSelectPackage,
  onContinue,
}) => {
  const isChadhava = moduleType === 'chadhava';
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const [expandedId, setExpandedId] = useState<string | null>(selectedPackage?.id || null);

  useEffect(() => {
    if (selectedPackage?.id) {
      setExpandedId(selectedPackage.id);
    }
  }, [selectedPackage?.id]);

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(12));
  const bottomBarTotalHeight = scaleHeight(64) + bottomBarPaddingBottom;

  const packages = propPackages && propPackages.length > 0 ? propPackages : [];

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const getCycleLabel = (cycle?: ChadhavaBillingCycle): string => {
    switch (cycle) {
      case 'Weekly':
        return revStrings.billingWeekly;
      case 'Quarterly':
        return revStrings.billingQuarterly;
      case 'Yearly':
        return revStrings.billingYearly;
      case 'Monthly':
      default:
        return revStrings.billingMonthly;
    }
  };

  const chadhavaTotal = selectedChadhavaItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const chadhavaTotalQty = selectedChadhavaItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const canContinue = isChadhava ? chadhavaTotalQty > 0 : Boolean(selectedPackage?.id);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: bottomBarTotalHeight + scaleHeight(16),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Dynamic Compact Banner Strip */}
        <View style={[styles.compactHeroCard, { marginVertical: scaleHeight(12), borderRadius: scaleWidth(12) }]}>
          <View style={styles.compactHeroLeft}>
            <Text style={[styles.compactTag, { fontSize: scaleFont(10) }]}>
              {isChadhava ? revStrings.chadhavaTitle.toUpperCase() : strings.sacredPujaBooking.toUpperCase()}
            </Text>
            <Text style={[styles.compactTitle, { fontSize: scaleFont(15) }]} numberOfLines={2}>
              {pujaTitle || ''}
            </Text>
            {Boolean(pujaSubtitle) && (
              <Text style={[styles.compactSubtitle, { fontSize: scaleFont(11) }]} numberOfLines={2}>
                {pujaSubtitle}
              </Text>
            )}
          </View>
          <RitualImage
            source={pujaImage}
            style={[styles.compactHeroImage, { width: scaleWidth(88), height: scaleHeight(58), borderRadius: scaleWidth(8) }]}
            resizeMode="cover"
          />
        </View>

        {/* Stepper (1 Package — 2 Sankalp — 3 Payment) */}
        <PujaBookingStepper
          currentStep="package"
          strings={strings}
          style={{ marginVertical: scaleHeight(12) }}
        />

        {/* Heading */}
        <View style={{ marginVertical: scaleHeight(8) }}>
          <Text style={[styles.sectionOverline, { fontSize: scaleFont(11) }]}>
            {strings.chooseParticipation}
          </Text>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(24), marginVertical: scaleHeight(2) }]}>
            {strings.selectPujaPackage}
          </Text>
          <Text style={[styles.sectionSubtitle, { fontSize: scaleFont(13) }]}>
            {isChadhava ? revStrings.chadhavaSubtitle : strings.selectDevoteesCount}
          </Text>
        </View>

        {/* Package Cards List */}
        <View style={{ marginTop: scaleHeight(10) }}>
          {packages.length === 0 ? (
            <View style={{ padding: scaleWidth(20), backgroundColor: '#FFFFFF', borderRadius: scaleWidth(14), borderWidth: 1, borderColor: '#EBE4D8', alignItems: 'center' }}>
              <Ionicons name="cube-outline" size={scaleFont(28)} color="#B8A99A" />
              <Text style={{ fontSize: scaleFont(13), color: '#64748B', marginTop: scaleHeight(8), textAlign: 'center' }}>
                {revStrings.noPackagesConfigured}
              </Text>
            </View>
          ) : null}
          {packages.map((pkg) => {
            if (isChadhava) {
              const subItem = selectedChadhavaItems.find(
                (i) => i.id === pkg.id && i.purchaseType === 'subscription'
              );
              const oneTimeItem = selectedChadhavaItems.find(
                (i) => i.id === pkg.id && i.purchaseType === 'one_time'
              );
              const subQty = subItem?.quantity || 0;
              const oneQty = oneTimeItem?.quantity || 0;
              const isAnySelected = subQty > 0 || oneQty > 0;
              const oneTimePrice = Number(pkg.oneTimePrice ?? pkg.price ?? 0);
              const subPrice = Number(pkg.subscriptionPrice ?? 0);
              const cycleLabel = getCycleLabel(pkg.billingCycle);

              return (
                <View
                  key={pkg.id}
                  style={[
                    styles.chadhavaCard,
                    { borderRadius: scaleWidth(14), marginBottom: scaleHeight(14), padding: scaleWidth(12) },
                    isAnySelected && styles.packageCardSelected,
                  ]}
                >
                  <View style={styles.chadhavaRow}>
                    {/* Left: Image, Title & Short Description */}
                    <View style={styles.chadhavaLeft}>
                      <RitualImage
                        source={pkg.image}
                        style={{
                          width: scaleWidth(76),
                          height: scaleWidth(76),
                          borderRadius: scaleWidth(10),
                          backgroundColor: '#F0E6D8',
                        }}
                        resizeMode="cover"
                      />
                      <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                        <Text style={[styles.packageName, { fontSize: scaleFont(15) }]}>
                          {pkg.name}
                        </Text>
                        {Boolean(pkg.descriptionHtml || pkg.devoteeLabel) && (
                          pkg.descriptionHtml ? (
                            <View style={{ marginTop: scaleHeight(4) }}>
                              <RichTextRenderer
                                content={pkg.descriptionHtml}
                                baseFontSize={11}
                                color="#4B5563"
                              />
                            </View>
                          ) : (
                            <Text style={{ fontSize: scaleFont(11), color: '#4B5563', marginTop: scaleHeight(4) }}>
                              {pkg.devoteeLabel}
                            </Text>
                          )
                        )}
                      </View>
                    </View>

                    {/* Right: Subscription Button (Highlighted) + One-Time Button (Outlined) */}
                    <View style={styles.chadhavaRightActions}>
                      {pkg.subscriptionEnabled && subPrice > 0 && (
                        <View style={{ position: 'relative', marginBottom: scaleHeight(8) }}>
                          {Boolean(pkg.subscriptionBadge || pkg.tag) && (
                            <View style={[styles.subBadgePill, { borderRadius: scaleWidth(4) }]}>
                              <Text style={[styles.subBadgeText, { fontSize: scaleFont(8.5) }]}>
                                {pkg.subscriptionBadge || pkg.tag}
                              </Text>
                            </View>
                          )}
                          {subQty > 0 ? (
                            <View style={[styles.subActiveBox, { borderRadius: scaleWidth(10), padding: scaleWidth(8) }]}>
                              <Text style={[styles.subBtnText, { fontSize: scaleFont(11.5), textAlign: 'center' }]}>
                                {revStrings.firstChadhavaPrefix} ₹{subPrice}
                              </Text>
                              <View style={[styles.qtyRow, { marginTop: scaleHeight(4) }]}>
                                <TouchableOpacity
                                  onPress={() => onUpdateChadhavaItem?.(pkg, 'subscription', -1)}
                                  style={[styles.qtyCircleBtn, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}
                                >
                                  <Ionicons name="remove" size={scaleFont(14)} color="#166534" />
                                </TouchableOpacity>
                                <Text style={[styles.qtyCountWhite, { fontSize: scaleFont(13) }]}>{subQty}</Text>
                                <TouchableOpacity
                                  onPress={() => onUpdateChadhavaItem?.(pkg, 'subscription', 1)}
                                  style={[styles.qtyCircleBtn, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}
                                >
                                  <Ionicons name="add" size={scaleFont(14)} color="#166534" />
                                </TouchableOpacity>
                              </View>
                            </View>
                          ) : (
                            <TouchableOpacity
                              activeOpacity={0.88}
                              onPress={() => onUpdateChadhavaItem?.(pkg, 'subscription', 1)}
                              style={[styles.subBtn, { borderRadius: scaleWidth(10), paddingVertical: scaleHeight(9), paddingHorizontal: scaleWidth(10) }]}
                            >
                              <Text style={[styles.subBtnText, { fontSize: scaleFont(11.5) }]}>
                                {revStrings.firstChadhavaPrefix} ₹{subPrice}
                              </Text>
                            </TouchableOpacity>
                          )}
                          <Text style={[styles.subCaption, { fontSize: scaleFont(9), marginTop: scaleHeight(2) }]}>
                            {revStrings.thenPrefix} ₹{subPrice}/{cycleLabel}. {revStrings.cancelAnytime}
                          </Text>
                        </View>
                      )}

                      {pkg.oneTimeEnabled !== false && (
                        oneQty > 0 ? (
                          <View style={[styles.oneTimeActiveBox, { borderRadius: scaleWidth(10), padding: scaleWidth(7) }]}>
                            <Text style={[styles.oneTimeBtnText, { fontSize: scaleFont(11), textAlign: 'center' }]}>
                              {revStrings.oneTimeChadhavaPrefix} ₹{oneTimePrice}
                            </Text>
                            <View style={[styles.qtyRow, { marginTop: scaleHeight(4) }]}>
                              <TouchableOpacity
                                onPress={() => onUpdateChadhavaItem?.(pkg, 'one_time', -1)}
                                style={[styles.qtyCircleBtnOutline, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}
                              >
                                <Ionicons name="remove" size={scaleFont(14)} color="#800000" />
                              </TouchableOpacity>
                              <Text style={[styles.qtyCountDark, { fontSize: scaleFont(13) }]}>{oneQty}</Text>
                              <TouchableOpacity
                                onPress={() => onUpdateChadhavaItem?.(pkg, 'one_time', 1)}
                                style={[styles.qtyCircleBtnOutline, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}
                              >
                                <Ionicons name="add" size={scaleFont(14)} color="#800000" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => onUpdateChadhavaItem?.(pkg, 'one_time', 1)}
                            style={[styles.oneTimeBtn, { borderRadius: scaleWidth(10), paddingVertical: scaleHeight(8), paddingHorizontal: scaleWidth(10) }]}
                          >
                            <Text style={[styles.oneTimeBtnText, { fontSize: scaleFont(11) }]}>
                              {revStrings.oneTimeChadhavaPrefix} ₹{oneTimePrice}
                            </Text>
                          </TouchableOpacity>
                        )
                      )}
                    </View>
                  </View>
                </View>
              );
            }

            // Standard Puja Package Card
            const isSelected = selectedPackage?.id === pkg.id;
            const isExpanded = expandedId === pkg.id;

            return (
              <TouchableOpacity
                key={pkg.id}
                style={[
                  styles.packageCard,
                  { borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) },
                  isSelected && styles.packageCardSelected,
                ]}
                onPress={() => onSelectPackage(pkg)}
                activeOpacity={0.9}
              >
                {Boolean(pkg.tag) && (
                  <View style={[styles.tagBadge, { borderTopLeftRadius: scaleWidth(14), borderBottomRightRadius: scaleWidth(10) }]}>
                    <Text style={[styles.tagBadgeText, { fontSize: scaleFont(10) }]}>{pkg.tag}</Text>
                  </View>
                )}

                <View style={[styles.cardMainRow, { padding: scaleWidth(12) }]}>
                  <RitualImage
                    source={pkg.image}
                    style={[styles.packageImage, { width: scaleWidth(96), height: scaleWidth(66), borderRadius: scaleWidth(8) }]}
                    resizeMode="cover"
                  />

                  <View style={[styles.packageInfo, { marginLeft: scaleWidth(12) }]}>
                    <Text style={[styles.packageName, { fontSize: scaleFont(16.5) }]}>{pkg.name}</Text>
                    <Text style={[styles.packageDevotees, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                      {pkg.devoteeLabel}
                    </Text>
                    <Text style={[styles.packagePrice, { fontSize: scaleFont(17.5), marginTop: scaleHeight(4) }]}>
                      ₹{pkg.price.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) },
                      isSelected && styles.radioCircleSelected,
                    ]}
                  >
                    {isSelected && <Text style={[styles.radioCheckmark, { fontSize: scaleFont(14) }]}>✓</Text>}
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.expandTrigger, { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(10) }]}
                  onPress={() => toggleExpand(pkg.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.expandTriggerText, { fontSize: scaleFont(12) }]}>
                    {strings.viewPackageDetails}
                  </Text>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={scaleFont(16)}
                    color="#D99426"
                  />
                </TouchableOpacity>

                {isExpanded && (
                  <View style={[styles.expandedContent, { paddingHorizontal: scaleWidth(16), paddingBottom: scaleHeight(12) }]}>
                    {pkg.descriptionHtml && stripRichText(pkg.descriptionHtml) ? (
                      <RichTextRenderer content={pkg.descriptionHtml} baseFontSize={12} color="#475569" />
                    ) : (
                      pkg.bullets?.map((bullet, idx) => (
                        <View key={idx} style={styles.bulletRow}>
                          <Text style={[styles.bulletDot, { fontSize: scaleFont(11) }]}>• </Text>
                          <Text style={[styles.bulletText, { fontSize: scaleFont(12) }]}>{bullet}</Text>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: bottomBarPaddingBottom,
          },
        ]}
      >
        <View style={styles.bottomBarLeft}>
          <Text style={[styles.selectedLabel, { fontSize: scaleFont(9.5) }]} numberOfLines={1}>
            {strings.selectedPackageLabel}
          </Text>
          <Text style={[styles.selectedName, { fontSize: scaleFont(13.5), marginTop: scaleHeight(2) }]} numberOfLines={1}>
            {isChadhava
              ? `${chadhavaTotalQty} ${chadhavaTotalQty === 1 ? 'package' : 'packages'}`
              : selectedPackage?.name || '—'}
          </Text>
          <Text style={[styles.selectedPrice, { fontSize: scaleFont(19), marginTop: scaleHeight(2) }]} numberOfLines={1}>
            ₹{(isChadhava ? chadhavaTotal : selectedPackage?.price || 0).toLocaleString('en-IN')}
          </Text>
        </View>

        <TouchableOpacity
          disabled={!canContinue}
          style={[
            styles.continueButton,
            !canContinue && { backgroundColor: '#9CA3AF', elevation: 0 },
            {
              height: scaleHeight(44),
              borderRadius: scaleWidth(8),
              paddingHorizontal: scaleWidth(22),
              marginLeft: scaleWidth(10),
            },
          ]}
          onPress={canContinue ? onContinue : undefined}
          activeOpacity={0.88}
        >
          <Text style={[styles.continueButtonText, { fontSize: scaleFont(13.5) }]} numberOfLines={1}>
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
  compactHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#350608',
    padding: 12,
  },
  compactHeroLeft: { flex: 1, paddingRight: 8 },
  compactTag: { color: '#E8CA72', fontWeight: '700', letterSpacing: 0.5 },
  compactTitle: { color: '#FFFFFF', fontFamily: 'serif', fontWeight: '700', marginTop: 2 },
  compactSubtitle: { color: '#ECCCA4', marginTop: 2 },
  compactHeroImage: { borderWidth: 1, borderColor: '#D4AF37' },
  sectionOverline: { color: '#D48806', fontWeight: '700', letterSpacing: 0.8 },
  sectionTitle: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  sectionSubtitle: { color: '#555E6D' },
  packageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE5D5',
    position: 'relative',
    overflow: 'hidden',
  },
  chadhavaCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1.5,
    borderColor: '#E8DCB8',
  },
  chadhavaRow: {
    flexDirection: 'column',
    gap: 10,
  },
  chadhavaLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  chadhavaRightActions: {
    width: '100%',
    justifyContent: 'center',
  },
  subBadgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#D99426',
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
    zIndex: 2,
  },
  subBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  subBtn: {
    backgroundColor: '#9E1B22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subActiveBox: {
    backgroundColor: '#9E1B22',
  },
  subBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  subCaption: {
    color: '#475569',
    textAlign: 'center',
    fontWeight: '500',
  },
  oneTimeBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#D4B895',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneTimeActiveBox: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1.5,
    borderColor: '#C2410C',
  },
  oneTimeBtnText: {
    color: '#6B2A14',
    fontWeight: '700',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  qtyCircleBtn: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCircleBtnOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C2410C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCountWhite: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  qtyCountDark: {
    color: '#800000',
    fontWeight: '800',
  },
  packageCardSelected: { borderColor: '#E29E25', backgroundColor: '#FFFCF7' },
  tagBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 3,
    zIndex: 2,
  },
  tagBadgeText: { color: '#FFFFFF', fontWeight: '800' },
  cardMainRow: { flexDirection: 'row', alignItems: 'center' },
  packageImage: { backgroundColor: '#F0E6D8' },
  packageInfo: { flex: 1 },
  packageName: { fontFamily: 'serif', fontWeight: '700', color: '#800000' },
  packageDevotees: { color: '#64748B', fontWeight: '500' },
  packagePrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#1E293B',
  },
  radioCircle: {
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: { borderColor: '#F59E0B', backgroundColor: '#F59E0B' },
  radioCheckmark: { color: '#FFFFFF', fontWeight: '800' },
  expandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3EFE6',
  },
  expandTriggerText: { color: '#475569', fontWeight: '500' },
  expandedContent: { paddingTop: 4 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginVertical: 2 },
  bulletDot: { color: '#64748B' },
  bulletText: { flex: 1, color: '#475569', lineHeight: 18 },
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
  bottomBarLeft: { flex: 1, justifyContent: 'center', paddingRight: 6 },
  selectedLabel: { color: '#8C95A6', fontWeight: '700', letterSpacing: 0.5 },
  selectedName: { color: '#1E293B', fontWeight: '700' },
  selectedPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#8A141A',
  },
  continueButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  continueButtonText: { color: '#FFFFFF', fontWeight: '700' },
});
