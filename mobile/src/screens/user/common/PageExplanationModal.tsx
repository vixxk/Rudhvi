import React from 'react';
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
import SunLogo from '../UserDashboard/components/SunLogo';

export interface ExplanationPoint {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export interface PageExplanationModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  subtitle?: string;
  description: string;
  points?: ExplanationPoint[];
  buttonText?: string;
}

export default function PageExplanationModal({
  visible,
  onClose,
  title,
  kicker = 'VEDIC WISDOM & GUIDANCE',
  subtitle,
  description,
  points = [],
  buttonText = 'Got It',
}: PageExplanationModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        {/* Backdrop - pressing closes modal */}
        <Pressable style={styles.backdrop} onPress={onClose} />

        {/* Card Container - regular View (NOT inside Pressable) so ScrollView pan gestures work 100% */}
        <View
          style={[
            styles.cardContainer,
            {
              width: Math.min(width - 32, 420),
              maxHeight: Math.min(height * 0.85, 620),
              borderRadius: scaleWidth(20),
            },
          ]}
        >
          {/* Close button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onClose}
            style={[styles.closeButton, { width: scaleWidth(32), height: scaleWidth(32) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={scaleFont(20)} color="#6E6E73" />
          </TouchableOpacity>

          {/* Top Header Section (pinned above scroll) */}
          <View style={[styles.headerSection, { paddingTop: scaleHeight(20), paddingHorizontal: scaleWidth(20) }]}>
            {/* Icon Badge */}
            <View style={styles.iconBadgeRow}>
              <View
                style={[
                  styles.iconBadge,
                  { width: scaleWidth(46), height: scaleWidth(46), borderRadius: scaleWidth(23) },
                ]}
              >
                <SunLogo size={scaleFont(26)} color="#D99426" />
              </View>
            </View>

            {/* Kicker & Title */}
            {kicker ? (
              <Text style={[styles.kickerText, { fontSize: scaleFont(10.5) }]}>
                {kicker}
              </Text>
            ) : null}

            <Text style={[styles.titleText, { fontSize: scaleFont(20) }]}>
              {title}
            </Text>

            {subtitle ? (
              <Text style={[styles.subtitleText, { fontSize: scaleFont(12) }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          {/* Smoothly Scrollable Content */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[styles.scrollContent, { paddingHorizontal: scaleWidth(20), paddingVertical: scaleHeight(8) }]}
            showsVerticalScrollIndicator={true}
            bounces={true}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Overview Description */}
            <Text style={[styles.descriptionText, { fontSize: scaleFont(13) }]}>
              {description}
            </Text>

            {/* Structured Points List */}
            {points && points.length > 0 && (
              <View style={[styles.pointsList, { marginTop: scaleHeight(12) }]}>
                {points.map((pt, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.pointItem,
                      {
                        padding: scaleWidth(10),
                        borderRadius: scaleWidth(12),
                        marginBottom: scaleHeight(8),
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.pointIconCircle,
                        { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) },
                      ]}
                    >
                      <Ionicons name={pt.icon} size={scaleFont(16)} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                      <Text style={[styles.pointTitle, { fontSize: scaleFont(13) }]}>
                        {pt.title}
                      </Text>
                      <Text style={[styles.pointDesc, { fontSize: scaleFont(11.5) }]}>
                        {pt.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Pinned Bottom Dismiss Button */}
          <View style={[styles.footerSection, { paddingHorizontal: scaleWidth(20), paddingBottom: scaleHeight(18), paddingTop: scaleHeight(8) }]}>
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={onClose}
              style={[styles.dismissBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
            >
              <Text style={[styles.dismissBtnText, { fontSize: scaleFont(14) }]}>
                {buttonText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    borderRadius: 16,
    backgroundColor: '#F5F2EC',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  headerSection: {
    alignItems: 'center',
  },
  iconBadgeRow: {
    alignItems: 'center',
    marginBottom: 6,
  },
  iconBadge: {
    backgroundColor: '#FFF7E6',
    borderWidth: 1.5,
    borderColor: '#F3E5C8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kickerText: {
    fontFamily: typography.sansBold,
    color: '#D99426',
    letterSpacing: 0.8,
    textAlign: 'center',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  titleText: {
    fontFamily: typography.serifBold,
    color: '#800000',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  subtitleText: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  scrollView: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingTop: 4,
  },
  descriptionText: {
    fontFamily: typography.sansRegular,
    color: '#334155',
    lineHeight: 19,
    textAlign: 'center',
  },
  pointsList: {
    width: '100%',
  },
  pointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FDFBF7',
    borderWidth: 1,
    borderColor: '#F2ECE1',
  },
  pointIconCircle: {
    backgroundColor: '#FFF1F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointTitle: {
    fontFamily: typography.sansBold,
    color: '#1E293B',
    marginBottom: 2,
  },
  pointDesc: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    lineHeight: 16,
  },
  footerSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F6F3ED',
    backgroundColor: '#FFFFFF',
  },
  dismissBtn: {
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
  dismissBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
