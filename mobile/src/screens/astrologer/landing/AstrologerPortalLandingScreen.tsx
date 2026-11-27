import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import AstrologerTopBar from '../common/AstrologerTopBar';
import VedicPopupModal from '../../common/VedicPopupModal';
import { AstrologerLandingSkeleton } from '../../user/common/Skeleton';

interface AstrologerPortalLandingScreenProps {
  onBackPress?: () => void;
  onNavigateApply: () => void;
  onNavigateLogin?: () => void;
  currentLanguage?: string;
}

export const AstrologerPortalLandingScreen: React.FC<AstrologerPortalLandingScreenProps> = ({
  onBackPress,
  onNavigateApply,
  onNavigateLogin,
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);
  const [trackModalVisible, setTrackModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 200);
    return () => clearTimeout(timer);
  }, []);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (trackModalVisible) {
        setTrackModalVisible(false);
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [trackModalVisible, onBackPress]);

  const handleTrackApplication = () => {
    setTrackModalVisible(true);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <AstrologerTopBar />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
      >
        {isLoading ? (
          <AstrologerLandingSkeleton />
        ) : (
          <>
            {/* Header Tag, Title & Subtitle */}
        <View style={[styles.titleSection, { marginTop: scaleHeight(12), marginBottom: scaleHeight(14) }]}>
          <Text style={[styles.goldTag, { fontSize: scaleFont(11.5) }]}>{strings.rudhviPartners}</Text>
          <Text style={[styles.mainTitle, { fontSize: scaleFont(26), lineHeight: scaleFont(32) }]}>
            {strings.shareYourWisdom}
          </Text>
          <Text style={[styles.subtitle, { fontSize: scaleFont(13.5), marginTop: scaleHeight(4) }]}>
            {strings.shareWisdomSubtitle}
          </Text>
        </View>

        {/* Hero Visual Card */}
        <View style={[styles.heroCard, { borderRadius: scaleWidth(14), height: scaleHeight(200) }]}>
          <Image
            source={require('../../../../assets/astrologers/mentor_hero.jpg')}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.imageOverlayBorder} />
        </View>

        {/* Card 1: Your Journey to Rudhvi */}
        <View
          style={[
            styles.sectionCard,
            {
              padding: scaleWidth(16),
              borderRadius: scaleWidth(14),
              marginTop: scaleHeight(16),
            },
          ]}
        >
          <Text style={[styles.cardTitle, { fontSize: scaleFont(19), marginBottom: scaleHeight(14) }]}>
            {strings.yourJourneyToRudhvi}
          </Text>

          {/* Timeline steps */}
          <View style={styles.timelineContainer}>
            <View style={styles.verticalTrackLine} />

            {/* Step 1 */}
            <View style={[styles.timelineItem, { marginBottom: scaleHeight(14) }]}>
              <View style={[styles.stepBadge, { width: scaleWidth(26), height: scaleWidth(26) }]}>
                <Text style={[styles.stepBadgeNumber, { fontSize: scaleFont(12) }]}>1</Text>
              </View>
              <View style={styles.stepTextWrapper}>
                <Text style={[styles.stepTitle, { fontSize: scaleFont(14.5) }]}>{strings.journeyStep1Title}</Text>
                <Text style={[styles.stepDesc, { fontSize: scaleFont(12) }]}>{strings.journeyStep1Desc}</Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={[styles.timelineItem, { marginBottom: scaleHeight(14) }]}>
              <View style={[styles.stepBadge, { width: scaleWidth(26), height: scaleWidth(26) }]}>
                <Text style={[styles.stepBadgeNumber, { fontSize: scaleFont(12) }]}>2</Text>
              </View>
              <View style={styles.stepTextWrapper}>
                <Text style={[styles.stepTitle, { fontSize: scaleFont(14.5) }]}>{strings.journeyStep2Title}</Text>
                <Text style={[styles.stepDesc, { fontSize: scaleFont(12) }]}>{strings.journeyStep2Desc}</Text>
              </View>
            </View>

            {/* Step 3 */}
            <View style={[styles.timelineItem, { marginBottom: scaleHeight(14) }]}>
              <View style={[styles.stepBadge, { width: scaleWidth(26), height: scaleWidth(26) }]}>
                <Text style={[styles.stepBadgeNumber, { fontSize: scaleFont(12) }]}>3</Text>
              </View>
              <View style={styles.stepTextWrapper}>
                <Text style={[styles.stepTitle, { fontSize: scaleFont(14.5) }]}>{strings.journeyStep3Title}</Text>
                <Text style={[styles.stepDesc, { fontSize: scaleFont(12) }]}>{strings.journeyStep3Desc}</Text>
              </View>
            </View>

            {/* Step 4 */}
            <View style={styles.timelineItem}>
              <View style={[styles.stepBadge, { width: scaleWidth(26), height: scaleWidth(26) }]}>
                <Text style={[styles.stepBadgeNumber, { fontSize: scaleFont(12) }]}>4</Text>
              </View>
              <View style={styles.stepTextWrapper}>
                <Text style={[styles.stepTitle, { fontSize: scaleFont(14.5) }]}>{strings.journeyStep4Title}</Text>
                <Text style={[styles.stepDesc, { fontSize: scaleFont(12) }]}>{strings.journeyStep4Desc}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Card 2: Why Join as a Rudhvi Partner? */}
        <View
          style={[
            styles.sectionCard,
            {
              padding: scaleWidth(16),
              borderRadius: scaleWidth(14),
              marginTop: scaleHeight(14),
            },
          ]}
        >
          <Text style={[styles.cardTitle, { fontSize: scaleFont(19), marginBottom: scaleHeight(14) }]}>
            {strings.whyJoinRudhvi}
          </Text>

          <View style={styles.featuresRow}>
            {/* Feature 1 */}
            <View style={[styles.featureCol, { padding: scaleWidth(8) }]}>
              <View style={[styles.featureIconBubble, { width: scaleWidth(38), height: scaleWidth(38) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>👥</Text>
              </View>
              <Text style={[styles.featureTitle, { fontSize: scaleFont(12.5) }]} numberOfLines={2} ellipsizeMode="tail">
                {strings.whyJoin1Title}
              </Text>
              <Text style={[styles.featureDesc, { fontSize: scaleFont(10.5) }]} numberOfLines={3} ellipsizeMode="tail">
                {strings.whyJoin1Desc}
              </Text>
            </View>

            {/* Feature 2 */}
            <View style={[styles.featureCol, { padding: scaleWidth(8) }]}>
              <View style={[styles.featureIconBubble, { width: scaleWidth(38), height: scaleWidth(38) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>📅</Text>
              </View>
              <Text style={[styles.featureTitle, { fontSize: scaleFont(12.5) }]} numberOfLines={2} ellipsizeMode="tail">
                {strings.whyJoin2Title}
              </Text>
              <Text style={[styles.featureDesc, { fontSize: scaleFont(10.5) }]} numberOfLines={3} ellipsizeMode="tail">
                {strings.whyJoin2Desc}
              </Text>
            </View>

            {/* Feature 3 */}
            <View style={[styles.featureCol, { padding: scaleWidth(8) }]}>
              <View style={[styles.featureIconBubble, { width: scaleWidth(38), height: scaleWidth(38) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>📞</Text>
              </View>
              <Text style={[styles.featureTitle, { fontSize: scaleFont(12.5) }]} numberOfLines={2} ellipsizeMode="tail">
                {strings.whyJoin3Title}
              </Text>
              <Text style={[styles.featureDesc, { fontSize: scaleFont(10.5) }]} numberOfLines={3} ellipsizeMode="tail">
                {strings.whyJoin3Desc}
              </Text>
            </View>
          </View>
        </View>

        {/* Trust badge */}
        <View
          style={[
            styles.trustBadge,
            {
              paddingVertical: scaleHeight(10),
              paddingHorizontal: scaleWidth(14),
              borderRadius: scaleWidth(10),
              marginTop: scaleHeight(14),
            },
          ]}
        >
          <Text style={[styles.trustIcon, { fontSize: scaleFont(15), marginRight: scaleWidth(8) }]}>🛡️</Text>
          <Text style={[styles.trustText, { fontSize: scaleFont(12.5), flex: 1 }]}>{strings.applicationReviewBadge}</Text>
        </View>

        {/* Primary CTA */}
        <TouchableOpacity
          style={[
            styles.applyButton,
            {
              height: scaleHeight(50),
              borderRadius: scaleWidth(8),
              marginTop: scaleHeight(14),
            },
          ]}
          onPress={onNavigateApply}
          activeOpacity={0.85}
        >
          <Text style={[styles.applyButtonText, { fontSize: scaleFont(15.5) }]}>
            {strings.applyAsAstrologerBtn}
          </Text>
        </TouchableOpacity>

        {/* Track application link */}
        <TouchableOpacity
          onPress={handleTrackApplication}
          style={[styles.trackLinkContainer, { marginTop: scaleHeight(10) }]}
          activeOpacity={0.7}
        >
          <Text style={[styles.trackLinkText, { fontSize: scaleFont(13) }]}>
            {strings.alreadyAppliedLink}
          </Text>
        </TouchableOpacity>

        {/* Secure padlock note */}
        <View style={[styles.secureNoteRow, { marginTop: scaleHeight(8), marginBottom: scaleHeight(24) }]}>
          <Text style={{ fontSize: scaleFont(12), marginRight: scaleWidth(4) }}>🔒</Text>
          <Text style={[styles.secureNoteText, { fontSize: scaleFont(11.5) }]}>
            {strings.detailsHandledSecurely}
          </Text>
        </View>
        </>
        )}
      </ScrollView>

      {/* Track Application Vedic Popup */}
      <VedicPopupModal
        visible={trackModalVisible}
        type="info"
        title="Track Application Status"
        badgeText="Application Check"
        subBadgeText="Council Verification Desk"
        message="Sign in to your partner portal with your registered mobile number to check your live application review and approval status."
        confirmText="Login"
        cancelText="Cancel"
        onConfirm={() => {
          setTrackModalVisible(false);
          if (onNavigateLogin) onNavigateLogin();
        }}
        onCancel={() => setTrackModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFBF8',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  titleSection: {
    alignItems: 'flex-start',
  },
  goldTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  mainTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  subtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#475569',
    fontStyle: 'italic',
  },
  heroCard: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDE68A',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlayBorder: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.15)',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  timelineContainer: {
    position: 'relative',
    paddingLeft: 4,
  },
  verticalTrackLine: {
    position: 'absolute',
    left: 16,
    top: 14,
    bottom: 14,
    width: 1.5,
    backgroundColor: '#FDE68A',
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepBadge: {
    borderRadius: 13,
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    zIndex: 2,
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 2,
  },
  stepBadgeNumber: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  stepTextWrapper: {
    flex: 1,
  },
  stepTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  stepDesc: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    lineHeight: 17,
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  featureCol: {
    flex: 1,
    backgroundColor: '#FFFDF9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  featureIconBubble: {
    borderRadius: 19,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  featureTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 3,
  },
  featureDesc: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 14,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  trustIcon: {
    color: '#D97706',
  },
  trustText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontWeight: '600',
    color: '#92400E',
  },
  applyButton: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  trackLinkContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  trackLinkText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E3A8A',
    textDecorationLine: 'underline',
  },
  secureNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secureNoteText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
  },
});

export default AstrologerPortalLandingScreen;
