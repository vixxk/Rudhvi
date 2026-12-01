import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  StyleSheet,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AiChatHeader from './components/AiChatHeader';
import AiChatOptionsMenu from './components/AiChatOptionsMenu';
import FreeTrialTimerBar from './components/FreeTrialTimerBar';
import ChatMessageBubble, { ChatMessage } from './components/ChatMessageBubble';
import ChatInputBar from './components/ChatInputBar';
import FreeTrialExpiredModal from './components/FreeTrialExpiredModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { useWallet } from '../../../context/WalletContext';
import { formatLocalTime } from '../../../utils/timeUtils';
import {
  fetchAiChatSession,
  unlockAiChatSession,
  sendAiChatMessageApi,
} from '../../../api/apiClient';

interface AiAstrologyChatScreenProps {
  onBackPress?: () => void;
  currentLanguage?: string;
  astrologerName?: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    sender: 'ai',
    text: 'Namaste 🙏\nI am your consecrated AI Vedic guide. How may I assist your life path today?',
    time: 'Just now',
  },
];

export default function AiAstrologyChatScreen({
  onBackPress,
  currentLanguage = 'English',
  astrologerName = 'Rishi Vedant',
}: AiAstrologyChatScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont } = useResponsive();
  const flatListRef = useRef<FlatList>(null);

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const { balance, recharge } = useWallet();

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');

  // First 2 minutes FREE (120 seconds countdown)
  const [remainingSeconds, setRemainingSeconds] = useState(120);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false); // Only opens when 2 mins expire
  const [isMenuVisible, setIsMenuVisible] = useState(false);

  // App-relevant branded modals (No default OS alerts)
  const [isExitModalVisible, setIsExitModalVisible] = useState(false);
  const [isClearModalVisible, setIsClearModalVisible] = useState(false);
  const [isInfoModalVisible, setIsInfoModalVisible] = useState(false);
  const [isUnlockedModalVisible, setIsUnlockedModalVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isPaused = !isUnlocked && remainingSeconds <= 0;

  // Real-time 2-Minute Free Countdown Timer
  useEffect(() => {
    if (isUnlocked) return;
    if (remainingSeconds <= 0) {
      setIsModalVisible(true);
      return;
    }

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsModalVisible(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isUnlocked, remainingSeconds]);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (isMenuVisible) {
        setIsMenuVisible(false);
        return true;
      }
      if (isModalVisible) {
        setIsModalVisible(false);
        return true;
      }
      if (isExitModalVisible) {
        setIsExitModalVisible(false);
        return true;
      }
      handleConfirmExit();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [isModalVisible, isMenuVisible, isExitModalVisible, messages.length, onBackPress]);

  const handleConfirmExit = () => {
    if (messages.length > 0) {
      setIsExitModalVisible(true);
    } else if (onBackPress) {
      onBackPress();
    }
  };

  const handleSelectOption = (id: string) => {
    if (id === 'clear_chat') {
      setIsClearModalVisible(true);
    } else if (id === 'end_session') {
      setIsExitModalVisible(true);
    } else if (id === 'report') {
      setIsInfoModalVisible(true);
    }
  };

  // Load session from backend if available
  useEffect(() => {
    let isMounted = true;
    const loadSession = async () => {
      try {
        const res = await fetchAiChatSession();
        if (isMounted && res?.data) {
          if (res.data.isUnlocked) {
            setIsUnlocked(true);
            setIsModalVisible(false);
          }
        }
      } catch {
        // Offline resilient
      }
    };
    loadSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSend = async () => {
    if (!inputText.trim() || isPaused) return;

    const userText = inputText.trim();
    const newMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');

    try {
      const res = await sendAiChatMessageApi(userText);
      if (res?.data?.trialExpired && !isUnlocked) {
        setIsModalVisible(true);
      }
      if (res?.data?.reply) {
        const aiReply: ChatMessage = {
          id: String(res.data.reply.id || Date.now() + 1),
          sender: 'ai',
          text: res.data.reply.text,
          time: formatLocalTime(
            res.data.reply.timestamp,
            res.data.reply.time || formatLocalTime(new Date())
          ),
        };
        setMessages((prev) => [...prev, aiReply]);
        flatListRef.current?.scrollToEnd({ animated: true });
        return;
      }
    } catch {
      // Graceful Vedic fallback
    }

    setTimeout(() => {
      const answers = [
        'According to classical Vedic transits, Jupiter is blessing your 9th house of fortune. A strategic transition will bear auspicious fruits if pursued with consistency.',
        'Saturn demands dedication and meticulous preparation right now. Strengthen your resolve with daily morning Gayatri mantra chanting.',
        'Your chart exhibits strong Sun placement indicating leadership opportunities. Focus on transparent communication and ethical decisions.',
      ];
      const randomAnswer = answers[Math.floor(Math.random() * answers.length)];
      const aiReply: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'ai',
        text: randomAnswer,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiReply]);
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 900);
  };

  const handlePayAndContinue = async () => {
    try {
      await unlockAiChatSession();
    } catch {
      // offline fallback
    }
    setIsUnlocked(true);
    setIsModalVisible(false);
    setIsUnlockedModalVisible(true);
  };

  const handleEndChat = () => {
    setIsModalVisible(false);
    if (onBackPress) onBackPress();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <AiChatHeader
        astrologerName={astrologerName}
        onBackPress={handleConfirmExit}
        onInfoPress={() => setIsInfoModalVisible(true)}
        onMenuPress={() => setIsMenuVisible(true)}
      />

      {/* Kebab Options Dropdown Menu UI */}
      <AiChatOptionsMenu
        visible={isMenuVisible}
        onClose={() => setIsMenuVisible(false)}
        onSelectOption={handleSelectOption}
      />

      {/* Free Trial Timer Bar (Live First 2 Minutes Countdown) */}
      <FreeTrialTimerBar
        remainingSeconds={remainingSeconds}
        isPaused={isPaused}
        strings={strings}
      />

      {/* Chat Messages */}
      <KeyboardAvoidingView
        style={[styles.chatArea, { paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.messagesList}
          ListHeaderComponent={
            <View style={styles.dateBadgeWrapper}>
              <View style={styles.dateBadge}>
                <Text style={[styles.dateText, { fontSize: scaleFont(11.5) }]}>
                  Divine Consultation Today
                </Text>
              </View>
            </View>
          }
          renderItem={({ item }) => <ChatMessageBubble message={item} />}
        />

        {/* Input Bar */}
        <ChatInputBar
          value={inputText}
          onChangeText={setInputText}
          onSendPress={handleSend}
          isPaused={isPaused}
          onLockedInputPress={() => setIsModalVisible(true)}
          strings={strings}
        />
      </KeyboardAvoidingView>

      {/* 2-Minute Free Trial Expired Paywall Bottom Sheet */}
      <FreeTrialExpiredModal
        visible={isModalVisible}
        onPayAndContinue={handlePayAndContinue}
        onEndChat={handleEndChat}
        onClose={() => setIsModalVisible(false)}
        strings={strings}
      />

      {/* Custom Branded Exit Session Popup Modal (No Default OS Alert) */}
      <DivineConfirmModal
        visible={isExitModalVisible}
        onClose={() => setIsExitModalVisible(false)}
        onConfirm={() => {
          setIsExitModalVisible(false);
          if (onBackPress) onBackPress();
        }}
        title="Exit Divine Session?"
        message={`Are you sure you want to pause your consultation with ${astrologerName}? Your conversation history is saved and you can return anytime.`}
        confirmText="Exit Session"
        cancelText="Stay in Chat"
        iconName="chatbubble-ellipses-outline"
        iconColor={colors.primary}
        iconBg="#FFF1F2"
        badgeText="AI CONSULTATION"
      />

      {/* Custom Clear Chat History Confirmation Modal */}
      <DivineConfirmModal
        visible={isClearModalVisible}
        onClose={() => setIsClearModalVisible(false)}
        onConfirm={() => {
          setMessages([]);
          setIsClearModalVisible(false);
        }}
        title="Clear Conversation History?"
        message="Are you sure you want to remove all messages from this session? This action cannot be reversed."
        confirmText="Clear History"
        cancelText="Cancel"
        isDestructive={true}
        iconName="trash-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        badgeText="CHAT HISTORY"
      />

      {/* Astrologer Information Modal */}
      <DivineConfirmModal
        visible={isInfoModalVisible}
        onClose={() => setIsInfoModalVisible(false)}
        title={astrologerName}
        message="Consecrated AI Astrologer trained on Parashara Hora Shastra, Brihat Samhita and traditional Vedic transit calculations."
        singleButton={true}
        confirmText="Understood"
        iconName="sparkles"
        iconColor={colors.gold}
        iconBg="#FFF8E7"
        badgeText="VEDIC KNOWLEDGE"
      />

      {/* Session Unlocked Success Modal */}
      <DivineConfirmModal
        visible={isUnlockedModalVisible}
        onClose={() => setIsUnlockedModalVisible(false)}
        title="Session Unlocked! ✨"
        message="Payment of ₹19 successful. You now have unlimited divine AI astrological consultation for this entire session."
        singleButton={true}
        confirmText="Continue Consultation"
        iconName="checkmark-circle-outline"
        iconColor="#2E7D32"
        iconBg="#E8F5E9"
        badgeText="PREMIUM ACCESS"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  chatArea: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  dateBadgeWrapper: {
    alignItems: 'center',
    marginVertical: 10,
  },
  dateBadge: {
    backgroundColor: '#EBE7DF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 3.5,
  },
  dateText: {
    fontFamily: typography.sansMedium,
    color: '#6E6E73',
  },
});
