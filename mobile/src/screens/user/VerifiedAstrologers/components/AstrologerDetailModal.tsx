import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Astrologer } from '../../../../types/astrologer';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import { resolveAstrologerAvatar } from '../../../../utils/astrologerImageUtils';

export interface AstrologerDetailModalProps {
  visible: boolean;
  astrologer: Astrologer | null;
  onClose: () => void;
  onChatPress: (astrologer: Astrologer) => void;
  onCallPress: (astrologer: Astrologer) => void;
  strings: TranslationDictionary;
}

export default function AstrologerDetailModal({
  visible,
  astrologer,
  onClose,
  onChatPress,
  onCallPress,
  strings,
}: AstrologerDetailModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();
  const [isAvatarFullScreen, setIsAvatarFullScreen] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
    setIsAvatarFullScreen(false);
  }, [astrologer?.id, astrologer?.rawAvatarUrl, astrologer?.avatarUrl, visible]);

  if (!astrologer) return null;

  const avatarSource = imageError
    ? resolveAstrologerAvatar(undefined, astrologer.name)
    : resolveAstrologerAvatar(astrologer.rawAvatarUrl || astrologer.avatarUrl, astrologer.name);

  const bioText =
    astrologer.bio && astrologer.bio.trim().length > 0
      ? astrologer.bio
      : `${astrologer.name} is an esteemed Vedic scholar with over ${astrologer.experienceYears || 15} years of dedicated practice in traditional Parashari Jyotish, Kundli matching, and remedial astrology. Known for compassionate guidance, deep astrological insight, and practical solutions that bring harmony and prosperity.`;

  const consultationAreas =
    astrologer.categories && astrologer.categories.length > 0
      ? astrologer.categories
      : ['Career & Business', 'Marriage & Kundli', 'Financial Wealth', 'Health & Vitality', 'Dosha Shanti'];

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          {/* Backdrop Tap to Dismiss (allows inner ScrollView to receive all drag gestures) */}
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessibilityLabel="Close modal overlay"
          />

          <View
            style={[
              styles.modalCard,
              {
                width: Math.min(width - scaleWidth(32), 440),
                height: Math.min(height * 0.84, scaleHeight(620)),
                borderRadius: scaleWidth(22),
                paddingTop: scaleHeight(16),
                paddingBottom: scaleHeight(14),
              },
            ]}
          >
            {/* Top Header Row with Close Button */}
            <View style={[styles.headerRow, { paddingHorizontal: scaleWidth(18) }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <LotusIcon size={scaleFont(18)} color={colors.primary} />
                <Text style={[styles.modalHeaderTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                  VERIFIED VEDIC ASTROLOGER
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onClose}
                style={[styles.closeButton, { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Close astrologer details"
              >
                <Ionicons name="close" size={scaleFont(18)} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Scrollable Body Content */}
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={{
                paddingHorizontal: scaleWidth(18),
                paddingBottom: scaleHeight(14),
              }}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              bounces={true}
              keyboardShouldPersistTaps="handled"
            >
              {/* Profile Card Header */}
              <View style={[styles.profileHero, { marginTop: scaleHeight(12), marginBottom: scaleHeight(14) }]}>
                {/* Clickable Profile Picture for Full-Screen Preview */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => setIsAvatarFullScreen(true)}
                  style={styles.avatarWrapper}
                  accessibilityRole="button"
                  accessibilityLabel="View profile photo in full screen"
                >
                  <Image
                    source={avatarSource}
                    onError={() => setImageError(true)}
                    style={[
                      styles.avatarImage,
                      {
                        width: scaleWidth(84),
                        height: scaleWidth(84),
                        borderRadius: scaleWidth(42),
                      },
                    ]}
                    resizeMode="cover"
                  />
                  <View
                    style={[
                      styles.zoomBadge,
                      {
                        width: scaleWidth(24),
                        height: scaleWidth(24),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <Ionicons name="expand-outline" size={scaleFont(13)} color="#FFFFFF" />
                  </View>
                  {astrologer.isOnline ? (
                    <View style={[styles.onlinePill, { borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(7), paddingVertical: scaleHeight(2) }]}>
                      <View style={[styles.onlineDot, { width: scaleWidth(6), height: scaleWidth(6), borderRadius: scaleWidth(3) }]} />
                      <Text style={[styles.onlineText, { fontSize: scaleFont(9.5), marginLeft: scaleWidth(4) }]}>
                        {strings.online || 'Online'}
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.onlinePill, { borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(7), paddingVertical: scaleHeight(2), backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}>
                      <View style={[styles.onlineDot, { width: scaleWidth(6), height: scaleWidth(6), borderRadius: scaleWidth(3), backgroundColor: '#9CA3AF' }]} />
                      <Text style={[styles.onlineText, { fontSize: scaleFont(9.5), marginLeft: scaleWidth(4), color: '#6B7280' }]}>
                        {strings.offline || 'Offline'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                <View style={[styles.nameCol, { marginLeft: scaleWidth(14) }]}>
                  <View style={styles.nameRow}>
                    <Text
                      numberOfLines={1}
                      style={[styles.astrologerName, { fontSize: scaleFont(17) }]}
                    >
                      {astrologer.name}
                    </Text>
                    {astrologer.isVerified && (
                      <MaterialCommunityIcons
                        name="check-decagram"
                        size={scaleFont(18)}
                        color="#1D9BF0"
                        style={{ marginLeft: 4 }}
                      />
                    )}
                  </View>

                    {astrologer.isVerified && (
                      <View style={[styles.verifiedBadge, { marginTop: scaleHeight(3) }]}>
                        <Ionicons name="shield-checkmark" size={scaleFont(10.5)} color="#0D9488" style={{ marginRight: 3 }} />
                        <Text style={[styles.verifiedBadgeText, { fontSize: scaleFont(10) }]}>
                          {strings.verifiedBadge || 'Certified Astrologer'}
                        </Text>
                      </View>
                    )}

                    <View style={[styles.ratingRow, { marginTop: scaleHeight(6) }]}>
                      <View style={[styles.ratingPill, { paddingHorizontal: scaleWidth(6), paddingVertical: scaleHeight(2), borderRadius: scaleWidth(6) }]}>
                        <Ionicons name="star" size={scaleFont(11.5)} color="#D97706" style={{ marginRight: 3 }} />
                        <Text style={[styles.ratingText, { fontSize: scaleFont(12) }]}>
                          {(typeof astrologer.rating === 'number' ? astrologer.rating : 4.8).toFixed(1)}
                        </Text>
                      </View>
                      <Text style={[styles.reviewsCountText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
                        ({(typeof astrologer.reviewCount === 'number' ? astrologer.reviewCount : 120).toLocaleString()} reviews)
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Quick Highlights Metrics Bar */}
                <View style={[styles.metricsGrid, { paddingVertical: scaleHeight(10), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(10) }]}>EXPERIENCE</Text>
                    <Text style={[styles.metricValue, { fontSize: scaleFont(13.5), marginTop: scaleHeight(2) }]}>
                      {astrologer.experienceYears || 10}+ {strings.yrsExp || 'Years'}
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(10) }]}>RATE</Text>
                    <Text style={[styles.metricValue, { fontSize: scaleFont(13.5), marginTop: scaleHeight(2) }]}>
                      ₹{astrologer.pricePerMin || 21}{strings.perMin || '/min'}
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(10) }]}>STATUS</Text>
                    <Text style={[styles.metricValue, { fontSize: scaleFont(13.5), marginTop: scaleHeight(2), color: astrologer.isOnline ? '#16A34A' : '#64748B' }]}>
                      {astrologer.isOnline ? (strings.online || 'Online') : (strings.offline || 'Offline')}
                    </Text>
                  </View>
                </View>

                {/* Specializations & Skills */}
                <View style={[styles.sectionBox, { marginBottom: scaleHeight(12) }]}>
                  <View style={styles.sectionHeaderRow}>
                    <Ionicons name="sparkles-outline" size={scaleFont(14)} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                      Specializations & Skills
                    </Text>
                  </View>
                  <View style={[styles.chipsWrap, { marginTop: scaleHeight(6) }]}>
                    {(Array.isArray(astrologer.skills) && astrologer.skills.length > 0
                      ? astrologer.skills
                      : ['Vedic Astrology', 'Kundli Matching', 'Remedies']
                    ).map((skill, index) => (
                      <View
                        key={`skill_${index}`}
                        style={[
                          styles.skillChip,
                          {
                            borderRadius: scaleWidth(12),
                            paddingHorizontal: scaleWidth(10),
                            paddingVertical: scaleHeight(4),
                            marginRight: scaleWidth(6),
                            marginBottom: scaleHeight(6),
                          },
                        ]}
                      >
                        <Text style={[styles.skillChipText, { fontSize: scaleFont(11) }]}>
                          {skill}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Languages Spoken */}
                <View style={[styles.sectionBox, { marginBottom: scaleHeight(12) }]}>
                  <View style={styles.sectionHeaderRow}>
                    <Ionicons name="chatbubbles-outline" size={scaleFont(14)} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                      Languages Known
                    </Text>
                  </View>
                  <View style={[styles.chipsWrap, { marginTop: scaleHeight(6) }]}>
                    {(Array.isArray(astrologer.languages) && astrologer.languages.length > 0
                      ? astrologer.languages
                      : ['Hindi', 'English']
                    ).map((lang, index) => (
                      <View
                        key={`lang_${index}`}
                        style={[
                          styles.langChip,
                          {
                            borderRadius: scaleWidth(12),
                            paddingHorizontal: scaleWidth(10),
                            paddingVertical: scaleHeight(4),
                            marginRight: scaleWidth(6),
                            marginBottom: scaleHeight(6),
                          },
                        ]}
                      >
                        <Text style={[styles.langChipText, { fontSize: scaleFont(11) }]}>
                          {lang}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Consultation Focus Areas */}
                <View style={[styles.sectionBox, { marginBottom: scaleHeight(12) }]}>
                  <View style={styles.sectionHeaderRow}>
                    <Ionicons name="compass-outline" size={scaleFont(14)} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                      Consultation Focus Areas
                    </Text>
                  </View>
                  <View style={[styles.chipsWrap, { marginTop: scaleHeight(6) }]}>
                    {consultationAreas.map((area, index) => (
                      <View
                        key={`area_${index}`}
                        style={[
                          styles.areaChip,
                          {
                            borderRadius: scaleWidth(12),
                            paddingHorizontal: scaleWidth(10),
                            paddingVertical: scaleHeight(4),
                            marginRight: scaleWidth(6),
                            marginBottom: scaleHeight(6),
                          },
                        ]}
                      >
                        <Text style={[styles.areaChipText, { fontSize: scaleFont(11) }]}>
                          {area}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* About / Bio */}
                <View style={[styles.sectionBox, { marginBottom: scaleHeight(4) }]}>
                  <View style={styles.sectionHeaderRow}>
                    <Ionicons name="book-outline" size={scaleFont(14)} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                      About Astrologer
                    </Text>
                  </View>
                  <Text style={[styles.bioText, { fontSize: scaleFont(12), marginTop: scaleHeight(6), lineHeight: scaleFont(18) }]}>
                    {bioText}
                  </Text>
                </View>
              </ScrollView>

              {/* Action Buttons Footer (Chat & Call) */}
              <View
                style={[
                  styles.footerRow,
                  {
                    paddingHorizontal: scaleWidth(18),
                    paddingTop: scaleHeight(12),
                    borderTopWidth: 1,
                    borderTopColor: '#F1F5F9',
                  },
                ]}
              >
                {/* Chat Action Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    onClose();
                    onChatPress(astrologer);
                  }}
                  style={[
                    styles.chatActionButton,
                    {
                      height: scaleHeight(44),
                      borderRadius: scaleWidth(12),
                      marginRight: scaleWidth(10),
                    },
                  ]}
                >
                  <Ionicons name="chatbubble" size={scaleFont(15)} color={colors.primary} style={{ marginRight: 6 }} />
                  <Text style={[styles.chatBtnText, { fontSize: scaleFont(13) }]}>
                    {strings.chat || 'Chat'} • ₹{astrologer.pricePerMin}{strings.perMin || '/min'}
                  </Text>
                </TouchableOpacity>

                {/* Call Action Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    onClose();
                    onCallPress(astrologer);
                  }}
                  style={[
                    styles.callActionButton,
                    {
                      height: scaleHeight(44),
                      borderRadius: scaleWidth(12),
                    },
                  ]}
                >
                  <Ionicons name="call" size={scaleFont(15)} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={[styles.callBtnText, { fontSize: scaleFont(13) }]}>
                    {strings.call || 'Call'} • ₹{astrologer.pricing?.callRate || astrologer.pricePerMin}{strings.perMin || '/min'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
        </View>
      </Modal>

      {/* Full-Screen Profile Picture Modal */}
      <Modal
        visible={isAvatarFullScreen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAvatarFullScreen(false)}
        statusBarTranslucent
      >
        <View style={styles.fullScreenOverlay}>
          {/* Backdrop Tap to Close */}
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setIsAvatarFullScreen(false)}
          />

          {/* Top Bar with Astrologer Info and Close Button */}
          <View
            style={[
              styles.fullScreenHeader,
              {
                paddingTop: scaleHeight(46),
                paddingHorizontal: scaleWidth(20),
                paddingBottom: scaleHeight(12),
              },
            ]}
          >
            <View style={{ flex: 1, marginRight: scaleWidth(12) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text numberOfLines={1} style={[styles.fullScreenName, { fontSize: scaleFont(17) }]}>
                  {astrologer.name}
                </Text>
                {astrologer.isVerified && (
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={scaleFont(16)}
                    color="#1D9BF0"
                    style={{ marginLeft: 4 }}
                  />
                )}
              </View>
              <Text style={[styles.fullScreenExp, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                {astrologer.experienceYears}+ {strings.yrsExp || 'Years'} Experience • Vedic Astrologer
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsAvatarFullScreen(false)}
              style={[
                styles.fullScreenCloseBtn,
                { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Close full screen photo"
            >
              <Ionicons name="close" size={scaleFont(22)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Center Image Display */}
          <View style={styles.fullScreenImageContainer}>
            <Image
              source={avatarSource}
              onError={() => setImageError(true)}
              style={[
                styles.fullScreenImage,
                {
                  width: Math.min(width - scaleWidth(32), scaleWidth(320)),
                  height: Math.min(width - scaleWidth(32), scaleWidth(320)),
                  borderRadius: scaleWidth(20),
                },
              ]}
              resizeMode="cover"
            />
          </View>

          {/* Bottom Tap to Dismiss Hint */}
          <View style={[styles.fullScreenFooter, { paddingBottom: scaleHeight(28) }]}>
            <Text style={[styles.fullScreenHint, { fontSize: scaleFont(12) }]}>
              Tap anywhere to close
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 10, 8, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E8D6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  modalHeaderTitle: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  closeButton: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    flexShrink: 1,
  },
  profileHero: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  avatarImage: {
    borderWidth: 2,
    borderColor: '#FEF3C7',
  },
  onlinePill: {
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  onlineDot: {
    backgroundColor: '#16A34A',
  },
  onlineText: {
    fontFamily: typography.sansBold,
    color: '#16A34A',
  },
  nameCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  astrologerName: {
    fontFamily: typography.serifBold,
    color: '#1E293B',
    fontWeight: '700',
    flexShrink: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  verifiedBadgeText: {
    fontFamily: typography.sansBold,
    color: '#0D9488',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
  },
  ratingText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
  },
  reviewsCountText: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    letterSpacing: 0.4,
  },
  metricValue: {
    fontFamily: typography.sansBold,
    color: '#1E293B',
    fontWeight: '700',
  },
  metricDivider: {
    width: 1,
    height: '60%',
    backgroundColor: '#FCD34D',
  },
  sectionBox: {
    backgroundColor: '#FAFAF9',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    color: '#334155',
    letterSpacing: 0.2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  skillChip: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  skillChipText: {
    fontFamily: typography.sansMedium,
    color: '#9A3412',
  },
  langChip: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  langChipText: {
    fontFamily: typography.sansMedium,
    color: '#1D4ED8',
  },
  areaChip: {
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  areaChipText: {
    fontFamily: typography.sansMedium,
    color: '#6D28D9',
  },
  bioText: {
    fontFamily: typography.sansRegular,
    color: '#475569',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  chatBtnText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  callActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  callBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fullScreenHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  fullScreenName: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  fullScreenExp: {
    fontFamily: typography.sansRegular,
    color: '#CBD5E1',
  },
  fullScreenCloseBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreenImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  fullScreenFooter: {
    alignItems: 'center',
  },
  fullScreenHint: {
    fontFamily: typography.sansRegular,
    color: '#94A3B8',
  },
});

