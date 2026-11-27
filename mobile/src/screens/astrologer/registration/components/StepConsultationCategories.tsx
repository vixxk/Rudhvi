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

export interface StepCategoriesFormData {
  selectedCategories: string[];
}

interface StepCategoriesProps {
  data: StepCategoriesFormData;
  onChange: (data: Partial<StepCategoriesFormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

const CATEGORY_ITEMS_COL1 = ['Love', 'Career', 'Marriage', 'Health', 'Pregnancy', 'Finance', 'Business'];
const CATEGORY_ITEMS_COL2 = ['Education', 'Legal', 'Family & Children', 'Property', 'Travel', 'Spirituality', 'Muhurta'];

export const StepConsultationCategories: React.FC<StepCategoriesProps> = ({ data, onChange }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [isAccordionOpen, setIsAccordionOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedCount = data.selectedCategories.length;

  const toggleCategory = (cat: string) => {
    const exists = data.selectedCategories.includes(cat);
    const updated = exists
      ? data.selectedCategories.filter((c) => c !== cat)
      : [...data.selectedCategories, cat];
    onChange({ selectedCategories: updated });
  };

  const removeCategory = (cat: string) => {
    onChange({ selectedCategories: data.selectedCategories.filter((c) => c !== cat) });
  };

  const filteredCol1 = useMemo(() => {
    if (!searchQuery.trim()) return CATEGORY_ITEMS_COL1;
    return CATEGORY_ITEMS_COL1.filter((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery]);

  const filteredCol2 = useMemo(() => {
    if (!searchQuery.trim()) return CATEGORY_ITEMS_COL2;
    return CATEGORY_ITEMS_COL2.filter((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery]);

  return (
    <View style={styles.container}>
      {/* Outer Card */}
      <View style={[styles.mainCard, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        {/* Card Header with count badge */}
        <View style={[styles.cardTopHeader, { marginBottom: scaleHeight(12) }]}>
          <View style={styles.titleWithIcon}>
            <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(6), color: '#800000' }}>▦</Text>
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(15) }]}>Your Specialisations *</Text>
          </View>
          <View style={[styles.countBadge, { borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(10) }]}>
            <Text style={[styles.countBadgeText, { fontSize: scaleFont(11.5) }]}>
              {selectedCount} Selected
            </Text>
          </View>
        </View>

        {/* Categories Collapsible Box */}
        <View style={[styles.accordionBox, { borderRadius: scaleWidth(8) }]}>
          <TouchableOpacity
            style={[styles.accordionHeader, { paddingVertical: scaleHeight(10), paddingHorizontal: scaleWidth(12) }]}
            onPress={() => setIsAccordionOpen(!isAccordionOpen)}
            activeOpacity={0.7}
          >
            <Text style={[styles.accordionTitle, { fontSize: scaleFont(13.5) }]}>Categories</Text>
            <Text style={[styles.chevron, { fontSize: scaleFont(14) }]}>{isAccordionOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isAccordionOpen && (
            <View style={[styles.accordionContent, { padding: scaleWidth(12) }]}>
              {/* Search bar inside box */}
              <View
                style={[
                  styles.innerSearchBox,
                  { height: scaleHeight(40), borderRadius: scaleWidth(6), marginBottom: scaleHeight(14) },
                ]}
              >
                <Text style={{ fontSize: scaleFont(13), color: '#64748B', marginRight: 6 }}>🔍</Text>
                <TextInput
                  style={[styles.innerSearchInput, { fontSize: scaleFont(13) }]}
                  placeholder="Search categories..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              {/* 2-Column Checkbox Grid */}
              <View style={styles.gridRow}>
                {/* Column 1 */}
                <View style={styles.gridCol}>
                  {filteredCol1.map((item) => {
                    const isSelected = data.selectedCategories.includes(item);
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[styles.checkboxRow, { marginBottom: scaleHeight(12) }]}
                        onPress={() => toggleCategory(item)}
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
                  {filteredCol2.map((item) => {
                    const isSelected = data.selectedCategories.includes(item);
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[styles.checkboxRow, { marginBottom: scaleHeight(12) }]}
                        onPress={() => toggleCategory(item)}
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
          )}
        </View>

        {/* Selected chips row */}
        {data.selectedCategories.length > 0 && (
          <View style={[styles.chipsContainer, { marginTop: scaleHeight(12) }]}>
            {data.selectedCategories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.selectedChip,
                  {
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(6),
                    borderRadius: scaleWidth(16),
                    marginRight: scaleWidth(8),
                    marginBottom: scaleHeight(6),
                  },
                ]}
                onPress={() => removeCategory(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, { fontSize: scaleFont(12) }]}>{cat}</Text>
                <Text style={[styles.chipClose, { fontSize: scaleFont(12), marginLeft: scaleWidth(6) }]}>✕</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Advisory Banner */}
      <View
        style={[
          styles.advisoryBanner,
          {
            paddingVertical: scaleHeight(10),
            paddingHorizontal: scaleWidth(14),
            borderRadius: scaleWidth(10),
            marginTop: scaleHeight(14),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), marginRight: scaleWidth(8) }}>🛡️</Text>
        <Text style={[styles.advisoryText, { fontSize: scaleFont(12) }]}>
          For health, pregnancy, finance and legal topics: astrological guidance only. No professional advice.
        </Text>
      </View>

      {/* Note */}
      <Text style={[styles.helperNote, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
        Choose only categories you genuinely specialise in.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  countBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 3,
  },
  countBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#1E40AF',
  },
  accordionBox: {
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF9',
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#FDE68A',
  },
  accordionTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  chevron: {
    color: '#800000',
    fontWeight: '700',
  },
  accordionContent: {
    backgroundColor: '#FFFFFF',
  },
  innerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
  },
  innerSearchInput: {
    flex: 1,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
    paddingRight: 4,
  },
  checkboxRow: {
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
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  chipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#800000',
  },
  chipClose: {
    color: '#800000',
    fontWeight: '700',
  },
  advisoryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  advisoryText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
    flex: 1,
    lineHeight: 17,
  },
  helperNote: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    fontStyle: 'italic',
  },
});

export default StepConsultationCategories;
