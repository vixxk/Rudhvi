import React, { useEffect, useRef, ComponentRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { ZODIAC_SIGNS } from '../rashifalData';
import { ZodiacVectorIcon } from './ZodiacVectorIcon';

interface ZodiacStripProps {
  selectedSignId: string;
  onSelectSign: (signId: string) => void;
  userMoonSignId?: string | null;
  sectionLabel?: string;
}

export const ZodiacStrip: React.FC<ZodiacStripProps> = ({
  selectedSignId,
  onSelectSign,
  userMoonSignId,
  sectionLabel,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, contentWidth } = useResponsive();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const chipSize = scaleWidth(52);
  const chipRadius = scaleWidth(15);
  const itemWidth = scaleWidth(66);
  const itemGap = scaleWidth(8);

  useEffect(() => {
    const idx = ZODIAC_SIGNS.findIndex((s) => s.id === selectedSignId);
    if (idx >= 0 && scrollRef.current) {
      const targetX = Math.max(0, idx * (itemWidth + itemGap) - contentWidth * 0.35);
      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({ x: targetX, animated: true });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [selectedSignId, itemWidth, itemGap, contentWidth]);

  return (
    <View style={[styles.container, { paddingTop: scaleHeight(10), paddingBottom: scaleHeight(8) }]}>
      {!!sectionLabel && (
        <Text
          style={[
            styles.sectionLabel,
            {
              paddingHorizontal: horizontalPadding,
              marginBottom: scaleHeight(8),
              fontSize: scaleFont(12),
            },
          ]}
        >
          {sectionLabel}
        </Text>
      )}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        {ZODIAC_SIGNS.map((sign, index) => {
          const isSelected = sign.id === selectedSignId;
          const isUserMoon = userMoonSignId === sign.id;

          return (
            <TouchableOpacity
              key={sign.id}
              activeOpacity={0.82}
              onPress={() => onSelectSign(sign.id)}
              style={[
                styles.signItem,
                {
                  width: itemWidth,
                  marginRight: index === ZODIAC_SIGNS.length - 1 ? 0 : itemGap,
                },
              ]}
            >
              {/* Rounded Square Chip */}
              <View style={styles.chipOuter}>
                <View
                  style={[
                    styles.chipWrapper,
                    {
                      borderRadius: chipRadius + scaleWidth(3),
                      padding: scaleWidth(2),
                    },
                    isSelected && {
                      borderColor: sign.theme.primary,
                      borderWidth: 2,
                      backgroundColor: '#FFFFFF',
                    },
                  ]}
                >
                  <LinearGradient
                    colors={sign.theme.chipGradient}
                    start={{ x: 0.1, y: 0.1 }}
                    end={{ x: 0.9, y: 0.9 }}
                    style={[
                      styles.chipGradient,
                      {
                        width: chipSize,
                        height: chipSize,
                        borderRadius: chipRadius,
                        opacity: isSelected ? 1 : 0.88,
                      },
                    ]}
                  >
                    <ZodiacVectorIcon id={sign.id} size={scaleWidth(30)} color="#FFFFFF" />
                  </LinearGradient>
                </View>

                {isUserMoon && (
                  <View
                    style={[
                      styles.moonDotBadge,
                      {
                        width: scaleWidth(18),
                        height: scaleWidth(18),
                        borderRadius: scaleWidth(9),
                      },
                    ]}
                  >
                    <Ionicons name="moon" size={scaleFont(10)} color="#7A0E18" />
                  </View>
                )}
              </View>

              {/* Sign Name */}
              <Text
                numberOfLines={1}
                style={[
                  styles.signName,
                  {
                    fontSize: scaleFont(11.5),
                    marginTop: scaleHeight(5),
                    fontFamily: isSelected ? typography.sansBold : typography.sansMedium,
                    color: isSelected ? '#7A0E18' : '#334155',
                  },
                ]}
              >
                {sign.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.sanskritSub,
                  {
                    fontSize: scaleFont(9.5),
                    color: isSelected ? sign.theme.primary : '#94A3B8',
                  },
                ]}
              >
                {sign.sanskritName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FAFAF7',
  },
  sectionLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#78716C',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  signItem: {
    alignItems: 'center',
  },
  chipOuter: {
    position: 'relative',
  },
  chipWrapper: {
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chipGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  moonDotBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  signName: {
    textAlign: 'center',
  },
  sanskritSub: {
    fontFamily: typography.sansRegular,
    textAlign: 'center',
  },
});

