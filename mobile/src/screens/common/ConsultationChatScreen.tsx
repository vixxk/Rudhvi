import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import DivineConfirmModal from '../user/common/DivineConfirmModal';
import {
  startConsultationApi,
  fetchConsultationApi,
  sendConsultationMessageApi,
  endConsultationApi,
} from '../../api/apiClient';
import { useNotifications } from '../../context/NotificationContext';

export interface ConsultationMessage {
  id: string;
  senderId: string;
  senderRole: 'user' | 'astrologer';
  senderName: string;
  text: string;
  time: string;
  timestamp?: string | Date;
}

interface ConsultationChatScreenProps {
  onBackPress?: () => void;
  role?: 'user' | 'astrologer';
  currentUserId?: string;
  currentUserName?: string;
  targetAstrologerId?: string;
  targetAstrologerName?: string;
  ratePerMin?: number;
  initialSessionId?: string;
  currentLanguage?: string;
}

const DEVOTEE_SUGGESTIONS = [
  'Will my upcoming dasha bring career promotion?',
  'When is the auspicious timing for my marriage?',
  'Which gemstone or puja aligns best with my Kundli?',
  'Can you check my Manglik dosha placement?',
];

const ASTROLOGER_REMEDIES = [
  'Recite Hanuman Chalisa daily at dawn for Mars pacification.',
  'Your 10th quadrant indicates strong growth after next Shukla Paksha.',
  'Light a pure cow-ghee lamp on Fridays for Venus blessings.',
  'Chant "Om Namah Shivaya" 108 times during Pradosh Vrat.',
];

