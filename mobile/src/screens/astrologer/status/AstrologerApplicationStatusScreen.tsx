import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import AstrologerTopBar from '../common/AstrologerTopBar';
import VedicPopupModal from '../../common/VedicPopupModal';
import { AstrologerApplicationStatusSkeleton } from '../../user/common/Skeleton';
import { fetchAstrologerApplicationStatusApi } from '../../../api/apiClient';

export interface AstrologerStatusData {
  name?: string;
  displayName?: string;
  email?: string;
  phone?: string;
  profilePhoto?: string;
  avatarUrl?: string;
  status?: 'pending' | 'approved' | 'rejected' | string;
  rawStatus?: string;
  idType?: string;
  idNumber?: string;
  idProofUploaded?: boolean;
  appliedAt?: string | Date;
}

interface AstrologerApplicationStatusScreenProps {
  onBackPress?: () => void;
  onNavigateDashboard?: (updatedData?: AstrologerStatusData) => void;
  onNavigateApplyNew?: () => void;
  astrologerData?: AstrologerStatusData;
  currentLanguage?: string;
}

export const AstrologerApplicationStatusScreen: React.FC<AstrologerApplicationStatusScreenProps> = ({
  onBackPress,
  onNavigateDashboard,
  onNavigateApplyNew,
  astrologerData,
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  const initialStatus = (astrologerData?.status === 'approved'
    ? 'approved'
    : astrologerData?.status === 'rejected' || astrologerData?.rawStatus === 'rejected' || astrologerData?.rawStatus === 'suspended'
    ? 'rejected'
    : 'pending') as 'pending' | 'approved' | 'rejected';

  const [currentStatus, setCurrentStatus] = useState<'pending' | 'approved' | 'rejected'>(initialStatus);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [details, setDetails] = useState<AstrologerStatusData>(astrologerData || {});

  // Vedic Popup Modal for Live Feedback (No Native Alerts)
  const [statusModal, setStatusModal] = useState<{
    visible: boolean;
    title: string;
    type?: 'info' | 'success' | 'confirm';
    badgeText?: string;
    subBadgeText?: string;
    message: string;
    confirmText?: string;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showStatusPopup = (config: Partial<typeof statusModal>) => {
    setStatusModal({
      visible: true,
      title: config.title || 'Status Notification',
      type: config.type || 'info',
      badgeText: config.badgeText,
      subBadgeText: config.subBadgeText,
      message: config.message || '',
      confirmText: config.confirmText || 'Understood',
      onConfirm: config.onConfirm || (() => setStatusModal((p) => ({ ...p, visible: false }))),
    });
  };

  const identifier = details.phone || details.email || astrologerData?.phone || astrologerData?.email || '';

  const checkLiveStatus = async (showFeedback = true) => {
    if (!identifier) {
      if (showFeedback) {
        showStatusPopup({
          title: 'Identifier Missing',
          badgeText: 'Application Status',
          subBadgeText: 'Required Field',
          message: 'No registered mobile number or email was found to check approval status.',
        });
      }
      return;
    }

    try {
      setIsChecking(true);
      const res = await fetchAstrologerApplicationStatusApi(identifier);
      if (res?.data) {
        const fetchedData = res.data;
        setDetails((prev) => ({ ...prev, ...fetchedData }));
        const normalized = fetchedData.status as 'pending' | 'approved' | 'rejected';
        setCurrentStatus(normalized);

        if (showFeedback) {
          if (normalized === 'approved') {
            showStatusPopup({
              type: 'success',
              title: 'Application Approved! 🎉',
              badgeText: 'Council Verified Partner',
              subBadgeText: details.displayName || details.name || 'Verified Acharya',
              message: 'Congratulations! The Rudhvi Vedic Council has approved your partner application. You may now enter your partner dashboard.',
              confirmText: 'Enter Dashboard →',
              onConfirm: () => {
                setStatusModal((p) => ({ ...p, visible: false }));
                if (onNavigateDashboard) {
                  onNavigateDashboard({ ...details, ...fetchedData });
                }
              },
            });
          } else if (normalized === 'rejected') {
            showStatusPopup({
              type: 'confirm',
              title: 'Application Not Approved',
              badgeText: 'Verification Status',
              subBadgeText: 'Re-Application Required',
              message: 'Your registration request could not be approved at this time. You can submit a new registration request with updated credentials.',
              confirmText: 'Submit New Request →',
              onConfirm: () => {
                setStatusModal((p) => ({ ...p, visible: false }));
                if (onNavigateApplyNew) onNavigateApplyNew();
              },
            });
          } else {
            showStatusPopup({
              type: 'info',
              title: 'Application Under Review ⏳',
              badgeText: 'Review In Progress',
              subBadgeText: 'Administrative Verification',
              message: 'Your partner application and uploaded documents are actively being reviewed by our council verification team. Please check back shortly.',
            });
          }
        }
      }
    } catch (err: any) {
      if (showFeedback) {
        showStatusPopup({
          type: 'info',
          title: 'Status Check',
          badgeText: 'Application Status',
          message: err?.data?.message || err?.message || 'Your partner application is currently being processed by the council.',
        });
      }
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    if (identifier) {
      checkLiveStatus(false);
    }
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <AstrologerTopBar onBack={onBackPress} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
      >
        {isChecking && !details.name && !details.displayName ? (
          <AstrologerApplicationStatusSkeleton />
        ) : (
          <>
            {/* Status Header Badge */}
            <View style={[styles.headerSection, { marginTop: scaleHeight(16), marginBottom: scaleHeight(16) }]}>
          <Text style={[styles.portalTag, { fontSize: scaleFont(11.5) }]}>
            {strings.astrologerPartnerPortal}
          </Text>

          {currentStatus === 'pending' && (
            <>
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(72),
                    height: scaleWidth(72),
                    borderRadius: scaleWidth(36),
                    backgroundColor: '#FEF3C7',
                    borderColor: '#FDE68A',
                    marginTop: scaleHeight(12),
                  },
                ]}
              >
                <Text style={{ fontSize: scaleFont(32) }}>⏳</Text>
              </View>

              <Text style={[styles.statusTitle, { fontSize: scaleFont(22), marginTop: scaleHeight(12) }]}>
                Application Under Review
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: '#FFFBEB',
                    borderColor: '#F59E0B',
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(5),
                    borderRadius: scaleWidth(14),
                    marginTop: scaleHeight(8),
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: '#B45309', fontSize: scaleFont(12.5) }]}>
                  ⏳ Pending Admin Approval
                </Text>
              </View>

              <Text style={[styles.statusDescription, { fontSize: scaleFont(13.5), marginTop: scaleHeight(12) }]}>
                Your partner registration request has been submitted to the Rudhvi Vedic Council.
                Access to the astrologer dashboard will remain locked until our administration team verifies and approves your credentials.
              </Text>
            </>
          )}

          {currentStatus === 'approved' && (
            <>
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(72),
                    height: scaleWidth(72),
                    borderRadius: scaleWidth(36),
                    backgroundColor: '#DCFCE7',
                    borderColor: '#86EFAC',
                    marginTop: scaleHeight(12),
                  },
                ]}
              >
                <Text style={{ fontSize: scaleFont(32) }}>✅</Text>
              </View>

              <Text style={[styles.statusTitle, { fontSize: scaleFont(22), marginTop: scaleHeight(12), color: '#15803D' }]}>
                Application Approved!
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: '#F0FDF4',
                    borderColor: '#22C55E',
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(5),
                    borderRadius: scaleWidth(14),
                    marginTop: scaleHeight(8),
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: '#15803D', fontSize: scaleFont(12.5) }]}>
                  ✓ Verified Partner Acharya
                </Text>
              </View>

              <Text style={[styles.statusDescription, { fontSize: scaleFont(13.5), marginTop: scaleHeight(12) }]}>
                Congratulations, {details.displayName || details.name || 'Acharya'} Ji! Your profile has been approved by the Admin Council. You can now access your partner dashboard, configure consultation slots, and begin serving devotees.
              </Text>
            </>
          )}

          {currentStatus === 'rejected' && (
            <>
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(72),
                    height: scaleWidth(72),
                    borderRadius: scaleWidth(36),
                    backgroundColor: '#FEE2E2',
                    borderColor: '#FCA5A5',
                    marginTop: scaleHeight(12),
                  },
                ]}
              >
                <Text style={{ fontSize: scaleFont(32) }}>❌</Text>
              </View>

              <Text style={[styles.statusTitle, { fontSize: scaleFont(22), marginTop: scaleHeight(12), color: '#B91C1C' }]}>
                Application Not Approved
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: '#FEF2F2',
                    borderColor: '#EF4444',
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(5),
                    borderRadius: scaleWidth(14),
                    marginTop: scaleHeight(8),
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: '#B91C1C', fontSize: scaleFont(12.5) }]}>
                  Declined / Re-application Required
                </Text>
              </View>

              <Text style={[styles.statusDescription, { fontSize: scaleFont(13.5), marginTop: scaleHeight(12) }]}>
                Your application could not be verified by the admin team. Please verify that your government ID scan is clear and your astrology qualifications meet requirements, then submit a new registration request.
              </Text>
            </>
          )}
        </View>

        {/* Application Details Summary Card */}
        <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(12) }]}>
            📋 Application Summary
          </Text>

          {/* Astrologer Photo & Basic Info Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(12) }}>
            {(details.profilePhoto || details.avatarUrl) ? (
              <Image
                source={{ uri: details.profilePhoto || details.avatarUrl }}
                style={{
                  width: scaleWidth(52),
                  height: scaleWidth(52),
                  borderRadius: scaleWidth(26),
                  marginRight: scaleWidth(12),
                  borderWidth: 1.5,
                  borderColor: '#D4AF37',
                }}
              />
            ) : (
              <Image
                source={require('../../../../assets/astrologers/mentor_hero.jpg')}
                style={{
                  width: scaleWidth(52),
                  height: scaleWidth(52),
                  borderRadius: scaleWidth(26),
                  marginRight: scaleWidth(12),
                  borderWidth: 1.5,
                  borderColor: '#D4AF37',
                }}
              />
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: scaleFont(15.5), fontWeight: '700', color: '#1E293B' }}>
                {details.displayName || details.name || 'Astrologer Applicant'}
              </Text>
              <Text style={{ fontSize: scaleFont(12), color: '#800000', fontWeight: '600', marginTop: 2 }}>
                Acharya Partner Application
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Applicant:</Text>
            <Text style={styles.infoValue}>{details.displayName || details.name || 'Applicant'}</Text>
          </View>
          {details.phone ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Registered Mobile:</Text>
              <Text style={styles.infoValue}>+91 {details.phone.replace(/[^0-9]/g, '').slice(-10)}</Text>
            </View>
          ) : null}
          {details.email ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>{details.email}</Text>
            </View>
          ) : null}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>ID Document:</Text>
            <Text style={styles.infoValue}>{details.idType || 'Government ID'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>KYC Status:</Text>
            <Text style={[styles.infoValue, { color: currentStatus === 'approved' ? '#15803D' : '#B45309' }]}>
              {currentStatus === 'approved' ? 'Verified by Admin ✓' : 'Documents Uploaded (Pending)'}
            </Text>
          </View>
        </View>

        {/* Workflow Progression Stepper */}
        <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(18) }]}>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(12) }]}>
            🛡️ Verification Process
          </Text>

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, styles.timelineDotDone]}>
              <Text style={styles.timelineCheck}>✓</Text>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
              <Text style={[styles.timelineTitle, { fontSize: scaleFont(13) }]}>
                1. Registration & KYC Submitted
              </Text>
              <Text style={[styles.timelineSub, { fontSize: scaleFont(11.5) }]}>
                Form details and ID proof received securely.
              </Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, currentStatus === 'approved' ? styles.timelineDotDone : styles.timelineDotActive]}>
              <Text style={styles.timelineCheck}>{currentStatus === 'approved' ? '✓' : '2'}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
              <Text style={[styles.timelineTitle, { fontSize: scaleFont(13) }]}>
                2. Council Document Verification
              </Text>
              <Text style={[styles.timelineSub, { fontSize: scaleFont(11.5) }]}>
                {currentStatus === 'approved'
                  ? 'Verification complete.'
                  : currentStatus === 'rejected'
                  ? 'Verification declined.'
                  : 'Admin team is reviewing qualifications and ID.'}
              </Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, currentStatus === 'approved' ? styles.timelineDotDone : styles.timelineDotPending]}>
              <Text style={[styles.timelineCheck, currentStatus !== 'approved' && { color: '#94A3B8' }]}>
                {currentStatus === 'approved' ? '✓' : '3'}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
              <Text style={[styles.timelineTitle, { fontSize: scaleFont(13) }]}>
                3. Admin Approval & Onboarding
              </Text>
              <Text style={[styles.timelineSub, { fontSize: scaleFont(11.5) }]}>
                {currentStatus === 'approved' ? 'Approved by Admin Council.' : 'Awaiting administrative decision.'}
              </Text>
            </View>
          </View>

          <View style={[styles.timelineItem, { marginBottom: 0 }]}>
            <View style={[styles.timelineDot, currentStatus === 'approved' ? styles.timelineDotDone : styles.timelineDotPending]}>
              <Text style={[styles.timelineCheck, currentStatus !== 'approved' && { color: '#94A3B8' }]}>
                {currentStatus === 'approved' ? '✓' : '4'}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
              <Text style={[styles.timelineTitle, { fontSize: scaleFont(13) }]}>
                4. Live Consultations & Dashboard Access
              </Text>
              <Text style={[styles.timelineSub, { fontSize: scaleFont(11.5) }]}>
                {currentStatus === 'approved' ? 'Unlocked and Ready.' : 'Dashboard remains locked until approval.'}
              </Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={{ gap: scaleHeight(10), marginBottom: scaleHeight(24) }}>
          {currentStatus === 'approved' ? (
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { height: scaleHeight(48), borderRadius: scaleWidth(8), backgroundColor: '#15803D' },
              ]}
              onPress={() => {
                if (onNavigateDashboard) {
                  onNavigateDashboard(details);
                }
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14.5) }]}>
                Enter Partner Dashboard →
              </Text>
            </TouchableOpacity>
          ) : currentStatus === 'rejected' ? (
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { height: scaleHeight(48), borderRadius: scaleWidth(8), backgroundColor: '#800000' },
              ]}
              onPress={onNavigateApplyNew}
              activeOpacity={0.8}
            >
              <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14.5) }]}>
                Submit a New Request →
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { height: scaleHeight(48), borderRadius: scaleWidth(8), backgroundColor: '#800000' },
              ]}
              onPress={() => checkLiveStatus(true)}
              disabled={isChecking}
              activeOpacity={0.8}
            >
              {isChecking ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14.5) }]}>
                  🔄 Check Approval Status
                </Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { height: scaleHeight(44), borderRadius: scaleWidth(8) },
            ]}
            onPress={onBackPress}
            activeOpacity={0.7}
          >
            <Text style={[styles.secondaryBtnText, { fontSize: scaleFont(13.5) }]}>
              ← Back to Partner Sign In
            </Text>
          </TouchableOpacity>
        </View>
        </>
        )}
      </ScrollView>

      {/* Vedic Status Feedback Popup Modal */}
      <VedicPopupModal
        visible={statusModal.visible}
        type={statusModal.type || 'info'}
        title={statusModal.title}
        badgeText={statusModal.badgeText}
        subBadgeText={statusModal.subBadgeText}
        message={statusModal.message}
        confirmText={statusModal.confirmText}
        onConfirm={statusModal.onConfirm || (() => setStatusModal((p) => ({ ...p, visible: false })))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  headerSection: {
    alignItems: 'center',
    textAlign: 'center',
  },
  portalTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  iconCircle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  statusBadge: {
    borderWidth: 1,
  },
  statusBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  statusDescription: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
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
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  infoLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    fontSize: 12.5,
    flexShrink: 1,
    marginRight: 8,
  },
  infoValue: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  timelineDotDone: {
    backgroundColor: '#15803D',
  },
  timelineDotActive: {
    backgroundColor: '#D97706',
  },
  timelineDotPending: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  timelineCheck: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  timelineTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontWeight: '600',
    color: '#1E293B',
  },
  timelineSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    marginTop: 1,
  },
  primaryBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  secondaryBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  secondaryBtnText: {
    color: '#475569',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontWeight: '600',
  },
});

export default AstrologerApplicationStatusScreen;

