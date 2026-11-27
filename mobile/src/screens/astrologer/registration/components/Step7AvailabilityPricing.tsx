import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

export interface Step7FormData {
  chatRate: string;
  audioRate: string;
  videoRate: string;
  selectedSlots: string[];
  maxHoursPerDay: string;
}

interface Step7Props {
  data: Step7FormData;
  onChange: (data: Partial<Step7FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning (06:00 AM - 12:00 PM)' },
  { id: 'afternoon', label: 'Afternoon (12:00 PM - 05:00 PM)' },
  { id: 'evening', label: 'Evening (05:00 PM - 09:00 PM)' },
  { id: 'night', label: 'Night (09:00 PM - 12:00 AM)' },
];

export const Step7AvailabilityPricing: React.FC<Step7Props> = ({ data, onChange }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  const toggleSlot = (slotId: string) => {
    const exists = data.selectedSlots.includes(slotId);
    const updated = exists ? data.selectedSlots.filter((s) => s !== slotId) : [...data.selectedSlots, slotId];
    onChange({ selectedSlots: updated });
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(4) }]}>
        Availability & Pricing
      </Text>
      <Text style={[styles.subHeading, { fontSize: scaleFont(13), marginBottom: scaleHeight(14) }]}>
        Set your consultation rates and preferred hours.
      </Text>

      {/* Card 1: Consultation Rates */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>💰</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>Per-Minute Rates (₹ INR)</Text>
        </View>

        {/* Chat Rate */}
        <View style={[styles.rateRow, { marginBottom: scaleHeight(12) }]}>
          <View style={styles.rateLabelWrapper}>
            <Text style={[styles.modeTitle, { fontSize: scaleFont(13.5) }]}>💬 Chat Consultation</Text>
            <Text style={[styles.modeSub, { fontSize: scaleFont(11.5) }]}>Direct messaging</Text>
          </View>
          <View style={styles.rateInputRow}>
            <Text style={[styles.currencyPrefix, { fontSize: scaleFont(15) }]}>₹</Text>
            <TextInput
              style={[styles.rateInput, { height: scaleHeight(40), fontSize: scaleFont(14), borderRadius: scaleWidth(6) }]}
              value={data.chatRate}
              onChangeText={(chatRate) => onChange({ chatRate })}
              keyboardType="number-pad"
              placeholder="25"
            />
            <Text style={[styles.perMinText, { fontSize: scaleFont(12) }]}>/min</Text>
          </View>
        </View>

        {/* Audio Call Rate */}
        <View style={[styles.rateRow, { marginBottom: scaleHeight(12) }]}>
          <View style={styles.rateLabelWrapper}>
            <Text style={[styles.modeTitle, { fontSize: scaleFont(13.5) }]}>📞 Audio Call</Text>
            <Text style={[styles.modeSub, { fontSize: scaleFont(11.5) }]}>Voice consultation</Text>
          </View>
          <View style={styles.rateInputRow}>
            <Text style={[styles.currencyPrefix, { fontSize: scaleFont(15) }]}>₹</Text>
            <TextInput
              style={[styles.rateInput, { height: scaleHeight(40), fontSize: scaleFont(14), borderRadius: scaleWidth(6) }]}
              value={data.audioRate}
              onChangeText={(audioRate) => onChange({ audioRate })}
              keyboardType="number-pad"
              placeholder="35"
            />
            <Text style={[styles.perMinText, { fontSize: scaleFont(12) }]}>/min</Text>
          </View>
        </View>

        {/* Video Call Rate */}
        <View style={styles.rateRow}>
          <View style={styles.rateLabelWrapper}>
            <Text style={[styles.modeTitle, { fontSize: scaleFont(13.5) }]}>📹 Video Call</Text>
            <Text style={[styles.modeSub, { fontSize: scaleFont(11.5) }]}>Live video consultation</Text>
          </View>
          <View style={styles.rateInputRow}>
            <Text style={[styles.currencyPrefix, { fontSize: scaleFont(15) }]}>₹</Text>
            <TextInput
              style={[styles.rateInput, { height: scaleHeight(40), fontSize: scaleFont(14), borderRadius: scaleWidth(6) }]}
              value={data.videoRate}
              onChangeText={(videoRate) => onChange({ videoRate })}
              keyboardType="number-pad"
              placeholder="50"
            />
            <Text style={[styles.perMinText, { fontSize: scaleFont(12) }]}>/min</Text>
          </View>
        </View>
      </View>

      {/* Card 2: Preferred Consultation Slots */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>⏰</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>Available Consultation Slots</Text>
        </View>

        {TIME_SLOTS.map((slot) => {
          const isSelected = data.selectedSlots.includes(slot.id);
          return (
            <TouchableOpacity
              key={slot.id}
              style={[
                styles.slotItem,
                isSelected && styles.slotItemActive,
                { paddingVertical: scaleHeight(10), paddingHorizontal: scaleWidth(12), borderRadius: scaleWidth(8), marginBottom: scaleHeight(8) },
              ]}
              onPress={() => toggleSlot(slot.id)}
              activeOpacity={0.75}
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
                  styles.slotLabel,
                  isSelected && styles.slotLabelActive,
                  { fontSize: scaleFont(13), marginLeft: scaleWidth(10) },
                ]}
              >
                {slot.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  subHeading: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#475569',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  rateLabelWrapper: {
    flex: 1,
    marginRight: 10,
  },
  modeTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  modeSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  rateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencyPrefix: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#800000',
    marginRight: 4,
  },
  rateInput: {
    width: 60,
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#0F172A',
  },
  perMinText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    marginLeft: 4,
  },
  slotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  slotItemActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#800000',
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
  slotLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#334155',
    flex: 1,
  },
  slotLabelActive: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
});

export default Step7AvailabilityPricing;
