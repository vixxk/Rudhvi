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

export interface Step4FormData {
  selectedLanguages: string[];
}

interface Step4Props {
  data: Step4FormData;
  onChange: (data: Partial<Step4FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

interface LanguageCategory {
  title: string;
  icon: string;
  col1: string[];
  col2: string[];
}

const LANGUAGE_CATEGORIES: LanguageCategory[] = [
  {
    title: 'Popular Languages',
    icon: '👥',
    col1: ['Hindi', 'English', 'Bengali', 'Marathi', 'Telugu', 'Tamil', 'Gujarati', 'Kannada'],
    col2: ['Malayalam', 'Assamese', 'Odia', 'Punjabi', 'Urdu', 'Bhojpuri', 'Nepali'],
  },
  {
    title: 'Other Indian Languages',
    icon: '🏛️',
    col1: ['Maithili', 'Dogri', 'Kashmiri', 'Konkani', 'Sindhi', 'Haryanvi', 'Rajasthani'],
    col2: ['Manipuri', 'Sanskrit', 'Kumaoni', 'Tulu', 'Santali', 'Marwari'],
  },
  {
    title: 'International Languages',
    icon: '🌐',
    col1: ['Spanish', 'French', 'Arabic', 'Chinese'],
    col2: ['Russian', 'Portuguese', 'Indonesian', 'Japanese'],
  },
];

export const Step4LanguagesSpoken: React.FC<Step4Props> = ({ data, onChange }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [searchQuery, setSearchQuery] = useState('');

  const selectedCount = data.selectedLanguages.length;

  const toggleLanguage = (lang: string) => {
    const exists = data.selectedLanguages.includes(lang);
    const updated = exists
      ? data.selectedLanguages.filter((l) => l !== lang)
      : [...data.selectedLanguages, lang];
    onChange({ selectedLanguages: updated });
  };

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return LANGUAGE_CATEGORIES;
    const q = searchQuery.toLowerCase();

    return LANGUAGE_CATEGORIES.map((cat) => {
      const col1 = cat.col1.filter((l) => l.toLowerCase().includes(q));
      const col2 = cat.col2.filter((l) => l.toLowerCase().includes(q));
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
          placeholder="Search languages"
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <View style={[styles.counterBadge, { borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(10) }]}>
          <Text style={[styles.counterText, { fontSize: scaleFont(12) }]}>
            {selectedCount} Selected
          </Text>
        </View>
      </View>

      {/* Helper text */}
      <Text style={[styles.helperText, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(12) }]}>
        Select all languages you speak fluently.
      </Text>

      {/* Categories */}
      {filteredCategories.map((cat) => (
        <View
          key={cat.title}
          style={[
            styles.categoryCard,
            {
              padding: scaleWidth(16),
              borderRadius: scaleWidth(12),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.categoryHeader, { marginBottom: scaleHeight(12) }]}>
            <View style={[styles.iconCircle, { width: scaleWidth(28), height: scaleWidth(28) }]}>
              <Text style={{ fontSize: scaleFont(14) }}>{cat.icon}</Text>
            </View>
            <Text style={[styles.categoryTitle, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
              {cat.title}
            </Text>
          </View>

          {/* 2-column Checkbox Grid */}
          <View style={styles.gridRow}>
            {/* Column 1 */}
            <View style={styles.gridCol}>
              {cat.col1.map((item) => {
                const isSelected = data.selectedLanguages.includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.checkboxItem, { marginBottom: scaleHeight(10) }]}
                    onPress={() => toggleLanguage(item)}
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
              {cat.col2.map((item) => {
                const isSelected = data.selectedLanguages.includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.checkboxItem, { marginBottom: scaleHeight(10) }]}
                    onPress={() => toggleLanguage(item)}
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
          Choose your primary language after selecting.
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
  iconCircle: {
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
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

export default Step4LanguagesSpoken;
