import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

export interface CategoryOption {
  id: string;
  labelKey: keyof TranslationDictionary;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
}

export const ALL_AI_CATEGORIES: CategoryOption[] = [
  { id: 'all', labelKey: 'catAll', iconName: 'apps', iconColor: colors.primary },
  { id: 'love', labelKey: 'catLove', iconName: 'heart', iconColor: '#E53935' },
  { id: 'career', labelKey: 'catCareer', iconName: 'briefcase', iconColor: '#C62828' },
  { id: 'marriage', labelKey: 'catMarriage', iconName: 'people', iconColor: '#E53935' },
  { id: 'finance', labelKey: 'catFinance', iconName: 'wallet', iconColor: '#C62828' },
  { id: 'health', labelKey: 'catHealth', iconName: 'fitness', iconColor: '#2E7D32' },
  { id: 'family', labelKey: 'catFamily', iconName: 'home', iconColor: '#1565C0' },
  { id: 'business', labelKey: 'catBusiness', iconName: 'trending-up', iconColor: '#E65100' },
  { id: 'education', labelKey: 'catEducation', iconName: 'school', iconColor: '#6A1B9A' },
  { id: 'spirituality', labelKey: 'catSpirituality', iconName: 'sunny', iconColor: '#F57F17' },
  { id: 'tarot', labelKey: 'catTarot', iconName: 'sparkles', iconColor: '#AD1457' },
  { id: 'legal', labelKey: 'catLegal', iconName: 'shield-checkmark', iconColor: '#455A64' },
  { id: 'muhurta', labelKey: 'catMuhurta', iconName: 'time', iconColor: '#D84315' },
];

interface AiCategoryModalProps {
  visible: boolean;
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  onClose: () => void;
  strings: TranslationDictionary;
}

export default function AiCategoryModal({
  visible,
  selectedCategory,
  onSelectCategory,
  onClose,
  strings,
}: AiCategoryModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, height } = useResponsive();

  const maxScrollHeight = Math.min(height * 0.62, 480);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.content}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={[styles.title, { fontSize: scaleFont(16.5) }]}>
                  {strings.categoriesPopupTitle || 'All Categories'}
                </Text>
                <TouchableOpacity
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={scaleFont(20)} color="#555555" />
                </TouchableOpacity>
              </View>

              {/* Scrollable Category Options */}
              <ScrollView
                style={{ maxHeight: maxScrollHeight }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollList}
              >
                {ALL_AI_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  const itemColor = isSelected ? colors.primary : '#2C2C2E';
                  const iconColor = isSelected ? colors.primary : (cat.iconColor || colors.primary);

                  return (
                    <TouchableOpacity
                      key={cat.id}
                      activeOpacity={0.7}
                      onPress={() => {
                        onSelectCategory(cat.id);
                        onClose();
                      }}
                      style={[
                        styles.categoryRow,
                        isSelected && styles.selectedCategoryRow,
                      ]}
                    >
                      {/* Left: Icon inside rounded container */}
                      <View
                        style={[
                          styles.iconBadge,
                          {
                            width: scaleWidth(34),
                            height: scaleWidth(34),
                            borderRadius: scaleWidth(17),
                            backgroundColor: isSelected ? '#FCE7E7' : '#F7F4EE',
                          },
                        ]}
                      >
                        <Ionicons
                          name={cat.iconName}
                          size={scaleFont(16)}
                          color={iconColor}
                        />
                      </View>

                      {/* Middle: Category Label */}
                      <Text
                        style={[
                          styles.categoryLabel,
                          {
                            fontSize: scaleFont(14),
                            color: itemColor,
                            fontFamily: isSelected ? typography.sansBold : typography.sansMedium,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {strings[cat.labelKey] as string}
                      </Text>

                      {/* Right: Radio Selection Circle */}
                      <View
                        style={[
                          styles.radioCircle,
                          { borderColor: isSelected ? colors.primary : '#D1CBC3' },
                        ]}
                      >
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE4',
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.2,
  },
  closeBtn: {
    padding: 4,
  },
  scrollList: {
    paddingTop: 4,
    paddingBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F5F0',
  },
  selectedCategoryRow: {
    backgroundColor: '#FFF9F6',
  },
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryLabel: {
    flex: 1,
    letterSpacing: 0.1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
});

