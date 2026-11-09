import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../../../../theme/useResponsive';
import { ZODIAC_SIGNS, ZodiacSign } from '../rashifalData';
import { ZodiacVectorIcon } from './ZodiacVectorIcon';

interface ZodiacStripProps {
  selectedSignId: string;
  onSelectSign: (signId: string) => void;
}

export const ZodiacStrip: React.FC<ZodiacStripProps> = ({
  selectedSignId,
  onSelectSign,
}) => {
  const { scaleWidth, scaleFont } = useResponsive();
  const chipSize = scaleWidth(56);
  const chipRadius = scaleWidth(15);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {ZODIAC_SIGNS.map((sign) => {
          const isSelected = sign.id === selectedSignId;

          return (
            <TouchableOpacity
              key={sign.id}
              activeOpacity={0.8}
              onPress={() => onSelectSign(sign.id)}
              style={[styles.signItem, { width: scaleWidth(68) }]}
            >
              {/* Rounded Square Chip */}
              <View
                style={[
                  styles.chipWrapper,
                  isSelected && {
                    borderColor: sign.theme.primary,
                    borderWidth: 2.5,
                    transform: [{ scale: 1.04 }],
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
                    },
                  ]}
                >
                  <ZodiacVectorIcon id={sign.id} size={scaleWidth(32)} color="#FFFFFF" />
                </LinearGradient>
              </View>

              {/* Sign Name */}
              <Text
                numberOfLines={1}
                style={[
                  styles.signName,
                  {
                    fontSize: scaleFont(12),
                    color: isSelected ? '#0F172A' : '#475569',
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {sign.name}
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
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  signItem: {
    alignItems: 'center',
    marginRight: 10,
  },
  chipWrapper: {
    borderRadius: 17,
    padding: 2,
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
  signName: {
    marginTop: 6,
    textAlign: 'center',
  },
});

