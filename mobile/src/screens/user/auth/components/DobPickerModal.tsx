import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { UserAuthTranslation } from '../../../../i18n/userAuthTranslations';

interface DobPickerModalProps {
  visible: boolean;
  currentValue?: string; // DD/MM/YYYY
  onConfirm: (formattedDob: string) => void;
  onClose: () => void;
  strings?: Partial<UserAuthTranslation>;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function DobPickerModal({
  visible,
  currentValue,
  onConfirm,
  onClose,
  strings,
}: DobPickerModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= 1920; y--) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  // Initial parse from currentValue
  const parsed = useMemo(() => {
    if (currentValue && /^\d{2}\/\d{2}\/\d{4}$/.test(currentValue.trim())) {
      const parts = currentValue.trim().split('/');
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const y = parseInt(parts[2], 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1920 && y <= currentYear) {
        return { day: d, month: m, year: y };
      }
    }
    return { day: 15, month: 8, year: 2000 };
  }, [currentValue, currentYear]);

  const [selectedDay, setSelectedDay] = useState<number>(parsed.day);
  const [selectedMonth, setSelectedMonth] = useState<number>(parsed.month);
  const [selectedYear, setSelectedYear] = useState<number>(parsed.year);

  // Sync when opened
  useEffect(() => {
    if (visible) {
      setSelectedDay(parsed.day);
      setSelectedMonth(parsed.month);
      setSelectedYear(parsed.year);
    }
  }, [visible, parsed]);

