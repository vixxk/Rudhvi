import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';

interface AstrologerDobPickerModalProps {
  visible: boolean;
  currentValue?: string; // DD/MM/YYYY
  onConfirm: (formattedDob: string) => void;
  onClose: () => void;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function AstrologerDobPickerModal({
  visible,
  currentValue,
  onConfirm,
  onClose,
}: AstrologerDobPickerModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  // Astrologer should be at least 18 years old
  const maxAllowedYear = currentYear - 18;
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxAllowedYear; y >= 1940; y--) {
      list.push(y);
    }
    return list;
  }, [maxAllowedYear]);

  // Initial parse from currentValue
  const parsed = useMemo(() => {
    if (currentValue && /^\d{2}\/\d{2}\/\d{4}$/.test(currentValue.trim())) {
      const parts = currentValue.trim().split('/');
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const y = parseInt(parts[2], 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1940 && y <= maxAllowedYear) {
        return { day: d, month: m, year: y };
      }
    }
    return { day: 15, month: 8, year: 1995 };
  }, [currentValue, maxAllowedYear]);

  const [selectedDay, setSelectedDay] = useState<number>(parsed.day);
  const [selectedMonth, setSelectedMonth] = useState<number>(parsed.month);
  const [selectedYear, setSelectedYear] = useState<number>(parsed.year);

  // Sync when modal opens
  useEffect(() => {
    if (visible) {
      setSelectedDay(parsed.day);
      setSelectedMonth(parsed.month);
      setSelectedYear(parsed.year);
    }
  }, [visible, parsed]);

  // Days in selected month & year (handles leap year)
  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth, 0).getDate();
  }, [selectedYear, selectedMonth]);

  // Adjust selected day if month changes to a month with fewer days
  useEffect(() => {
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth);
    }
  }, [daysInMonth, selectedDay]);

  const dayList = useMemo(() => {
    const list: number[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(d);
    }
    return list;
  }, [daysInMonth]);

  const handleConfirm = () => {
    const dd = String(selectedDay).padStart(2, '0');
    const mm = String(selectedMonth).padStart(2, '0');
    const yyyy = String(selectedYear);
    onConfirm(`${dd}/${mm}/${yyyy}`);
    onClose();
  };

  const previewFormatted = `${String(selectedDay).padStart(2, '0')} ${
    FULL_MONTH_NAMES[selectedMonth - 1]
  } ${selectedYear}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.dialogCard, { maxWidth: Math.min(width - scaleWidth(32), 390) }]}>
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={styles.titleWrap}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        width: scaleWidth(32),
                        height: scaleWidth(32),
                        borderRadius: scaleWidth(16),
                        marginRight: scaleWidth(8),
                      },
                    ]}
                  >
                    <Ionicons name="calendar" size={scaleFont(16)} color="#800000" />
                  </View>
                  <Text style={[styles.dialogTitle, { fontSize: scaleFont(16.5) }]}>
                    Select Date of Birth
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Selected Date Preview Strip */}
              <View
                style={[
                  styles.previewStrip,
                  {
                    marginVertical: scaleHeight(12),
                    paddingVertical: scaleHeight(10),
                    paddingHorizontal: scaleWidth(14),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Text style={[styles.previewLabel, { fontSize: scaleFont(11) }]}>
                  Selected Date:
                </Text>
                <Text style={[styles.previewValue, { fontSize: scaleFont(15) }]}>
                  {previewFormatted}
                </Text>
              </View>

              {/* 3 Columns: Day | Month | Year */}
              <View style={[styles.pickerColumnsRow, { height: scaleHeight(210) }]}>
                {/* Column 1: Day */}
                <View style={styles.columnContainer}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(12) }]}>Day</Text>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.columnScroll}
                  >
                    {dayList.map((d) => {
                      const isSelected = d === selectedDay;
                      return (
                        <TouchableOpacity
                          key={`day_${d}`}
                          activeOpacity={0.7}
                          onPress={() => setSelectedDay(d)}
                          style={[
                            styles.itemPill,
                            isSelected && styles.itemPillSelected,
                            {
                              paddingVertical: scaleHeight(8),
                              borderRadius: scaleWidth(8),
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.itemText,
                              isSelected && styles.itemTextSelected,
                              { fontSize: scaleFont(14) },
                            ]}
                          >
                            {String(d).padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Column 2: Month */}
                <View style={styles.columnContainer}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(12) }]}>Month</Text>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.columnScroll}
                  >
                    {MONTH_NAMES.map((name, idx) => {
                      const m = idx + 1;
                      const isSelected = m === selectedMonth;
                      return (
                        <TouchableOpacity
                          key={`month_${m}`}
                          activeOpacity={0.7}
                          onPress={() => setSelectedMonth(m)}
                          style={[
                            styles.itemPill,
                            isSelected && styles.itemPillSelected,
                            {
                              paddingVertical: scaleHeight(8),
                              borderRadius: scaleWidth(8),
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.itemText,
                              isSelected && styles.itemTextSelected,
                              { fontSize: scaleFont(13.5) },
                            ]}
                          >
                            {name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Column 3: Year */}
                <View style={styles.columnContainer}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(12) }]}>Year</Text>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.columnScroll}
                  >
                    {years.map((y) => {
                      const isSelected = y === selectedYear;
                      return (
                        <TouchableOpacity
                          key={`year_${y}`}
                          activeOpacity={0.7}
                          onPress={() => setSelectedYear(y)}
                          style={[
                            styles.itemPill,
                            isSelected && styles.itemPillSelected,
                            {
                              paddingVertical: scaleHeight(8),
                              borderRadius: scaleWidth(8),
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.itemText,
                              isSelected && styles.itemTextSelected,
                              { fontSize: scaleFont(14) },
                            ]}
                          >
                            {y}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              {/* Actions: Cancel & Confirm */}
              <View style={[styles.actionsRow, { marginTop: scaleHeight(16) }]}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={onClose}
                  style={[
                    styles.cancelBtn,
                    {
                      paddingVertical: scaleHeight(11),
                      paddingHorizontal: scaleWidth(16),
                      borderRadius: scaleWidth(10),
                      marginRight: scaleWidth(8),
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13.5) }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleConfirm}
                  style={[
                    styles.confirmBtn,
                    {
                      paddingVertical: scaleHeight(11),
                      paddingHorizontal: scaleWidth(20),
                      borderRadius: scaleWidth(10),
                    },
                  ]}
                >
                  <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13.5) }]}>
                    Confirm Date
                  </Text>
                </TouchableOpacity>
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
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    backgroundColor: '#FDF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  previewStrip: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
  },
  previewValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    color: '#800000',
  },
  pickerColumnsRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    paddingVertical: 6,
  },
  columnContainer: {
    flex: 1,
    alignItems: 'center',
  },
  columnLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
    marginTop: 2,
  },
  columnScroll: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  itemPill: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    paddingHorizontal: 8,
  },
  itemPillSelected: {
    backgroundColor: '#800000',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  itemText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#334155',
  },
  itemTextSelected: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#FFFFFF',
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#475569',
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