export const ConsultationChatScreen: React.FC<ConsultationChatScreenProps> = ({
  onBackPress,
  role = 'user',
  currentUserId = 'default_user',
  currentUserName = 'Devotee',
  targetAstrologerId = 'astro_partner_default',
  targetAstrologerName = 'Acharya Arjun',
  ratePerMin = 25,
  initialSessionId,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const flatListRef = useRef<FlatList>(null);
  const { addNotification } = useNotifications();

  const [sessionId, setSessionId] = useState<string>(initialSessionId || '');
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(60);
  const [isSessionActive, setIsSessionActive] = useState<boolean>(true);
  const [isEndConfirmModalVisible, setIsEndConfirmModalVisible] = useState<boolean>(false);
  const [concludedModalData, setConcludedModalData] = useState<{ visible: boolean; mins: number; billed: number } | null>(null);

  const isUserRole = role === 'user';
  const partnerTitle = isUserRole ? targetAstrologerName : currentUserName;

  // Consultation timer
  useEffect(() => {
    if (!isSessionActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isSessionActive]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Load or initialize consultation
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        setIsLoading(true);
        if (initialSessionId) {
          const res = await fetchConsultationApi(initialSessionId);
          if (isMounted && res?.data) {
            setSessionId(res.data.consultationId);
            setMessages(res.data.messages || []);
            setIsSessionActive(res.data.status === 'active');

            if (role === 'user') {
              addNotification({
                title: `Consultation Live: ${targetAstrologerName} 🌟`,
                message: `You are connected with ${targetAstrologerName}. Your consultation session is active.`,
                type: 'consultation',
                actionRoute: 'verified_astrologers',
                iconName: 'chatbubbles',
                iconColor: '#7B1FA2',
              }).catch(() => {});
            }
          }
        } else {
          const res = await startConsultationApi({
            userId: currentUserId,
            userName: currentUserName,
            astrologerId: targetAstrologerId,
            astrologerName: targetAstrologerName,
            channel: 'chat',
            ratePerMin,
          });
          if (isMounted && res?.data) {
            setSessionId(res.data.consultationId);
            setMessages(res.data.messages || []);
            setIsSessionActive(res.data.status === 'active');

            if (role === 'user') {
              addNotification({
                title: `Consultation Live: ${targetAstrologerName} 🌟`,
                message: `You are connected with ${targetAstrologerName}. Your consultation session is active.`,
                type: 'consultation',
                actionRoute: 'verified_astrologers',
                iconName: 'chatbubbles',
                iconColor: '#7B1FA2',
              }).catch(() => {});
            }
          }
        }
      } catch (err) {
        console.warn('Consultation init fallback:', err);
        if (isMounted) {
          const fallbackSessionId = 'CHAT-' + Math.floor(10000 + Math.random() * 90000);
          setSessionId(fallbackSessionId);
          setMessages([
            {
              id: 'm1',
              senderId: targetAstrologerId,
              senderRole: 'astrologer',
              senderName: targetAstrologerName,
              text: `Namaste ${currentUserName} 🙏\nI have your birth chart and planetary dasha placements in front of me. What sacred matter would you like guidance on?`,
              time: '10:00 AM',
            },
          ]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    initSession();
    return () => {
      isMounted = false;
    };
  }, [initialSessionId, currentUserId, currentUserName, targetAstrologerId, targetAstrologerName, ratePerMin]);

  // Periodic poll to fetch incoming messages
  useEffect(() => {
    if (!sessionId || !isSessionActive) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetchConsultationApi(sessionId);
        if (res?.data?.messages && res.data.messages.length > messages.length) {
          setMessages(res.data.messages);
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [sessionId, isSessionActive, messages.length]);

  const handleSendMessage = async (textToSend?: string) => {
    const content = (textToSend || inputText).trim();
    if (!content || isSending) return;

    setInputText('');
    setIsSending(true);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const localMsg: ConsultationMessage = {
      id: 'local_' + Date.now(),
      senderId: isUserRole ? currentUserId : targetAstrologerId,
      senderRole: isUserRole ? 'user' : 'astrologer',
      senderName: isUserRole ? currentUserName : targetAstrologerName,
      text: content,
      time: timeStr,
    };

    setMessages((prev) => [...prev, localMsg]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      if (sessionId) {
        await sendConsultationMessageApi(sessionId, {
          senderId: isUserRole ? currentUserId : targetAstrologerId,
          senderRole: isUserRole ? 'user' : 'astrologer',
          senderName: isUserRole ? currentUserName : targetAstrologerName,
          text: content,
        });
      }
    } catch (err) {
      console.warn('Send message fallback:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleEndSession = () => {
    setIsEndConfirmModalVisible(true);
  };

  const handleConfirmConclude = async () => {
    setIsEndConfirmModalVisible(false);
    setIsSessionActive(false);
    if (sessionId) {
      await endConsultationApi(sessionId).catch(() => null);
    }
    const mins = Math.max(1, Math.ceil(timerSeconds / 60));
    const billed = mins * ratePerMin;
    setConcludedModalData({ visible: true, mins, billed });
  };

  const suggestions = isUserRole ? DEVOTEE_SUGGESTIONS : ASTROLOGER_REMEDIES;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.topHeader, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={onBackPress}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <View style={styles.partnerInfoCol}>
          <View style={styles.partnerNameRow}>
            <Text style={[styles.partnerName, { fontSize: scaleFont(16) }]} numberOfLines={1}>
              {partnerTitle}
            </Text>
            {isUserRole && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={scaleFont(15)} color="#D99426" />
              </View>
            )}
          </View>

          <View style={styles.statusRow}>
            <View style={styles.liveGreenDot} />
            <Text style={[styles.timerText, { fontSize: scaleFont(11.5) }]}>
              {formatTimer(timerSeconds)} • ₹{ratePerMin}/min
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={handleEndSession}
          style={[styles.endBtn, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(6) }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.endBtnText, { fontSize: scaleFont(12) }]}>End</Text>
        </TouchableOpacity>
      </View>

      {/* Vedic Banner / Context Strip */}
      <View style={[styles.contextStrip, { paddingHorizontal: horizontalPadding }]}>
        <Text style={[styles.contextStripText, { fontSize: scaleFont(11.5) }]}>
          {isUserRole
            ? `☸️ Classical Parashara Consultation • Private & Encrypted`
            : `👤 Devotee Consultation • Janam Kundli & Transit Analysis`}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { fontSize: scaleFont(13) }]}>
            Connecting to sacred consultation...
          </Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.messagesList, { paddingHorizontal: horizontalPadding }]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isMe = isUserRole ? item.senderRole === 'user' : item.senderRole === 'astrologer';

            return (
              <View
                style={[
                  styles.messageRow,
                  isMe ? styles.messageRowRight : styles.messageRowLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMe ? styles.bubbleRight : styles.bubbleLeft,
                    { maxWidth: '82%', borderRadius: scaleWidth(14), padding: scaleWidth(12) },
                  ]}
                >
                  {!isMe && (
                    <Text style={[styles.senderNameLabel, { fontSize: scaleFont(11) }]}>
                      {item.senderName}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.messageText,
                      isMe ? styles.messageTextRight : styles.messageTextLeft,
                      { fontSize: scaleFont(14), lineHeight: scaleFont(20) },
                    ]}
                  >
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      styles.messageTime,
                      isMe ? styles.messageTimeRight : styles.messageTimeLeft,
                      { fontSize: scaleFont(10), marginTop: scaleHeight(4) },
                    ]}
                  >
                    {item.time}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Quick Vedic Suggestions / Remedies Pill Strip */}
      <View style={styles.suggestionsContainer}>
        <FlatList
          data={suggestions}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, index) => `sug_${index}`}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.suggestionPill, { paddingHorizontal: scaleWidth(12), paddingVertical: scaleHeight(6) }]}
              onPress={() => handleSendMessage(item)}
              activeOpacity={0.7}
            >
              <Text style={[styles.suggestionText, { fontSize: scaleFont(11.5) }]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Bottom Chat Input Bar */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <View
          style={[
            styles.inputBar,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(insets.bottom, scaleHeight(10)),
              paddingTop: scaleHeight(8),
            },
          ]}
        >
          <TextInput
            style={[styles.textInput, { fontSize: scaleFont(14), minHeight: scaleHeight(42) }]}
            placeholder={
              isUserRole
                ? 'Type your question for Acharya...'
                : 'Type your guidance for devotee...'
            }
            placeholderTextColor="#8E8E93"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={600}
          />

          <TouchableOpacity
            style={[
              styles.sendBtn,
              {
                width: scaleWidth(42),
                height: scaleWidth(42),
                borderRadius: scaleWidth(21),
                opacity: inputText.trim() ? 1 : 0.5,
              },
            ]}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || isSending}
            activeOpacity={0.8}
          >
            <Ionicons name="send" size={scaleFont(18)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* App-Relevant Exit / Conclude Consultation Modal */}
      <DivineConfirmModal
        visible={isEndConfirmModalVisible}
        onClose={() => setIsEndConfirmModalVisible(false)}
        onConfirm={handleConfirmConclude}
        title="Conclude Consultation?"
        message={`Are you sure you want to conclude this private consultation session with ${partnerTitle}?`}
        confirmText="Conclude Session"
        cancelText="Continue Chat"
        isDestructive={true}
        iconName="log-out-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        badgeText="CONSULTATION SUMMARY"
      />

      {/* Consultation Concluded Branded Receipt Modal */}
      <DivineConfirmModal
        visible={!!concludedModalData}
        onClose={() => {
          setConcludedModalData(null);
          if (onBackPress) onBackPress();
        }}
        title="Consultation Concluded"
        message={
          isUserRole
            ? `Session Duration: ${concludedModalData?.mins || 1} minute(s)\nTotal Consultation Fee: ₹${concludedModalData?.billed || ratePerMin}\n\nDivine blessings have been transferred to your sacred journey.`
            : `Session Duration: ${concludedModalData?.mins || 1} minute(s)\nEarnings Credited: ₹${concludedModalData?.billed || ratePerMin}\n\nDevotee record has been updated in your sessions log.`
        }
        singleButton={true}
        confirmText="Done"
        iconName="checkmark-circle-outline"
        iconColor="#2E7D32"
        iconBg="#E8F5E9"
        badgeText="BLESSINGS COMPLETE"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EBE5DF',
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  partnerInfoCol: {
    flex: 1,
  },
  partnerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  partnerName: {
    fontFamily: typography.serifSemiBold,
    color: colors.primary,
    fontWeight: '700',
  },
  verifiedBadge: {
    marginLeft: 5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  liveGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  timerText: {
    fontFamily: typography.sansMedium,
    color: '#6A5F56',
  },
  endBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  endBtnText: {
    fontFamily: typography.sansSemiBold,
    color: '#DC2626',
    fontWeight: '700',
  },
  contextStrip: {
    backgroundColor: '#FFFBEB',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#FEF3C7',
  },
  contextStripText: {
    fontFamily: typography.sansMedium,
    color: '#92400E',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontFamily: typography.sansMedium,
    color: '#6A5F56',
  },
  messagesList: {
    paddingVertical: 14,
  },
  messageRow: {
    marginVertical: 4,
    flexDirection: 'row',
  },
  messageRowLeft: {
    justifyContent: 'flex-start',
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleLeft: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 3,
    borderWidth: 1,
    borderColor: '#EFEAE4',
  },
  bubbleRight: {
    backgroundColor: '#8B1E3F', // Sacred plum
    borderBottomRightRadius: 3,
  },
  senderNameLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#B45309',
    marginBottom: 4,
    fontWeight: '700',
  },
  messageText: {
    fontFamily: typography.sansRegular,
  },
  messageTextLeft: {
    color: '#1C1917',
  },
  messageTextRight: {
    color: '#FFFFFF',
  },
  messageTime: {
    fontFamily: typography.sansRegular,
    alignSelf: 'flex-end',
  },
  messageTimeLeft: {
    color: '#8E8E93',
  },
  messageTimeRight: {
    color: '#FCD34D',
  },
  suggestionsContainer: {
    paddingVertical: 6,
    backgroundColor: '#FAF7F2',
  },
  suggestionPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6DFD5',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  suggestionText: {
    fontFamily: typography.sansMedium,
    color: '#78350F',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EBE5DF',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F5F2EC',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontFamily: typography.sansRegular,
    color: '#1C1917',
    marginRight: 10,
  },
  sendBtn: {
    backgroundColor: '#D99426', // Saffron gold
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D99426',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
});

export default ConsultationChatScreen;
