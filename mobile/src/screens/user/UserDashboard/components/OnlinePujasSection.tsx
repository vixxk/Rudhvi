import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaCardSkeleton } from '../../common/Skeleton';

export interface PujaItem {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  image: any;
}

interface OnlinePujasSectionProps {
  pujas?: PujaItem[];
  isLoading?: boolean;
  onViewAllPress?: () => void;
  onBookPuja?: (puja: PujaItem) => void;
}

export default function OnlinePujasSection({
  pujas = [],
  isLoading = false,
  onViewAllPress,
  onBookPuja,
}: OnlinePujasSectionProps): React.JSX.Element {
  const { scaleFont, scaleWidth, pujaCardWidth, pujaImageHeight } = useResponsive();

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(19) }]}>
          Popular Online Pujas
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onViewAllPress}
          style={styles.viewAllBtn}
        >
          <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
            View All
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
            <View
              key={puja.id}
              style={[
                styles.card,
                {
                  width: pujaCardWidth,
                  marginRight: scaleWidth(12),
                },
              ]}
            >
              <View style={[styles.imageWrapper, { height: pujaImageHeight }]}>
                <Image
                  source={puja.image}
                  style={styles.pujaImage}
                  resizeMode="cover"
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
                  <Text style={[styles.priceText, { fontSize: scaleFont(11.5) }]}>
                    {puja.price}
                  </Text>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => onBookPuja && onBookPuja(puja)}
                    style={[
                      styles.participateBtn,
                      {
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleWidth(4),
                        borderRadius: scaleWidth(8),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.participateBtnText,
                        { fontSize: scaleFont(11) },
                      ]}
                    >
                      Participate
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F7F5F2',
  },
  priceText: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  participateBtn: {
    backgroundColor: colors.primary,
  },
  participateBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