  // Max days in the selected month & year (handles leap year)
  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth, 0).getDate();
  }, [selectedYear, selectedMonth]);

  // Adjust day if selected day exceeds days in month
  useEffect(() => {
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth);
    }
  }, [daysInMonth, selectedDay]);

  const daysList = useMemo(() => {
    const list: number[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(d);
    }
    return list;
  }, [daysInMonth]);

  // Estimated age
  const estimatedAge = useMemo(() => {
    const today = new Date();
    let age = today.getFullYear() - selectedYear;
    const m = today.getMonth() + 1 - selectedMonth;
    if (m < 0 || (m === 0 && today.getDate() < selectedDay)) {
      age--;
    }
    return Math.max(0, age);
  }, [selectedYear, selectedMonth, selectedDay]);

  const handleConfirm = () => {
    const dd = String(selectedDay).padStart(2, '0');
    const mm = String(selectedMonth).padStart(2, '0');
    const yyyy = String(selectedYear);
    onConfirm(`${dd}/${mm}/${yyyy}`);
    onClose();
  };

  const dayScrollRef = useRef<any>(null);
  const monthScrollRef = useRef<any>(null);
  const yearScrollRef = useRef<any>(null);

  // Auto scroll to current selections on open
  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        // approximate item height scaleHeight(36)
        const itemH = scaleHeight(36);
        dayScrollRef.current?.scrollTo({ y: Math.max(0, (selectedDay - 2) * itemH), animated: false });
        monthScrollRef.current?.scrollTo({ y: Math.max(0, (selectedMonth - 2) * itemH), animated: false });
        const yearIndex = years.indexOf(selectedYear);
        if (yearIndex > -1) {
          yearScrollRef.current?.scrollTo({ y: Math.max(0, (yearIndex - 2) * itemH), animated: false });
        }
      }, 100);
    }
  }, [visible]);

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
            <View
              style={[
                styles.dialogCard,
                {
                  width: Math.min(width - scaleWidth(32), 400),
                  borderRadius: scaleWidth(20),
                  paddingHorizontal: scaleWidth(18),
                  paddingTop: scaleHeight(20),
                  paddingBottom: scaleHeight(18),
                },
              ]}
            >
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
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
                    <Ionicons name="calendar" size={scaleFont(16)} color={colors.primary} />
                  </View>
                  <Text style={[styles.dialogTitle, { fontSize: scaleFont(16.5) }]}>
                    {strings.selectDobTitle || 'Select Date of Birth'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={scaleFont(20)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Selected Preview Banner */}
              <View
                style={[
                  styles.previewBanner,
                  {
                    marginTop: scaleHeight(12),
                    marginBottom: scaleHeight(14),
                    paddingVertical: scaleHeight(8),
                    paddingHorizontal: scaleWidth(12),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Ionicons name="sparkles" size={scaleFont(14)} color="#B45309" style={{ marginRight: 6 }} />
                <Text style={[styles.previewDateText, { fontSize: scaleFont(14) }]}>
                  {selectedDay} {FULL_MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                </Text>
                <View style={styles.ageBadge}>
                  <Text style={[styles.ageBadgeText, { fontSize: scaleFont(11) }]}>
                    {estimatedAge} yrs
                  </Text>
                </View>
              </View>

              {/* Column Selectors */}
              <View style={styles.columnsContainer}>
                {/* Column 1: Day */}
                <View style={styles.columnBox}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(11.5) }]}>
                    {strings.dayLabel || 'Day'}
                  </Text>
                  <ScrollView
                    ref={dayScrollRef}
                    style={[styles.scrollColumn, { height: scaleHeight(170) }]}
                    showsVerticalScrollIndicator={false}
                  >
                    {daysList.map((d) => {
                      const isSelected = d === selectedDay;
                      return (
                        <TouchableOpacity
                          key={`day_${d}`}
                          activeOpacity={0.7}
                          onPress={() => setSelectedDay(d)}
                          style={[
                            styles.pickerItem,
                            { height: scaleHeight(34), borderRadius: scaleWidth(8) },
                            isSelected && styles.pickerItemActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.pickerItemText,
                              { fontSize: scaleFont(13.5) },
                              isSelected && styles.pickerItemTextActive,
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
                <View style={styles.columnBox}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(11.5) }]}>
                    {strings.monthLabel || 'Month'}
                  </Text>
                  <ScrollView
                    ref={monthScrollRef}
                    style={[styles.scrollColumn, { height: scaleHeight(170) }]}
                    showsVerticalScrollIndicator={false}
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
                            styles.pickerItem,
                            { height: scaleHeight(34), borderRadius: scaleWidth(8) },
                            isSelected && styles.pickerItemActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.pickerItemText,
                              { fontSize: scaleFont(13) },
                              isSelected && styles.pickerItemTextActive,
                            ]}
                          >
                            {name} ({String(m).padStart(2, '0')})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Column 3: Year */}
                <View style={styles.columnBox}>
                  <Text style={[styles.columnLabel, { fontSize: scaleFont(11.5) }]}>
                    {strings.yearLabel || 'Year'}
                  </Text>
                  <ScrollView
                    ref={yearScrollRef}
                    style={[styles.scrollColumn, { height: scaleHeight(170) }]}
                    showsVerticalScrollIndicator={false}
                  >
                    {years.map((y) => {
                      const isSelected = y === selectedYear;
                      return (
                        <TouchableOpacity
                          key={`year_${y}`}
                          activeOpacity={0.7}
                          onPress={() => setSelectedYear(y)}
                          style={[
                            styles.pickerItem,
                            { height: scaleHeight(34), borderRadius: scaleWidth(8) },
                            isSelected && styles.pickerItemActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.pickerItemText,
                              { fontSize: scaleFont(13.5) },
                              isSelected && styles.pickerItemTextActive,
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

              {/* Action Buttons */}
              <View style={[styles.actionsRow, { marginTop: scaleHeight(16) }]}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={onClose}
                  style={[
                    styles.cancelBtn,
                    { height: scaleHeight(42), borderRadius: scaleWidth(10), marginRight: scaleWidth(10) },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13) }]}>
                    {strings.cancelBtn || 'Cancel'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleConfirm}
                  style={[
                    styles.confirmBtn,
                    { height: scaleHeight(42), borderRadius: scaleWidth(10) },
                  ]}
                >
                  <Ionicons name="checkmark" size={scaleFont(16)} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13.5) }]}>
                    {strings.confirmDateBtn || 'Confirm Date'}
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
    backgroundColor: 'rgba(15, 10, 8, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F3E8D6',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogTitle: {
    fontFamily: typography.serifBold,
    color: '#1E293B',
    fontWeight: '700',
  },
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBF2',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  previewDateText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
    flex: 1,
  },
  ageBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  ageBadgeText: {
    fontFamily: typography.sansBold,
    color: '#B45309',
    fontWeight: '700',
  },
  columnsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  columnBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  columnLabel: {
    fontFamily: typography.sansBold,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scrollColumn: {},
  pickerItem: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    marginHorizontal: 2,
  },
  pickerItemActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  pickerItemText: {
    fontFamily: typography.sansMedium,
    color: '#334155',
    textAlign: 'center',
  },
  pickerItemTextActive: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1.4,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
