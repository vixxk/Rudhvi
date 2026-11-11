import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface TrustStripProps {
  strings: TranslationDictionary;
}

export default function TrustStrip({ strings }: TrustStripProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  return (
    <View
      style={[
        styles.stripContainer,
        {
          borderRadius: scaleWidth(10),
          paddingVertical: scaleHeight(9.5),
          paddingHorizontal: scaleWidth(6),
          marginVertical: scaleHeight(10),
        },
      ]}
    >
      {/* 1. Sacred essentials */}
      <View style={styles.item}>
        <LotusIcon size={scaleFont(15)} color="#D99426" />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.text, { fontSize: scaleFont(11), marginLeft: scaleWidth(5) }]}
        >
          {strings.trustSacred}
        </Text>
      </View>

      <View style={[styles.separator, { height: scaleHeight(18) }]} />

      {/* 2. Carefully packed */}
      <View style={styles.item}>
        <Ionicons name="cube-outline" size={scaleFont(15)} color="#D99426" />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.text, { fontSize: scaleFont(11), marginLeft: scaleWidth(5) }]}
        >
          {strings.trustPacked}
        </Text>
      </View>

      <View style={[styles.separator, { height: scaleHeight(18) }]} />

      {/* 3. Easy checkout */}
      <View style={styles.item}>
        <Ionicons name="shield-checkmark-outline" size={scaleFont(15)} color="#D99426" />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.text, { fontSize: scaleFont(11), marginLeft: scaleWidth(5) }]}
        >
          {strings.trustCheckout}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stripContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8EE',
    borderWidth: 1,
    borderColor: '#F3E5D0',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
    marginVertical: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  text: {
    fontFamily: typography.sansMedium,
    color: '#6B543E',
    marginLeft: 5,
    fontWeight: '500',
  },
  separator: {
    width: 1,
    height: 18,
    backgroundColor: '#EBDDC7',
  },
});
