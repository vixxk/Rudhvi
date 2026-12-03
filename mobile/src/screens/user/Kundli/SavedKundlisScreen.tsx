import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { getAstrologyTranslation } from '../../../i18n/astrologyTranslations';
import { getAiFeatureTranslation } from '../../../i18n/aiFeatureTranslations';
import { useAuth } from '../../../context/AuthContext';
import { fetchUserKundlisApi, deleteKundliApi } from '../../../api/apiClient';
import { KundliResultModal } from './components/KundliResultModal';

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
  const astroStrings = useMemo(() => getAstrologyTranslation(currentLanguage), [currentLanguage]);
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);
  const { user } = useAuth();
  const userId = user?.userId || 'default_user';

  const [kundlis, setKundlis] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChart, setSelectedChart] = useState<any | null>(null);

  const loadKundlis = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetchUserKundlisApi(userId);
      if (Array.isArray(res?.data)) {
        setKundlis(res.data);
      } else {
        setKundlis([]);
      }
    } catch {
      setKundlis([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadKundlis();
  }, [loadKundlis]);

  const handleDelete = async (id: string) => {
    try {
      await deleteKundliApi(id);
      setKundlis((prev) => prev.filter((k) => k._id !== id));
    } catch {}
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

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
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#800000" />
          </View>
        ) : kundlis.length === 0 ? (
          <View style={styles.centerBox}>
            <Ionicons name="planet-outline" size={scaleFont(46)} color="#D4AF37" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(12) }]}>
              {aiStrings.noSavedKundlis}
            </Text>
            <Text style={[styles.emptySub, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              {aiStrings.noSavedKundlisSub}
            </Text>
            <TouchableOpacity
              onPress={onCreateNew}
              style={[styles.generateBtn, { paddingHorizontal: scaleWidth(22), height: scaleHeight(44), borderRadius: scaleWidth(22), marginTop: scaleHeight(16) }]}
            >
              <Text style={[styles.generateBtnText, { fontSize: scaleFont(14) }]}>
                {astroStrings.generateKundliBtn}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          kundlis.map((item) => (
            <TouchableOpacity
              key={item._id}
              activeOpacity={0.85}
              onPress={() => setSelectedChart(item)}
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
                    {item.dateOfBirth} • {item.birthTime} {item.birthPeriod}
                  </Text>
                  <Text style={[styles.placeText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                    {item.birthPlace?.city || 'India'}{item.birthPlace?.state ? `, ${item.birthPlace.state}` : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item._id)} style={{ padding: 6 }}>
                  <Ionicons name="trash-outline" size={scaleFont(18)} color="#B91C1C" />
                </TouchableOpacity>
              </View>

              <View style={[styles.divider, { marginVertical: scaleHeight(12) }]} />

              <View style={styles.detailsRow}>
                <View style={styles.detailPill}>
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>{astroStrings.tagRashi}</Text>
                  <Text numberOfLines={1} style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.rashi}</Text>
                </View>
                <View style={styles.detailPill}>
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>{astroStrings.tagNakshatra}</Text>
                  <Text numberOfLines={1} style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.nakshatra}</Text>
                </View>
                <View style={styles.detailPill}>
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(10) }]}>{astroStrings.tagLagna}</Text>
                  <Text numberOfLines={1} style={[styles.detailVal, { fontSize: scaleFont(12) }]}>{item.lagna}</Text>
                </View>
              </View>

              <View style={styles.viewChartRow}>
                <Text style={[styles.viewChartText, { fontSize: scaleFont(12.5) }]}>
                  {aiStrings.viewFullChart} →
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <KundliResultModal
        visible={Boolean(selectedChart)}
        onClose={() => setSelectedChart(null)}
        chart={selectedChart}
        strings={astroStrings}
        currentLanguage={currentLanguage}
      />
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
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#1C1917',
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#78716C',
    textAlign: 'center',
    paddingHorizontal: 20,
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
  viewChartRow: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  viewChartText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#800000',
    fontWeight: '700',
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
