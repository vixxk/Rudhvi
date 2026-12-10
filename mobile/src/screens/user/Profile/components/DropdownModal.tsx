import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import KeyboardAwareModal from '../../common/KeyboardAwareModalContainer';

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
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const [searchQuery, setSearchQuery] = useState('');

  // Reset search when modal opens
  useEffect(() => {
    if (visible) {
      setSearchQuery('');
    }
  }, [visible]);

  // Filter options by search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase().trim();
    return options.filter((item) => {
      const label = typeof item === 'object' ? item.label : item;
      return label.toLowerCase().includes(query);
    });
  }, [options, searchQuery]);

  return (
    <KeyboardAwareModal
      visible={visible}
      variant="sheet"
      animationType="slide"
      backdropColor="rgba(15, 23, 42, 0.55)"
      onRequestClose={onClose}
    >
      {({ isKeyboardVisible, maxCardHeight }) => (
        <View
          style={[
            styles.sheetContainer,
            {
              height: isKeyboardVisible ? maxCardHeight : Math.min(height * 0.72, maxCardHeight),
              maxHeight: maxCardHeight,
              borderTopLeftRadius: scaleWidth(22),
              borderTopRightRadius: scaleWidth(22),
              paddingBottom: isKeyboardVisible ? scaleHeight(8) : Math.max(insets.bottom, scaleHeight(12)),
            },
          ]}
        >
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.titleColumn}>
              <Text style={[styles.sheetTitle, { fontSize: scaleFont(17) }]}>
                {title}
              </Text>
              <Text style={[styles.countSubtitle, { fontSize: scaleFont(11.5) }]}>
                {filteredOptions.length} available
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={scaleFont(20)} color="#666666" />
            </TouchableOpacity>
          </View>

          {/* Search Bar (shown for lists with > 5 items like Indian States, Languages, Countries) */}
          {options.length > 5 && (
            <View style={[styles.searchBox, { marginHorizontal: scaleWidth(16), marginVertical: scaleHeight(8) }]}>
              <Ionicons name="search" size={scaleFont(16)} color="#9CA3AF" style={{ marginRight: 8 }} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={`Search ${title.replace('Select ', '').toLowerCase()}...`}
                placeholderTextColor="#9CA3AF"
                style={[styles.searchInput, { fontSize: scaleFont(13) }]}
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                  <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Scrollable List */}
          <FlatList
            data={filteredOptions}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
            keyExtractor={(item, index) =>
              `${typeof item === 'object' ? item.value : item}-${index}`
            }
            contentContainerStyle={{ paddingBottom: scaleHeight(32) }}
            ListEmptyComponent={
              <View style={[styles.emptyContainer, { paddingVertical: scaleHeight(30) }]}>
                <Ionicons name="alert-circle-outline" size={scaleFont(28)} color="#9CA3AF" />
                <Text style={[styles.emptyText, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
                  No matching options found
                </Text>
              </View>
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
                    { paddingVertical: scaleHeight(13), paddingHorizontal: scaleWidth(18) },
                  ]}
                >
                  <View style={styles.optionLeftGroup}>
                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleActive,
                        { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(9), marginRight: scaleWidth(12) },
                      ]}
                    >
                      {isSelected && (
                        <View
                          style={[
                            styles.radioDot,
                            { width: scaleWidth(8), height: scaleWidth(8), borderRadius: scaleWidth(4) },
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.optionLabel,
                        {
                          fontSize: scaleFont(14),
                          color: isSelected ? colors.primary : '#1E293B',
                          fontFamily: isSelected
                            ? typography.sansBold
                            : typography.sansRegular,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </View>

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
      )}
    </KeyboardAwareModal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1EFEA',
    backgroundColor: '#FAF8F4',
  },
  titleColumn: {
    flex: 1,
  },
  sheetTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  countSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    marginTop: 1,
  },
  closeBtn: {
    backgroundColor: '#EDE8DF',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F6F1',
    borderWidth: 1,
    borderColor: '#E7E2D6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: '#1E293B',
    padding: 0,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectedOptionRow: {
    backgroundColor: '#FFF6F6',
  },
  optionLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  radioCircle: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.primary,
  },
  radioDot: {
    backgroundColor: colors.primary,
  },
  optionLabel: {
    letterSpacing: 0.1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: typography.sansMedium,
    color: '#9CA3AF',
  },
});
