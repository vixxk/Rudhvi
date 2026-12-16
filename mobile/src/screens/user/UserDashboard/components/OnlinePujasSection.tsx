import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaCardSkeleton } from '../../common/Skeleton';
import { getPujaTranslation } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';

export interface PujaItem {
  id: string;
  pujaId?: string;
  title: string;
  subtitle: string;
  price: string;
  image: any;
  rawPuja?: any;
}

interface OnlinePujasSectionProps {
  sectionTitle?: string;
  ctaLabel?: string;
  hideWhenEmpty?: boolean;
  pujas?: PujaItem[];
  isLoading?: boolean;
  onViewAllPress?: () => void;
  onBookPuja?: (puja: PujaItem) => void;
  currentLanguage?: string;
}

export default function OnlinePujasSection({
  sectionTitle,
  ctaLabel,
  hideWhenEmpty = false,
  pujas = [],
  isLoading = false,
  onViewAllPress,
  onBookPuja,
  currentLanguage = 'English',
}: OnlinePujasSectionProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, pujaCardWidth, pujaImageHeight } = useResponsive();
  const pujaStrings = useMemo(() => getPujaTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const resolvedSectionTitle = sectionTitle || pujaStrings.popularPujas;
  const resolvedCtaLabel = ctaLabel || revStrings.participateLabel;

  if (hideWhenEmpty && !isLoading && (!pujas || pujas.length === 0)) {
    return null;
  }

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(19) }]}>
          {resolvedSectionTitle}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onViewAllPress}
          style={styles.viewAllBtn}
        >
          <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
            {revStrings.viewAllLabel}
          </Text>
          <Ionicons name="chevron-forward" size={scaleFont(13)} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.cardsScroll, { paddingRight: scaleWidth(16) }]}
      >
        {isLoading || !pujas || pujas.length === 0 ? (
          <>
            <PujaCardSkeleton />
            <PujaCardSkeleton />
            <PujaCardSkeleton />
          </>
        ) : (
          pujas.map((puja) => (
            <TouchableOpacity
              key={puja.id}
              activeOpacity={0.9}
              onPress={() => onBookPuja && onBookPuja(puja)}
              style={[
                styles.card,
                {
                  width: pujaCardWidth,
                  marginRight: scaleWidth(12),
                },
              ]}
            >
              {/* Puja Image */}
              <View style={[styles.imageWrapper, { height: pujaImageHeight }]}>
                <RitualImage
                  source={puja.image}
                  style={styles.pujaImage}
                  resizeMode="stretch"
                />
              </View>

              <View style={styles.detailsContainer}>
                <Text
                  numberOfLines={1}
                  style={[styles.pujaTitle, { fontSize: scaleFont(13) }]}
                >
                  {puja.title}
                </Text>

                <Text
                  numberOfLines={2}
                  style={[styles.pujaSubtitle, { fontSize: scaleFont(10.5) }]}
                >
                  {puja.subtitle}
                </Text>

                <View style={styles.bottomRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      if (onBookPuja) onBookPuja(puja);
                    }}
                    style={[
                      styles.participateBtn,
                      {
                        width: '100%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingVertical: scaleWidth(6),
                        borderRadius: scaleWidth(8),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.participateBtnText,
                        { fontSize: scaleFont(11.5) },
                      ]}
                    >
                      {resolvedCtaLabel}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionContainer: {
    marginVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingLeft: 6,
  },
  viewAllText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    marginRight: 2,
  },
  cardsScroll: {
    paddingLeft: 2,
    paddingVertical: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3EFE9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    backgroundColor: '#F7F4F0',
    position: 'relative',
    overflow: 'hidden',
  },
  pujaImage: {
    width: '100%',
    height: '100%',
  },
  detailsContainer: {
    padding: 10,
    backgroundColor: '#FFFFFF',
  },
  pujaTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  pujaSubtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 14,
    minHeight: 28,
  },
  bottomRow: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F7F5F2',
  },
  participateBtn: {
    backgroundColor: colors.primary,
  },
  participateBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
