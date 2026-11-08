import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface VoiceSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectQuery: (query: string) => void;
}

const VOICE_SUGGESTIONS = [
  'Maa Tara Special Puja',
  'Talk to Astrologer',
  'Certified Rudraksha Mala',
  'Daily Rashifal Horoscope',
  'Janam Kundli Analysis',
  'Wallet Recharge',
  'Mahamrityunjaya Puja',
  'Black Tourmaline Bracelet',
];

export default function VoiceSearchModal({
  visible,
  onClose,
  onSelectQuery,
}: VoiceSearchModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    if (visible) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 1.15,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim, {
              toValue: 1.35,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim, {
              toValue: 0.8,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [visible, pulseAnim, ringAnim]);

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
                styles.modalCard,
                {
                  maxWidth: Math.min(width - scaleWidth(32), 400),
                  paddingHorizontal: scaleWidth(20),
                  paddingTop: scaleHeight(24),
                  paddingBottom: scaleHeight(20),
                  borderRadius: scaleWidth(20),
                },
              ]}
            >
              {/* Top Close Icon */}
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.7}
                style={[styles.closeBtn, { top: scaleHeight(12), right: scaleWidth(12) }]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(18)} color="#8E8E93" />
              </TouchableOpacity>

              {/* Tag Header */}
              <View style={[styles.badgePill, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(3) }]}>
                <Ionicons name="mic-outline" size={scaleFont(12)} color={colors.primary} />
                <Text style={[styles.badgeText, { fontSize: scaleFont(10.5), marginLeft: scaleWidth(4) }]}>
                  VOICE SEARCH
                </Text>
              </View>

              {/* Pulsing Mic Waves */}
              <View style={[styles.micVisualContainer, { marginVertical: scaleHeight(20) }]}>
                <Animated.View
                  style={[
                    styles.pulseRing,
                    {
                      width: scaleWidth(90),
                      height: scaleWidth(90),
                      borderRadius: scaleWidth(45),
                      transform: [{ scale: ringAnim }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.micCircle,
                    {
                      width: scaleWidth(68),
                      height: scaleWidth(68),
                      borderRadius: scaleWidth(34),
                      transform: [{ scale: pulseAnim }],
                    },
                  ]}
                >
                  <Ionicons name="mic" size={scaleFont(30)} color="#FFFFFF" />
                </Animated.View>
              </View>

              {/* Status Text */}
              <Text style={[styles.listeningText, { fontSize: scaleFont(17) }]}>
                Listening for divine queries...
              </Text>
              <Text style={[styles.instructionText, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                Speak or tap any sacred service below:
              </Text>

              {/* Quick Query Suggestion Chips */}
              <View style={[styles.suggestionsGrid, { marginTop: scaleHeight(16) }]}>
                {VOICE_SUGGESTIONS.map((item, idx) => (
                  <TouchableOpacity
                    key={`voice_sug_${idx}`}
                    activeOpacity={0.75}
                    onPress={() => {
                      onSelectQuery(item);
                      onClose();
                    }}
                    style={[
                      styles.suggestionChip,
                      {
                        paddingHorizontal: scaleWidth(12),
                        paddingVertical: scaleHeight(7),
                        borderRadius: scaleWidth(16),
                        marginBottom: scaleHeight(8),
                      },
                    ]}
                  >
                    <Ionicons name="sparkles" size={scaleFont(11)} color={colors.gold} style={{ marginRight: scaleWidth(5) }} />
                    <Text style={[styles.chipText, { fontSize: scaleFont(11.5) }]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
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
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    padding: 6,
    zIndex: 10,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderRadius: 12,
  },
  badgeText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  micVisualContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: 100,
    width: 100,
  },
  pulseRing: {
    position: 'absolute',
    backgroundColor: 'rgba(217, 148, 38, 0.25)',
  },
  micCircle: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  listeningText: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
    textAlign: 'center',
  },
  instructionText: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
  },
  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#EFE2D3',
    marginHorizontal: 3,
  },
  chipText: {
    fontFamily: typography.sansMedium,
    color: colors.textDark,
  },
});

