import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Platform,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { typography } from '../../theme/typography';
import { useConsultation } from '../../context/ConsultationContext';
import { resolveAstrologerAvatar } from '../../utils/astrologerImageUtils';

interface OngoingConsultationOverlayProps {
  onResume: (session?: any) => void;
  onConclude?: () => void;
  currentScreenName?: string;
}

export const OngoingConsultationOverlay: React.FC<OngoingConsultationOverlayProps> = ({
  onResume,
  onConclude,
  currentScreenName,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const { activeSession, timerSeconds, formatTimer, concludeSession } = useConsultation();

  const [isDismissed, setIsDismissed] = useState(false);
  const pan = useRef(new Animated.ValueXY()).current;

  // Reset dismissal if a new session starts
  useEffect(() => {
    setIsDismissed(false);
    pan.setValue({ x: 0, y: 0 });
  }, [activeSession?.sessionId]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 12 || Math.abs(gestureState.dy) > 12;
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gestureState) => {
        const { dx, dy } = gestureState;
        // Swiped right (> 70)
        if (dx > 70) {
          Animated.timing(pan, {
            toValue: { x: 500, y: dy },
            duration: 200,
            useNativeDriver: false,
          }).start(() => setIsDismissed(true));
        }
        // Swiped left (< -70)
        else if (dx < -70) {
          Animated.timing(pan, {
            toValue: { x: -500, y: dy },
            duration: 200,
            useNativeDriver: false,
          }).start(() => setIsDismissed(true));
        }
        // Swiped down (> 50)
        else if (dy > 50) {
          Animated.timing(pan, {
            toValue: { x: dx, y: 300 },
            duration: 200,
            useNativeDriver: false,
          }).start(() => setIsDismissed(true));
        }
        // Otherwise return to origin
        else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  // Pulsing animation for the green live indicator
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!activeSession) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [activeSession, pulseAnim]);

  // If no active session, already on chat screen, or dismissed by user swipe, do not show
  if (!activeSession || currentScreenName === 'consultation_chat' || isDismissed) {
    return null;
  }

  const avatarSource = resolveAstrologerAvatar(activeSession.partnerAvatar, activeSession.partnerName);

  const handleEnd = async (e: any) => {
    e?.stopPropagation?.();
    if (onConclude) {
      onConclude();
    } else {
      await concludeSession();
    }
  };

  // Adjust bottom offset: if on main tab screen with bottom bar, place above tab bar
  const isTabScreen = [
    'dashboard',
    'verified_astrologers',
    'ai_astrologers',
    'puja_booking',
    'shop',
    'profile',
    'astrologer_dashboard',
  ].includes(currentScreenName || '');

  const bottomOffset = isTabScreen ? Math.max(insets.bottom + 68, 78) : Math.max(insets.bottom + 14, 20);

  return (
    <View
      style={[
        styles.floatingWrapper,
        {
          bottom: bottomOffset,
          marginHorizontal: scaleWidth(14),
        },
      ]}
      pointerEvents="box-none"
    >
      <Animated.View style={[pan.getLayout()]} {...panResponder.panHandlers}>
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => onResume(activeSession)}
          style={[
            styles.overlayCard,
            {
              paddingVertical: scaleHeight(9),
              paddingHorizontal: scaleWidth(12),
              borderRadius: scaleWidth(16),
            },
          ]}
        >
          {/* Left: Avatar with pulsing online dot */}
          <View style={styles.avatarContainer}>
            <Image
              source={avatarSource}
              style={[
                styles.avatar,
                { width: scaleWidth(44), height: scaleWidth(44), borderRadius: scaleWidth(22) },
              ]}
              resizeMode="cover"
            />
            <Animated.View style={[styles.pulseIndicator, { opacity: pulseAnim }]} />
          </View>

          {/* Middle: Session info - Clean vertically centered layout */}
          <View style={[styles.infoCol, { marginLeft: scaleWidth(10), marginRight: scaleWidth(8) }]}>
            {/* Top row: Partner Name */}
            <Text
              style={[styles.partnerName, { fontSize: scaleFont(14), lineHeight: scaleFont(18) }]}
              numberOfLines={1}
            >
              {activeSession.partnerName}
            </Text>

            {/* Bottom row: Timer & Rate clearly aligned */}
            <View style={[styles.tagRow, { marginTop: scaleHeight(3) }]}>
              <View style={[styles.channelBadge, { paddingHorizontal: scaleWidth(6), paddingVertical: scaleHeight(2) }]}>
                <Ionicons
                  name="time-outline"
                  size={scaleFont(11.5)}
                  color="#FDE68A"
                  style={{ marginRight: scaleWidth(3) }}
                />
                <Text style={[styles.channelText, { fontSize: scaleFont(11) }]}>
                  {activeSession.channel === 'chat' && !activeSession.hasReplied
                    ? 'Waiting for reply'
                    : formatTimer(timerSeconds)}
                </Text>
              </View>

              <Text style={[styles.rateBullet, { fontSize: scaleFont(10) }]}>•</Text>

              <Text style={[styles.rateText, { fontSize: scaleFont(11) }]}>
                ₹{activeSession.ratePerMin}/min
              </Text>
            </View>
          </View>

          {/* Right: Actions */}
          <View style={styles.rightActions}>
            <TouchableOpacity
              onPress={() => onResume(activeSession)}
              activeOpacity={0.8}
              style={[
                styles.resumePill,
                {
                  height: scaleHeight(30),
                  paddingHorizontal: scaleWidth(10),
                  borderRadius: scaleWidth(15),
                },
              ]}
            >
              <Text style={[styles.resumeText, { fontSize: scaleFont(11) }]}>
                Resume
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(12)} color="#1C1C1E" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleEnd}
              activeOpacity={0.7}
              style={[
                styles.closeBtn,
                {
                  width: scaleWidth(28),
                  height: scaleWidth(28),
                  borderRadius: scaleWidth(14),
                  marginLeft: scaleWidth(4),
                },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={scaleFont(16)} color="#F87171" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 10,
  },
  overlayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#800000', // Sacred Rudhvi Maroon
    borderWidth: 1.5,
    borderColor: '#D4AF37', // Divine Gold
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  avatarContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  pulseIndicator: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#800000',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  channelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
  },
  channelText: {
    fontFamily: typography.sansBold,
    color: '#FDE68A',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  rateBullet: {
    color: 'rgba(254, 230, 138, 0.7)',
    marginHorizontal: 4,
    includeFontPadding: false,
  },
  rateText: {
    fontFamily: typography.sansRegular,
    color: '#FEF3C7',
    opacity: 0.9,
    includeFontPadding: false,
  },
  partnerName: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D4AF37',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  resumeText: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
    marginRight: 2,
    includeFontPadding: false,
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
});

export default OngoingConsultationOverlay;

