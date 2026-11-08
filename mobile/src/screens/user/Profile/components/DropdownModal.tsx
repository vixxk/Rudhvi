import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

export interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownModalProps {
  visible: boolean;
  title?: string;
  options: (string | DropdownOption)[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export default function DropdownModal({
  visible,
  title = 'Select Option',
  options = [],
  selectedValue,
  onSelect,
  onClose,
}: DropdownModalProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { fontSize: scaleFont(16) }]}>
                  {title}
                </Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={scaleFont(22)} color="#666666" />
                </TouchableOpacity>
              </View>

              <FlatList
                data={options}
                keyExtractor={(item, index) =>
                  `${typeof item === 'object' ? item.value : item}-${index}`
                }
                renderItem={({ item }) => {
                  const val = typeof item === 'object' ? item.value : item;
                  const label = typeof item === 'object' ? item.label : item;
                  const isSelected = selectedValue === val;

                  return (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => {
                        onSelect(val);
                        onClose();
                      }}
                      style={[
                        styles.optionRow,
                        isSelected && styles.selectedOptionRow,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionLabel,
                          {
                            fontSize: scaleFont(14),
                            color: isSelected ? colors.primary : colors.textDark,
                            fontFamily: isSelected
                              ? typography.sansBold
                              : typography.sansRegular,
                          },
                        ]}
                      >
                        {label}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={scaleFont(18)}
                          color={colors.primary}
                        />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EFEA',
  },
  sheetTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  closeBtn: {
    padding: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F6F3',
  },
  selectedOptionRow: {
    backgroundColor: '#FFF7F7',
  },
  optionLabel: {
    fontFamily: typography.sansMedium,
  },
});
