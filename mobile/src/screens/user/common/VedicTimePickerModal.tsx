import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';

export interface VedicTimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (time: string, period: 'AM' | 'PM') => void;
  initialTime?: string;
  initialPeriod?: 'AM' | 'PM';
  title?: string;
}

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

const PRESETS = [
  { label: '🌅 Early Morning', time: '06:00', period: 'AM' as const },
  { label: '☀️ Morning', time: '09:30', period: 'AM' as const },
  { label: '🕛 Noon', time: '12:00', period: 'PM' as const },
  { label: '🌇 Evening', time: '06:30', period: 'PM' as const },
  { label: '🌙 Night', time: '10:00', period: 'PM' as const },
  { label: '❓ Unknown Time', time: '12:00', period: 'PM' as const },
];

export default function VedicTimePickerModal({
  visible,
  onClose,
  onConfirm,
  initialTime = '10:30',
  initialPeriod = 'AM',
  title = 'Select Birth Time',
}: VedicTimePickerModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();

  const [selectedHour, setSelectedHour] = useState('10');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('AM');
  const [activeTab, setActiveTab] = useState<'hour' | 'minute'>('hour');

  useEffect(() => {
    if (visible) {
      if (initialTime && initialTime.includes(':')) {
        const parts = initialTime.split(':');
        const h = parts[0]?.trim().padStart(2, '0') || '10';
        const m = parts[1]?.trim().padStart(2, '0') || '30';
        setSelectedHour(h);
        setSelectedMinute(m);
      }
      setSelectedPeriod(initialPeriod || 'AM');
      setActiveTab('hour');
    }
  }, [visible, initialTime, initialPeriod]);

  const handleApplyPreset = (preset: typeof PRESETS[0]) => {
    const parts = preset.time.split(':');
    setSelectedHour(parts[0]);
    setSelectedMinute(parts[1]);
    setSelectedPeriod(preset.period);
  };

  const handleStepMinute = (delta: number) => {
    let curr = parseInt(selectedMinute, 10) || 0;
    curr = (curr + delta + 60) % 60;
    setSelectedMinute(curr < 10 ? `0${curr}` : `${curr}`);
  };

  const handleConfirm = () => {
    const formatted = `${selectedHour}:${selectedMinute}`;
    onConfirm(formatted, selectedPeriod);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            {
              width: Math.min(width - 32, 380),
              padding: scaleWidth(20),
              borderRadius: scaleWidth(20),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleGroup}>
              <Text style={[styles.kickerText, { fontSize: scaleFont(10.5) }]}>
                ASTROLOGICAL TIMING
              </Text>
              <Text style={[styles.titleText, { fontSize: scaleFont(19) }]}>
                {title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
              activeOpacity={0.7}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={scaleFont(18)} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Digital Time Big Display */}
          <View style={[styles.digitalClockContainer, { marginVertical: scaleHeight(12) }]}>
            <View style={styles.timeValueRow}>
              {/* Hour Badge */}
              <TouchableOpacity
                onPress={() => setActiveTab('hour')}
                activeOpacity={0.8}
                style={[
                  styles.timeBadge,
                  activeTab === 'hour' && styles.timeBadgeActive,
                  { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(8) },
                ]}
              >
                <Text
                  style={[
                    styles.timeDigitText,
                    activeTab === 'hour' && styles.timeDigitTextActive,
                    { fontSize: scaleFont(32) },
                  ]}
                >
                  {selectedHour}
                </Text>
                <Text style={[styles.badgeSubLabel, { fontSize: scaleFont(10) }]}>HOUR</Text>
              </TouchableOpacity>

              <Text style={[styles.colonText, { fontSize: scaleFont(30) }]}>:</Text>

              {/* Minute Badge */}
              <TouchableOpacity
                onPress={() => setActiveTab('minute')}
                activeOpacity={0.8}
                style={[
                  styles.timeBadge,
                  activeTab === 'minute' && styles.timeBadgeActive,
                  { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(8) },
                ]}
              >
                <Text
                  style={[
                    styles.timeDigitText,
                    activeTab === 'minute' && styles.timeDigitTextActive,
                    { fontSize: scaleFont(32) },
                  ]}
                >
                  {selectedMinute}
                </Text>
                <Text style={[styles.badgeSubLabel, { fontSize: scaleFont(10) }]}>MIN</Text>
              </TouchableOpacity>

              {/* AM / PM Segment */}
              <View style={[styles.periodSegment, { marginLeft: scaleWidth(12) }]}>
                <TouchableOpacity
                  onPress={() => setSelectedPeriod('AM')}
                  style={[
                    styles.periodBtn,
                    selectedPeriod === 'AM' && styles.periodBtnActive,
                    { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(7) },
                  ]}
                >
                  <Text
                    style={[
                      styles.periodBtnText,
                      selectedPeriod === 'AM' && styles.periodBtnTextActive,
                      { fontSize: scaleFont(12) },
                    ]}
                  >
                    AM
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setSelectedPeriod('PM')}
                  style={[
                    styles.periodBtn,
                    selectedPeriod === 'PM' && styles.periodBtnActive,
                    { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(7) },
                  ]}
                >
                  <Text
                    style={[
                      styles.periodBtnText,
                      selectedPeriod === 'PM' && styles.periodBtnTextActive,
                      { fontSize: scaleFont(12) },
                    ]}
                  >
                    PM
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Stepper Fine-tuning for Minutes */}
            {activeTab === 'minute' && (
              <View style={styles.fineTuneRow}>
                <TouchableOpacity
                  onPress={() => handleStepMinute(-1)}
                  style={styles.stepBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={scaleFont(16)} color="#800000" />
                  <Text style={[styles.stepBtnText, { fontSize: scaleFont(11) }]}>-1 min</Text>
                </TouchableOpacity>
                <Text style={[styles.fineTuneHint, { fontSize: scaleFont(11) }]}>
                  Fine-tune minute
                </Text>
                <TouchableOpacity
                  onPress={() => handleStepMinute(1)}
                  style={styles.stepBtn}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.stepBtnText, { fontSize: scaleFont(11) }]}>+1 min</Text>
                  <Ionicons name="add" size={scaleFont(16)} color="#800000" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Quick Selection Selector Pills */}
          <Text style={[styles.selectorLabel, { fontSize: scaleFont(12) }]}>
            {activeTab === 'hour' ? 'Select Hour (01 - 12):' : 'Select Minute (00 - 55):'}
          </Text>

          <View style={styles.chipsGrid}>
            {(activeTab === 'hour' ? HOURS : MINUTES).map((val) => {
              const isSelected = activeTab === 'hour' ? selectedHour === val : selectedMinute === val;
              return (
                <TouchableOpacity
                  key={val}
                  activeOpacity={0.8}
                  onPress={() => {
                    if (activeTab === 'hour') {
                      setSelectedHour(val);
                      setActiveTab('minute'); // smooth flow to minute selection
                    } else {
                      setSelectedMinute(val);
                    }
                  }}
                  style={[
                    styles.chipBtn,
                    isSelected && styles.chipBtnActive,
                    {
                      width: scaleWidth(44),
                      height: scaleWidth(38),
                      borderRadius: scaleWidth(10),
                      margin: scaleWidth(3.5),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                      { fontSize: scaleFont(13) },
                    ]}
                  >
                    {val}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Quick Vedic Presets */}
          <View style={{ marginTop: scaleHeight(10) }}>
            <Text style={[styles.presetsLabel, { fontSize: scaleFont(11) }]}>
              Quick Presets:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 4 }}
            >
              {PRESETS.map((preset, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.75}
                  onPress={() => handleApplyPreset(preset)}
                  style={[styles.presetPill, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) }]}
                >
                  <Text style={[styles.presetPillText, { fontSize: scaleFont(11) }]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Confirm Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleConfirm}
            style={[styles.confirmBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22), marginTop: scaleHeight(14) }]}
          >
            <Text style={[styles.confirmBtnText, { fontSize: scaleFont(14) }]}>
              Set Birth Time ({selectedHour}:{selectedMinute} {selectedPeriod})
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flex: 1,
  },
  kickerText: {
    fontFamily: typography.sansBold,
    color: '#D99426',
    letterSpacing: 0.8,
  },
  titleText: {
    fontFamily: typography.serifBold,
    color: '#800000',
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: '#F5F2EC',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  digitalClockContainer: {
    backgroundColor: '#FFFBF2',
    borderWidth: 1.5,
    borderColor: '#EFE2C6',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  timeValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 64,
  },
  timeBadgeActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFF1F2',
  },
  timeDigitText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#1E293B',
    fontWeight: '800',
  },
  timeDigitTextActive: {
    color: colors.primary,
  },
  badgeSubLabel: {
    fontFamily: typography.sansBold,
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginTop: -2,
  },
  colonText: {
    fontFamily: typography.sansBold,
    color: '#800000',
    marginHorizontal: 6,
    fontWeight: '800',
  },
  periodSegment: {
    backgroundColor: '#EDE8DF',
    borderRadius: 10,
    padding: 3,
  },
  periodBtn: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  periodBtnText: {
    fontFamily: typography.sansBold,
    color: '#64748B',
  },
  periodBtnTextActive: {
    color: '#FFFFFF',
  },
  fineTuneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EFE2C6',
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DFC8',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepBtnText: {
    fontFamily: typography.sansBold,
    color: '#800000',
    marginHorizontal: 2,
  },
  fineTuneHint: {
    fontFamily: typography.sansRegular,
    color: '#78716C',
  },
  selectorLabel: {
    fontFamily: typography.sansBold,
    color: '#334155',
    marginBottom: 6,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  chipBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: typography.sansSemiBold,
    color: '#334155',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  presetsLabel: {
    fontFamily: typography.sansBold,
    color: '#64748B',
    marginBottom: 4,
  },
  presetPill: {
    backgroundColor: '#F8F5EE',
    borderWidth: 1,
    borderColor: '#E8DFC8',
    borderRadius: 14,
    marginRight: 6,
  },
  presetPillText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  confirmBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

