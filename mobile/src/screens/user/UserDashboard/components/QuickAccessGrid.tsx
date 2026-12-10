import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getTranslation } from '../../../../i18n/translations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

export interface ServiceItem {
  id: string;
  title: string;
  subtitle: string;
  subtitleColor?: string;
  image: any;
  badgeType?: 'text' | 'icon';
  badgeText?: string;
  badgeIcon?: keyof typeof Ionicons.glyphMap;
}

interface QuickAccessGridProps {
  onSelectService?: (service: ServiceItem) => void;
  currentLanguage?: string;
}

export default function QuickAccessGrid({
  onSelectService,
  currentLanguage = 'English',
}: QuickAccessGridProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, gridItemWidth, avatarSize } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const services: ServiceItem[] = useMemo(
    () => [
      {
        id: 'ai-astrologer',
        title: 'AI Astrologer',
        subtitle: 'Free 2 Mins',
        subtitleColor: '#D32F2F',
        image: require('../../../../../assets/dashboard/ai_astrologer.jpg'),
        badgeType: 'text',
        badgeText: 'FREE',
      },
      {
        id: 'chat-call',
        title: 'Chat & Call',
        subtitle: 'Astrologer',
        image: require('../../../../../assets/dashboard/chat_call.jpg'),
      },
      {
        id: 'online-puja',
        title: 'Online Puja',
        subtitle: 'Book Now',
        image: require('../../../../../assets/dashboard/online_puja.jpg'),
      },
      {
        id: 'chadhava',
        title: revStrings.quickChadhavaTitle,
        subtitle: revStrings.quickChadhavaSubtitle,
        image: require('../../../../../assets/dashboard/chadhava.jpg'),
      },
      {
        id: 'sacred-store',
        title: revStrings.unifiedStoreTitle,
        subtitle: strings.shopNow || 'Shop Now',
        image: require('../../../../../assets/dashboard/spiritual_products.jpg'),
      },
      {
        id: 'palm-reading',
        title: 'Palm Reading',
        subtitle: 'Scan Your Palm',
        image: require('../../../../../assets/dashboard/palm_reading.jpg'),
      },
      {
        id: 'rashifal',
        title: 'Rashifal',
        subtitle: 'Daily Guidance',
        image: require('../../../../../assets/dashboard/rashifal.jpg'),
      },
      {
        id: 'kundli',
        title: 'Kundli',
        subtitle: 'Birth Chart',
        image: require('../../../../../assets/dashboard/kundli.jpg'),
      },
    ],
    [revStrings.quickChadhavaSubtitle, revStrings.quickChadhavaTitle, revStrings.unifiedStoreTitle, strings.shopNow]
  );

  return (
    <View style={[styles.gridContainer, { rowGap: scaleHeight(16) }]}>
      {services.map((item) => (
        <TouchableOpacity
          key={item.id}
          activeOpacity={0.8}
          onPress={() => onSelectService && onSelectService(item)}
          style={[styles.itemWrapper, { width: gridItemWidth }]}
        >
          <View style={[styles.avatarGlow, { width: avatarSize + 6, height: avatarSize + 6, borderRadius: (avatarSize + 6) / 2 }]}>
            <Image
              source={item.image}
              style={[
                styles.avatarImage,
                {
                  width: avatarSize,
                  height: avatarSize,
                  borderRadius: avatarSize / 2,
                },
              ]}
              resizeMode="cover"
            />

            {item.badgeType === 'text' && (
              <View
                style={[
                  styles.textBadge,
                  {
                    paddingHorizontal: scaleWidth(5),
                    paddingVertical: scaleWidth(1.5),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.textBadgeLabel,
                    {
                      fontSize: scaleFont(8.5),
                      lineHeight: scaleFont(11),
                    },
                  ]}
                >
                  {item.badgeText}
                </Text>
              </View>
            )}

            {item.badgeType === 'icon' && (
              <View style={styles.iconBadge}>
                <Ionicons name={item.badgeIcon!} size={scaleFont(10)} color="#FFFFFF" />
              </View>
            )}
          </View>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.itemTitle,
              {
                fontSize: scaleFont(11.5),
                marginTop: scaleHeight(6),
              },
            ]}
          >
            {item.title}
          </Text>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.itemSubtitle,
              {
                fontSize: scaleFont(9.5),
                color: item.subtitleColor || '#78787E',
                marginTop: scaleHeight(2),
              },
            ]}
          >
            {item.subtitle}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  itemWrapper: {
    alignItems: 'center',
  },
  avatarGlow: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8F2',
    borderWidth: 1.5,
    borderColor: '#FBE8DC',
    position: 'relative',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarImage: {
    backgroundColor: '#F5EBE1',
  },
  textBadge: {
    position: 'absolute',
    bottom: -1,
    right: -2,
    backgroundColor: '#E53935',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBadgeLabel: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontFamily: typography.sansBold,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
  iconBadge: {
    position: 'absolute',
    bottom: -1,
    right: -2,
    backgroundColor: '#E53935',
    width: 17,
    height: 17,
    borderRadius: 8.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  itemTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
    textAlign: 'center',
  },
  itemSubtitle: {
    fontFamily: typography.sansMedium,
    textAlign: 'center',
  },
});
