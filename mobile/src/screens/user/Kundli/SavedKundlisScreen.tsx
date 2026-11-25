import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';

interface SavedKundliItem {
  id: string;
  name: string;
  dob: string;
  time: string;
  place: string;
  rashi: string;
  nakshatra: string;
  lagna: string;
}

const DEFAULT_SAVED_KUNDLIS: SavedKundliItem[] = [
  {
    id: 'k_1',
    name: 'Aarav Sharma',
    dob: '14 Oct 1995',
    time: '06:42 AM',
    place: 'New Delhi, IN',
    rashi: 'Tula (Libra)',
    nakshatra: 'Swati',
    lagna: 'Kanya',
  },
  {
    id: 'k_2',
    name: 'Priya Sharma',
    dob: '22 Mar 1998',
    time: '08:15 PM',
    place: 'Jaipur, RJ',
    rashi: 'Makar (Capricorn)',
    nakshatra: 'Shravana',
    lagna: 'Tula',
  },
];

interface SavedKundlisScreenProps {
  onBackPress: () => void;
  onCreateNew: () => void;
  currentLanguage?: string;
}

export default function SavedKundlisScreen({
  onBackPress,
  onCreateNew,
  currentLanguage = 'English',
}: SavedKundlisScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const [kundlis] = useState<SavedKundliItem[]>(DEFAULT_SAVED_KUNDLIS);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          { paddingHorizontal: horizontalPadding, height: scaleHeight(54) },
        ]}
      >
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          {strings.savedKundlis || 'Saved Kundlis'}
        </Text>
        <TouchableOpacity
          onPress={onCreateNew}
          style={[styles.addBtn, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(8) }]}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={scaleFont(16)} color="#FFFFFF" />
          <Text style={[styles.addBtnText, { fontSize: scaleFont(12), marginLeft: scaleWidth(2) }]}>
            New
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(14),
          paddingBottom: Math.max(insets.bottom, scaleHeight(24)),
        }}
        showsVerticalScrollIndicator={false}
      >
        {kundlis.map((item) => (
          <View
            key={item.id}
            style={[
              styles.card,
              {
                padding: scaleWidth(16),
                borderRadius: scaleWidth(16),
                marginBottom: scaleHeight(14),
              },
            ]}
          >
            <View style={styles.cardTop}>
              <View style={[styles.avatar, { width: scaleWidth(42), height: scaleWidth(42), borderRadius: scaleWidth(12) }]}>
                <Ionicons name="sparkles" size={scaleFont(20)} color="#800000" />
              </View>
              <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
                <Text style={[styles.nameText, { fontSize: scaleFont(16) }]}>{item.name}</Text>
                <Text style={[styles.metaText, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                  {item.dob} • {item.time}
                </Text>
                <Text style={[styles.placeText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                  {item.place}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { marginVertical: scaleHeight(12) }]} />

            <View style={styles.detailsRow}>
              <View style={styles.detailPill}>
                <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>Rashi</Text>
                <Text style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.rashi}</Text>
              </View>
              <View style={styles.detailPill}>
                <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>Nakshatra</Text>
                <Text style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.nakshatra}</Text>
              </View>
              <View style={styles.detailPill}>
                <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>Lagna</Text>
                <Text style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.lagna}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE4',
  },
  backBtn: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  addBtn: {
    backgroundColor: '#800000',
    flexDirection: 'row',
    alignItems: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#FFF8E7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameText: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1C1917',
  },
  metaText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#57534E',
  },
  placeText: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#78716C',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3EFE9',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailPill: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    borderRadius: 10,
    padding: 8,
  },
  detailLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#A16207',
    textTransform: 'uppercase',
  },
  detailVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 2,
  },
  generateBtn: {
    backgroundColor: '#800000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  generateBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
});

