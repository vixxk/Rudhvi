import React, { useState, useEffect } from 'react';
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
import { PujaPackage } from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';

interface SelectPackageViewProps {
  strings: PujaTranslationDictionary;
  selectedPackage: PujaPackage;
  packages?: PujaPackage[];
  onSelectPackage: (pkg: PujaPackage) => void;
  onContinue: () => void;
}

export const SelectPackageView: React.FC<SelectPackageViewProps> = ({
  strings,
  selectedPackage,
  packages: propPackages,
  onSelectPackage,
  onContinue,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const [expandedId, setExpandedId] = useState<string | null>(selectedPackage?.id || null);

  useEffect(() => {
    if (selectedPackage?.id) {
      setExpandedId(selectedPackage.id);
    }
  }, [selectedPackage?.id]);

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(12));
  const bottomBarTotalHeight = scaleHeight(64) + bottomBarPaddingBottom;

  const defaultPackages: PujaPackage[] = [
    {
      id: 'single',
      name: strings.pkgSingle,
      devoteeCount: 1,
      devoteeLabel: strings.pkgSingleDesc,
      price: 499,
      image: require('../../../../../assets/puja/single_pkg.jpg'),
      bullets: [
        strings.bulletSingleDevotee,
        strings.bulletPanditCall,
        strings.bulletOptionalOfferings,
        strings.bulletPrasadDelivery,
      ],
    },
    {
      id: 'couple',
      name: strings.pkgCouple,
      tag: strings.mostOffered,
      devoteeCount: 2,
      devoteeLabel: strings.pkgCoupleDesc,
      price: 799,
      image: require('../../../../../assets/puja/couple_pkg.jpg'),
      bullets: [
        strings.bulletCoupleDevotees,
        strings.bulletPanditCall,
        strings.bulletOptionalOfferings,
        strings.bulletPrasadDelivery,
      ],
    },
    {
      id: 'family',
      name: strings.pkgFamily,
      tag: strings.popular,
      devoteeCount: 4,
      devoteeLabel: strings.pkgFamilyDesc,
      price: 1399,
      image: require('../../../../../assets/puja/family_pkg.jpg'),
      bullets: [
        strings.bulletFamilyDevotees,
        strings.bulletPanditCall,
        strings.bulletOptionalOfferings,
        strings.bulletPrasadDelivery,
      ],
    },
    {
      id: 'vip',
      name: strings.pkgVip,
      devoteeCount: 6,
      devoteeLabel: strings.pkgVipDesc,
      price: 4999,
      image: require('../../../../../assets/puja/vip_pkg.jpg'),
      bullets: [
        strings.bulletDevoteeCount,
        strings.bulletPanditCall,
        strings.bulletOptionalOfferings,
        strings.bulletPrasadDelivery,
      ],
    },
  ];

  const packages = propPackages && propPackages.length > 0 ? propPackages : defaultPackages;

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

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
        {/* Compact Puja Banner Strip */}
        <View style={[styles.compactHeroCard, { marginVertical: scaleHeight(12), borderRadius: scaleWidth(12) }]}>
          <View style={styles.compactHeroLeft}>
            <Text style={[styles.compactTag, { fontSize: scaleFont(10) }]}>ONLINE PUJA BOOKING</Text>
            <Text style={[styles.compactTitle, { fontSize: scaleFont(15) }]}>Tarapith Maa Tara Puja</Text>
            <Text style={[styles.compactSubtitle, { fontSize: scaleFont(11) }]}>
              Seek divine protection and blessings
            </Text>
          </View>
          <Image
            source={require('../../../../../assets/puja/maa_tara_banner.jpg')}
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
            {strings.selectDevoteesCount}
          </Text>
        </View>

        {/* Package Cards List */}
        <View style={{ marginTop: scaleHeight(10) }}>
          {packages.map((pkg) => {
            const isSelected = selectedPackage.id === pkg.id;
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
                {/* Top Badge if any */}
                {pkg.tag && (
                  <View style={[styles.tagBadge, { borderTopLeftRadius: scaleWidth(14), borderBottomRightRadius: scaleWidth(10) }]}>
                    <Text style={[styles.tagBadgeText, { fontSize: scaleFont(10) }]}>{pkg.tag}</Text>
                  </View>
                )}

                <View style={[styles.cardMainRow, { padding: scaleWidth(12) }]}>
                  {/* Package Image */}
                  <Image
                    source={pkg.image}
                    style={[styles.packageImage, { width: scaleWidth(100), height: scaleWidth(64), borderRadius: scaleWidth(8) }]}
                    resizeMode="cover"
                  />

                  {/* Title & Devotees Count */}
                  <View style={[styles.packageInfo, { marginLeft: scaleWidth(12) }]}>
                    <Text style={[styles.packageName, { fontSize: scaleFont(17) }]}>{pkg.name}</Text>
                    <Text style={[styles.packageDevotees, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                      {pkg.devoteeLabel}
                    </Text>
                    <Text style={[styles.packagePrice, { fontSize: scaleFont(18), marginTop: scaleHeight(4) }]}>
                      ₹{pkg.price.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  {/* Radio Button */}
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

                {/* Expand / Collapse Details Trigger */}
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

                {/* Expanded Bullet Points */}
                {isExpanded && pkg.bullets && (
                  <View style={[styles.expandedContent, { paddingHorizontal: scaleWidth(16), paddingBottom: scaleHeight(12) }]}>
                    {pkg.bullets.map((bullet, idx) => (
                      <View key={idx} style={styles.bulletRow}>
                        <Text style={[styles.bulletDot, { fontSize: scaleFont(11) }]}>• </Text>
                        <Text style={[styles.bulletText, { fontSize: scaleFont(12) }]}>{bullet}</Text>
                      </View>
                    ))}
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
          <Text
            style={[styles.selectedLabel, { fontSize: scaleFont(9.5) }]}
            numberOfLines={1}
          >
            {strings.selectedPackageLabel}
          </Text>
          <Text
            style={[styles.selectedName, { fontSize: scaleFont(14), marginTop: scaleHeight(2) }]}
            numberOfLines={1}
          >
            {selectedPackage.name}
          </Text>
          <Text
            style={[styles.selectedPrice, { fontSize: scaleFont(20), marginTop: scaleHeight(2) }]}
            numberOfLines={1}
          >
            ₹{selectedPackage.price.toLocaleString('en-IN')}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.continueButton,
            {
              height: scaleHeight(44),
              borderRadius: scaleWidth(8),
              paddingHorizontal: scaleWidth(22),
              marginLeft: scaleWidth(10),
            },
          ]}
          onPress={onContinue}
          activeOpacity={0.88}
        >
          <Text
            style={[styles.continueButtonText, { fontSize: scaleFont(13.5) }]}
            numberOfLines={1}
          >
            {strings.continue}  →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContent: {
    paddingBottom: 90,
  },
  compactHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#350608',
    padding: 12,
  },
  compactHeroLeft: {
    flex: 1,
    paddingRight: 8,
  },
  compactTag: {
    color: '#E8CA72',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  compactTitle: {
    color: '#FFFFFF',
    fontFamily: 'serif',
    fontWeight: '700',
    marginTop: 2,
  },
  compactSubtitle: {
    color: '#ECCCA4',
    marginTop: 2,
  },
  compactHeroImage: {
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepLabelActive: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E0D6C3',
    marginHorizontal: 8,
  },
  stepCircleInactive: {
    backgroundColor: '#FFF6E9',
    borderWidth: 1,
    borderColor: '#D4C7A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextInactive: {
    color: '#7C818C',
    fontWeight: '600',
  },
  stepLabelInactive: {
    color: '#7C818C',
    fontWeight: '500',
  },
  sectionOverline: {
    color: '#D48806',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sectionTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  sectionSubtitle: {
    color: '#555E6D',
  },
  packageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE5D5',
    position: 'relative',
    overflow: 'hidden',
  },
  packageCardSelected: {
    borderColor: '#E29E25',
    backgroundColor: '#FFFCF7',
  },
  tagBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 3,
    zIndex: 2,
  },
  tagBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packageImage: {
    backgroundColor: '#F0E6D8',
  },
  packageInfo: {
    flex: 1,
  },
  packageName: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  packageDevotees: {
    color: '#64748B',
    fontWeight: '500',
  },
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
  radioCircleSelected: {
    borderColor: '#F59E0B',
    backgroundColor: '#F59E0B',
  },
  radioCheckmark: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  expandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3EFE6',
  },
  expandTriggerText: {
    color: '#475569',
    fontWeight: '500',
  },
  expandedContent: {
    paddingTop: 4,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 2,
  },
  bulletDot: {
    color: '#64748B',
  },
  bulletText: {
    flex: 1,
    color: '#475569',
    lineHeight: 18,
  },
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
  bottomBarLeft: {
    justifyContent: 'center',
    paddingRight: 6,
  },
  selectedLabel: {
    color: '#8C95A6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  selectedName: {
    color: '#1E293B',
    fontWeight: '700',
  },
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
  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
