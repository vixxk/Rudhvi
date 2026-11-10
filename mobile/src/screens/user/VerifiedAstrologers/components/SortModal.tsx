import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface SortOption {
  id: string;
  labelKey: keyof TranslationDictionary;
}

const SORT_OPTIONS: SortOption[] = [
  { id: 'rating', labelKey: 'sortHighRating' },
  { id: 'price_asc', labelKey: 'sortPriceLow' },
  { id: 'price_desc', labelKey: 'sortPriceHigh' },
  { id: 'experience', labelKey: 'sortExp' },
];

interface SortModalProps {
  visible: boolean;
  selectedSort: string;
  onSelectSort: (sortId: string) => void;
  onClose: () => void;
  strings: TranslationDictionary;
}

export default function SortModal({
  visible,
  selectedSort,
  onSelectSort,
  onClose,
  strings,
}: SortModalProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={[styles.title, { fontSize: scaleFont(16) }]}>
                  {strings.sort}
                </Text>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close" size={scaleFont(20)} color="#555555" />
                </TouchableOpacity>
              </View>

              <View style={styles.optionsList}>
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = selectedSort === opt.id;

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      onPress={() => {
                        onSelectSort(opt.id);
                        onClose();
                      }}
                      style={styles.optionRow}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          {
                            fontSize: scaleFont(14),
                            color: isSelected ? colors.primary : '#1C1C1E',
                            fontFamily: isSelected ? typography.sansBold : typography.sansRegular,
                            fontWeight: isSelected ? '700' : '400',
                          },
                        ]}
                      >
                        {strings[opt.labelKey] as string}
                      </Text>

                      <View
                        style={[
                          styles.radioCircle,
                          { borderColor: isSelected ? colors.primary : '#C7C7CC' },
                        ]}
                      >
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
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
  },
  optionsList: {
    marginTop: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F6F2',
  },
  optionText: {
    letterSpacing: 0.1,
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
