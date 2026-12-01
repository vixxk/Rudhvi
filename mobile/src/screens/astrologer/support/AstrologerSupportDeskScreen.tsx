import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';

export interface AstrologerSupportDeskScreenProps {
  onBackPress: () => void;
  astrologerName?: string;
  currentLanguage?: string;
}

export const AstrologerSupportDeskScreen: React.FC<AstrologerSupportDeskScreenProps> = ({
  onBackPress,
  astrologerName = 'Acharya Arjun',
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  const [activeTab, setActiveTab] = useState<'contact' | 'ticket' | 'faq'>('contact');

  // Ticket Form State
  const [ticketCategory, setTicketCategory] = useState<'payout' | 'disconnection' | 'conduct' | 'technical' | 'profile'>('payout');
  const [sessionRef, setSessionRef] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketSuccessId, setTicketSuccessId] = useState<string | null>(null);

  // Tickets List State
  const [ticketsList, setTicketsList] = useState<any[]>([]);

  useEffect(() => {
    AsyncStorage.getItem('@rudhvi_astrologer_tickets')
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setTicketsList(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const handleCallHelpline = () => {
    Linking.openURL('tel:+911800783484').catch(() => {
      Alert.alert('Helpline', 'Dial +91 1800-RUDHVI-ASTRO (1800 783 484)');
    });
  };

  const handleOpenWhatsApp = () => {
    const waUrl = `https://wa.me/919876543210?text=${encodeURIComponent(
      `Pranam, I am ${astrologerName} reaching out from the Rudhvi Astrologer Portal for priority assistance.`
    )}`;
    Linking.openURL(waUrl).catch(() => {
      Alert.alert('WhatsApp Concierge', 'Connect on WhatsApp at +91 98765 43210');
    });
  };

  const handleSendEmail = () => {
    Linking.openURL(`mailto:partner@rudhvi.in?subject=Astrologer Support Request - ${astrologerName}`).catch(() => {
      Alert.alert('Email Support', 'Please write to partner@rudhvi.in');
    });
  };

  const handleSubmitTicket = async () => {
    if (!issueDescription.trim()) {
      Alert.alert('Missing Details', 'Please provide a brief description of your issue.');
      return;
    }

    setIsSubmitting(true);
    const newTicketId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;

    const newTicket = {
      id: newTicketId,
      category:
        ticketCategory === 'payout'
          ? 'Payout & Settlement'
          : ticketCategory === 'disconnection'
          ? 'Session Disconnection'
          : ticketCategory === 'conduct'
          ? 'Devotee Conduct'
          : ticketCategory === 'technical'
          ? 'Technical RTC Glitch'
          : 'Profile & Rates Update',
      description: issueDescription.trim(),
      sessionRef: sessionRef.trim() || undefined,
      status: 'Under Review by Council',
      createdAt: new Date().toISOString(),
    };

    const updated = [newTicket, ...ticketsList];
    setTicketsList(updated);
    try {
      await AsyncStorage.setItem('@rudhvi_astrologer_tickets', JSON.stringify(updated));
    } catch {}

    setIsSubmitting(false);
    setTicketSuccessId(newTicketId);
    setIssueDescription('');
    setSessionRef('');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header Bar */}
      <View style={[styles.headerBar, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
        <TouchableOpacity
          onPress={onBackPress}
          activeOpacity={0.7}
          style={[styles.backButton, { width: scaleWidth(40), height: scaleWidth(40) }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={scaleFont(22)} color="#800000" />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { fontSize: scaleFont(16) }]} numberOfLines={1}>
          Acharya Support Desk
        </Text>

        <View style={{ width: scaleWidth(40) }} />
      </View>

      {/* Sub Navigation Tabs */}
      <View style={styles.tabNavRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'contact' && styles.tabBtnActive]}
          onPress={() => setActiveTab('contact')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="headset"
            size={scaleFont(15)}
            color={activeTab === 'contact' ? '#800000' : '#64748B'}
          />
          <Text
            style={[
              styles.tabBtnText,
              { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) },
              activeTab === 'contact' && styles.tabBtnTextActive,
            ]}
          >
            Direct Help
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'ticket' && styles.tabBtnActive]}
          onPress={() => setActiveTab('ticket')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="receipt-outline"
            size={scaleFont(15)}
            color={activeTab === 'ticket' ? '#800000' : '#64748B'}
          />
          <Text
            style={[
              styles.tabBtnText,
              { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) },
              activeTab === 'ticket' && styles.tabBtnTextActive,
            ]}
          >
            Raise Ticket
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'faq' && styles.tabBtnActive]}
          onPress={() => setActiveTab('faq')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="help-circle-outline"
            size={scaleFont(15)}
            color={activeTab === 'faq' ? '#800000' : '#64748B'}
          />
          <Text
            style={[
              styles.tabBtnText,
              { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) },
              activeTab === 'faq' && styles.tabBtnTextActive,
            ]}
          >
            FAQs
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: scaleWidth(16) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* TAB 1: Direct Contact & Helpline */}
        {activeTab === 'contact' && (
          <View>
            <View style={[styles.cardBox, { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginTop: scaleHeight(12) }]}>
              <View style={styles.cardHeaderRow}>
                <Ionicons name="shield-checkmark" size={scaleFont(18)} color="#15803D" />
                <Text style={[styles.boxTitle, { fontSize: scaleFont(14.5), marginLeft: scaleWidth(8) }]}>
                  Dedicated Acharya Partner Council
                </Text>
              </View>
              <Text style={[styles.boxDesc, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                We are committed to supporting our verified astrologers 24/7. Connect directly with our partnership desk below:
              </Text>
            </View>

            {/* Helpline Item 1: Phone */}
            <TouchableOpacity
              style={[styles.contactCard, { padding: scaleWidth(14), borderRadius: scaleWidth(12), marginTop: scaleHeight(10) }]}
              onPress={handleCallHelpline}
              activeOpacity={0.8}
            >
              <View style={[styles.iconCircle, { width: scaleWidth(42), height: scaleWidth(42), borderRadius: scaleWidth(21) }]}>
                <Ionicons name="call" size={scaleFont(20)} color="#800000" />
              </View>
              <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
                <Text style={[styles.contactTitle, { fontSize: scaleFont(14) }]}>Priority Phone Hotline</Text>
                <Text style={[styles.contactSub, { fontSize: scaleFont(12) }]}>+91 1800-RUDHVI-ASTRO (Toll Free)</Text>
                <Text style={[styles.badgeLine, { fontSize: scaleFont(10), color: '#16A34A', marginTop: 2 }]}>
                  ● Live 24/7 Operator Available
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={scaleFont(18)} color="#94A3B8" />
            </TouchableOpacity>

            {/* Helpline Item 2: WhatsApp */}
            <TouchableOpacity
              style={[styles.contactCard, { padding: scaleWidth(14), borderRadius: scaleWidth(12), marginTop: scaleHeight(10) }]}
              onPress={handleOpenWhatsApp}
              activeOpacity={0.8}
            >
              <View style={[styles.iconCircle, { width: scaleWidth(42), height: scaleWidth(42), borderRadius: scaleWidth(21), backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="logo-whatsapp" size={scaleFont(22)} color="#15803D" />
              </View>
              <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
                <Text style={[styles.contactTitle, { fontSize: scaleFont(14) }]}>Partner WhatsApp Concierge</Text>
                <Text style={[styles.contactSub, { fontSize: scaleFont(12) }]}>Instant chat with partner coordinator</Text>
                <Text style={[styles.badgeLine, { fontSize: scaleFont(10), color: '#15803D', marginTop: 2 }]}>
                  Typical reply time: &lt; 5 minutes
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={scaleFont(18)} color="#94A3B8" />
            </TouchableOpacity>

            {/* Helpline Item 3: Email */}
            <TouchableOpacity
              style={[styles.contactCard, { padding: scaleWidth(14), borderRadius: scaleWidth(12), marginTop: scaleHeight(10) }]}
              onPress={handleSendEmail}
              activeOpacity={0.8}
            >
              <View style={[styles.iconCircle, { width: scaleWidth(42), height: scaleWidth(42), borderRadius: scaleWidth(21), backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="mail" size={scaleFont(20)} color="#B45309" />
              </View>
              <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
                <Text style={[styles.contactTitle, { fontSize: scaleFont(14) }]}>Partner Concierge Email</Text>
                <Text style={[styles.contactSub, { fontSize: scaleFont(12) }]}>partner@rudhvi.in</Text>
                <Text style={[styles.badgeLine, { fontSize: scaleFont(10), color: '#B45309', marginTop: 2 }]}>
                  For KYC, bank statements & disputes
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={scaleFont(18)} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        )}

        {/* TAB 2: Raise a Ticket */}
        {activeTab === 'ticket' && (
          <View>
            {ticketSuccessId && (
              <View style={[styles.successBanner, { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginTop: scaleHeight(10) }]}>
                <Ionicons name="checkmark-circle" size={scaleFont(20)} color="#15803D" />
                <View style={{ flex: 1, marginLeft: scaleWidth(8) }}>
                  <Text style={[styles.successTitle, { fontSize: scaleFont(13) }]}>
                    Ticket Raised: {ticketSuccessId}
                  </Text>
                  <Text style={[styles.successSub, { fontSize: scaleFont(11) }]}>
                    Our partner council will review and respond within 2-4 hours.
                  </Text>
                </View>
              </View>
            )}

            <View style={[styles.cardBox, { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginTop: scaleHeight(10) }]}>
              <Text style={[styles.formHeading, { fontSize: scaleFont(15) }]}>Submit a Support Query</Text>

              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>Issue Category</Text>
              <View style={styles.categoryPillsRow}>
                {[
                  { key: 'payout', label: 'Payout' },
                  { key: 'disconnection', label: 'Call Drop' },
                  { key: 'conduct', label: 'Devotee Dispute' },
                  { key: 'technical', label: 'RTC Glitch' },
                  { key: 'profile', label: 'Rates/Profile' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.categoryPill,
                      ticketCategory === item.key && styles.categoryPillActive,
                      { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(6) },
                    ]}
                    onPress={() => setTicketCategory(item.key as any)}
                  >
                    <Text
                      style={[
                        styles.categoryPillText,
                        ticketCategory === item.key && styles.categoryPillTextActive,
                        { fontSize: scaleFont(11.5) },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(12) }]}>
                Consultation / Reference ID (Optional)
              </Text>
              <TextInput
                style={[styles.textInputBox, { height: scaleHeight(40), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
                value={sessionRef}
                onChangeText={setSessionRef}
                placeholder="e.g. CALL-88492 or VID-91042"
                placeholderTextColor="#94A3B8"
              />

              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                Detailed Description of the Issue *
              </Text>
              <TextInput
                style={[styles.textInputBox, { height: scaleHeight(90), borderRadius: scaleWidth(8), fontSize: scaleFont(13), textAlignVertical: 'top' }]}
                value={issueDescription}
                onChangeText={setIssueDescription}
                multiline
                placeholder="Explain the problem, discrepancy, or help required..."
                placeholderTextColor="#94A3B8"
              />

              <TouchableOpacity
                style={[styles.submitTicketBtn, { height: scaleHeight(44), borderRadius: scaleWidth(8), marginTop: scaleHeight(14) }]}
                onPress={handleSubmitTicket}
                disabled={isSubmitting}
                activeOpacity={0.88}
              >
                <Text style={[styles.submitTicketText, { fontSize: scaleFont(13.5) }]}>
                  {isSubmitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Previously Raised Tickets */}
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(14), marginTop: scaleHeight(16) }]}>
              Your Recent Support Tickets ({ticketsList.length})
            </Text>

            {ticketsList.map((t) => (
              <View
                key={t.id}
                style={[styles.ticketItemCard, { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginTop: scaleHeight(8) }]}
              >
                <View style={styles.ticketItemHeader}>
                  <Text style={[styles.ticketIdText, { fontSize: scaleFont(12.5) }]}>{t.id}</Text>
                  <View style={styles.ticketStatusPill}>
                    <Text style={[styles.ticketStatusText, { fontSize: scaleFont(10.5) }]}>{t.status}</Text>
                  </View>
                </View>
                <Text style={[styles.ticketCategorySub, { fontSize: scaleFont(11.5), marginTop: 2 }]}>
                  {t.category} {t.sessionRef ? `• Ref: ${t.sessionRef}` : ''}
                </Text>
                <Text style={[styles.ticketDescText, { fontSize: scaleFont(12), marginTop: 4 }]}>
                  {t.description}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* TAB 3: FAQs */}
        {activeTab === 'faq' && (
          <View style={{ marginTop: scaleHeight(10) }}>
            {[
              {
                q: 'When are consultation earnings credited to my bank?',
                a: 'Earnings from completed audio calls, video calls, and chats accumulate in your partner balance and are settled every Wednesday & Saturday via your registered UPI ID.',
              },
              {
                q: 'What if a call gets disconnected mid-consultation?',
                a: 'If a technical disconnection occurs, the devotee has 2 minutes to reconnect seamlessly. You are credited for every active billed minute completed.',
              },
              {
                q: 'How do I change my per-minute Dakshina rates?',
                a: 'Go to Settings > Profile > Pricing & Rates. You can adjust your per-minute audio, video, and chat consultation rates anytime.',
              },
              {
                q: 'Can I prescribe gemstones and pujas to devotees?',
                a: 'Yes, during or after every audio and video consultation, you can prescribe authentic gemstones, rudraksha, and sacred temple pujas directly through the Remedies panel.',
              },
            ].map((faq, idx) => (
              <View
                key={idx}
                style={[styles.faqCard, { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(10) }]}
              >
                <Text style={[styles.faqQuestion, { fontSize: scaleFont(13.5) }]}>{faq.q}</Text>
                <Text style={[styles.faqAnswer, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>{faq.a}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9DB',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  headerTitle: {
    color: '#1F2937',
    fontWeight: '700',
    fontFamily: typography.serifBold,
  },
  tabNavRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: '#800000',
  },
  tabBtnText: {
    color: '#64748B',
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: '#800000',
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 40,
    paddingTop: 6,
  },
  cardBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D5',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxTitle: {
    fontWeight: '700',
    color: '#111827',
  },
  boxDesc: {
    color: '#4B5563',
    lineHeight: 18,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D5',
  },
  iconCircle: {
    backgroundColor: '#FDF2E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTitle: {
    fontWeight: '700',
    color: '#1F2937',
  },
  contactSub: {
    color: '#4B5563',
    marginTop: 1,
  },
  badgeLine: {
    fontWeight: '600',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  successTitle: {
    color: '#15803D',
    fontWeight: '700',
  },
  successSub: {
    color: '#166534',
    marginTop: 1,
  },
  formHeading: {
    fontWeight: '700',
    color: '#111827',
  },
  inputLabel: {
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  categoryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryPill: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryPillActive: {
    backgroundColor: 'rgba(128, 0, 0, 0.1)',
    borderColor: '#800000',
  },
  categoryPillText: {
    color: '#4B5563',
    fontWeight: '500',
  },
  categoryPillTextActive: {
    color: '#800000',
    fontWeight: '700',
  },
  textInputBox: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 10,
    color: '#111827',
  },
  submitTicketBtn: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitTicketText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#374151',
  },
  ticketItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  ticketItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketIdText: {
    fontWeight: '700',
    color: '#1F2937',
  },
  ticketStatusPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ticketStatusText: {
    color: '#92400E',
    fontWeight: '600',
  },
  ticketCategorySub: {
    color: '#6B7280',
    fontWeight: '500',
  },
  ticketDescText: {
    color: '#374151',
    lineHeight: 16,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D5',
  },
  faqQuestion: {
    fontWeight: '700',
    color: '#800000',
  },
  faqAnswer: {
    color: '#4B5563',
    lineHeight: 18,
  },
});

export default AstrologerSupportDeskScreen;
