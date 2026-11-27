import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

export interface Step3FormData {
  selectedSystems: string[];
}

interface Step3Props {
  data: Step3FormData;
  onChange: (data: Partial<Step3FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

interface SystemCategory {
  title: string;
  icon: string;
  col1: string[];
  col2: string[];
}

const CATEGORIES: SystemCategory[] = [
  {
    title: 'Traditional Astrology',
    icon: '☸️',
    col1: ['Vedic', 'Lal Kitab', 'Jaimini', 'Ashtakvarga', 'Kerala'],
    col2: ['KP System', 'Nadi', 'Tajik', 'Ramal', 'Swar Shastra'],
  },
  {
    title: 'Divination & Guidance',
    icon: '🎴',
    col1: ['Tarot Reading', 'Palmistry', 'Western', 'Face Reading', 'Vastu'],
    col2: ['Numerology', 'Marriage Matching', 'Psychic Reading', 'Muhurta', 'Feng Shui'],
  },
  {
    title: 'Spiritual & Holistic',
    icon: '🪷',
    col1: ['Reiki', 'Angel Reading'],
    col2: ['Crystal Healing', 'Pendulum Dowsing'],
  },
];

export const Step3SystemsKnown: React.FC<Step3Props> = ({ data, onChange, strings }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [searchQuery, setSearchQuery] = useState('');

  const selectedCount = data.selectedSystems.length;

  const toggleSystem = (systemName: string) => {
    const exists = data.selectedSystems.includes(systemName);
    const updated = exists
      ? data.selectedSystems.filter((s) => s !== systemName)
      : [...data.selectedSystems, systemName];
    onChange({ selectedSystems: updated });
  };

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return CATEGORIES;
    const q = searchQuery.toLowerCase();

    return CATEGORIES.map((cat) => {
      const col1 = cat.col1.filter((s) => s.toLowerCase().includes(q));
      const col2 = cat.col2.filter((s) => s.toLowerCase().includes(q));
      return {
        ...cat,
        col1,
        col2,
      };
    }).filter((cat) => cat.col1.length > 0 || cat.col2.length > 0);
  }, [searchQuery]);

  return (
    <View style={styles.container}>
      {/* Search Bar + Selected Counter Badge */}
      <View
        style={[
          styles.searchBarContainer,
          {
            height: scaleHeight(46),
            borderRadius: scaleWidth(23),
            paddingHorizontal: scaleWidth(14),
            marginBottom: scaleHeight(8),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), color: '#64748B', marginRight: scaleWidth(8) }}>🔍</Text>
        <TextInput
          style={[styles.searchInput, { fontSize: scaleFont(13.5) }]}
          placeholder={strings.searchSystemsPlaceholder}
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <View style={[styles.counterBadge, { borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(10) }]}>
          <Text style={[styles.counterText, { fontSize: scaleFont(12) }]}>
            {selectedCount} {strings.selectedCount}
          </Text>
        </View>
      </View>

      {/* Helper text */}
      <Text style={[styles.helperText, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(12) }]}>
        {strings.selectAreasOfExpertise}
      </Text>

      {/* Categories */}
      {filteredCategories.map((category) => (
        <View
          key={category.title}
          style={[
            styles.categoryCard,
            {
              padding: scaleWidth(16),
              borderRadius: scaleWidth(12),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          {/* Category Header */}
          <View style={[styles.categoryHeader, { marginBottom: scaleHeight(12) }]}>
            <View style={[styles.categoryIconCircle, { width: scaleWidth(32), height: scaleWidth(32) }]}>
              <Text style={{ fontSize: scaleFont(15) }}>{category.icon}</Text>
            </View>
            <Text style={[styles.categoryTitle, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}>
              {category.title}
            </Text>
          </View>

          {/* 2-column Checkbox Grid */}
          <View style={styles.gridRow}>
            {/* Column 1 */}
            <View style={styles.gridCol}>
              {category.col1.map((item) => {
                const isSelected = data.selectedSystems.includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.checkboxItem, { marginBottom: scaleHeight(10) }]}
                    onPress={() => toggleSystem(item)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkboxBox,
                        isSelected && styles.checkboxBoxActive,
                        { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(4) },
                      ]}
                    >
                      {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                    </View>
                    <Text
                      style={[
                        styles.checkboxLabel,
                        isSelected && styles.checkboxLabelActive,
                        { fontSize: scaleFont(13), marginLeft: scaleWidth(8) },
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Column 2 */}
            <View style={styles.gridCol}>
              {category.col2.map((item) => {
                const isSelected = data.selectedSystems.includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.checkboxItem, { marginBottom: scaleHeight(10) }]}
                    onPress={() => toggleSystem(item)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkboxBox,
                        isSelected && styles.checkboxBoxActive,
                        { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(4) },
                      ]}
                    >
                      {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                    </View>
                    <Text
                      style={[
                        styles.checkboxLabel,
                        isSelected && styles.checkboxLabelActive,
                        { fontSize: scaleFont(13), marginLeft: scaleWidth(8) },
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      ))}

      {/* Info Banner */}
      <View
        style={[
          styles.infoBanner,
          {
            paddingVertical: scaleHeight(10),
            paddingHorizontal: scaleWidth(14),
            borderRadius: scaleWidth(10),
            marginTop: scaleHeight(4),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), marginRight: scaleWidth(8) }}>🛡️</Text>
        <Text style={[styles.infoBannerText, { fontSize: scaleFont(12.5) }]}>
          {strings.primaryExpertiseHint}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  counterBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingVertical: 3,
  },
  counterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#92400E',
  },
  helperText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#475569',
  },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIconCircle: {
    borderRadius: 16,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
    paddingRight: 4,
  },
  checkboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxBox: {
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  checkIcon: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  checkboxLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#334155',
    flex: 1,
  },
  checkboxLabelActive: {
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  infoBannerText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
    flex: 1,
  },
});

export default Step3SystemsKnown;
