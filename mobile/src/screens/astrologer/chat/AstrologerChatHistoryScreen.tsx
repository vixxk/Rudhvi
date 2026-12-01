import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  Image,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import { fetchAstrologerConsultationsApi } from '../../../api/apiClient';
import { useSSE } from '../../../utils/useSSE';
import SunLogo from '../../user/UserDashboard/components/SunLogo';
import { formatLocalTime } from '../../../utils/timeUtils';

export interface AstrologerChatHistoryScreenProps {
  onBackPress: () => void;
  onNavigateChat: (sessionId: string, devoteeName: string, status?: string, userAvatar?: string) => void;
  astrologerName?: string;
  astrologerId?: string;
  currentLanguage?: string;
}

interface ChatConversationItem {
  id: string;
  consultationId: string;
  userName: string;
  userAvatar?: string;
  channel: 'chat';
  status: 'active' | 'completed' | 'pending';
  topic: string;
  ratePerMin: number;
  lastMessage: string;
  lastMessageTime: string;
  timestamp: Date;
  unreadCount: number;
}

export const AstrologerChatHistoryScreen: React.FC<AstrologerChatHistoryScreenProps> = ({
  onBackPress,
  onNavigateChat,
  astrologerName = 'Acharya Arjun',
  astrologerId = 'astro_partner_default',
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  // Real-time SSE hook for incoming unread messages
  const { unreadCount: sseUnreadCount, hasIncoming, latestMessage } = useSSE(astrologerId);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [conversations, setConversations] = useState<ChatConversationItem[]>([]);

  // Pulse animation for the live SSE red icon
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Load conversations from backend
  const loadConversations = async (showLoadingSpinner: boolean = false) => {
    try {
      if (showLoadingSpinner) {
        setIsLoading(true);
      }
      const res = await fetchAstrologerConsultationsApi(astrologerName).catch(() => null);
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        // Filter only chat channel sessions
        const chatSessions = res.data.filter((item: any) => item.channel === 'chat');
        const mapped: ChatConversationItem[] = chatSessions.map((s: any) => {
          const msgs = Array.isArray(s.messages) ? s.messages : [];
          const lastMsgObj = msgs.length > 0 ? msgs[msgs.length - 1] : null;
          const previewText = lastMsgObj?.text || 'Consultation session established.';
          const timeFormatted = formatLocalTime(
            lastMsgObj?.timestamp || s.startedAt || s.updatedAt || s.createdAt,
            lastMsgObj?.time || 'Recent'
          );

          // Count devotee unread messages only if explicitly unread
          const devoteeUnreadMsgs = msgs.filter((m: any) => m.senderRole === 'user' && m.isRead === false);

          return {
            id: s._id || s.consultationId,
            consultationId: s.consultationId,
            userName: s.userName || 'Devotee',
            userAvatar: s.userAvatar || '',
            channel: 'chat',
            status: s.status || 'completed',
            topic: s.topic || 'Vedic Janam Kundli Guidance',
            ratePerMin: Number(s.ratePerMin) || 25,
            lastMessage: previewText,
            lastMessageTime: timeFormatted,
            timestamp: new Date(lastMsgObj?.timestamp || s.createdAt || Date.now()),
            unreadCount: devoteeUnreadMsgs.length,
          };
        });

        // Sort newest first
        mapped.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setConversations(mapped);
      } else {
        setConversations([]);
      }
    } catch (err) {
      console.warn('Failed to load astrologer chat conversations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConversations(true);
  }, [astrologerName]);

  // Update seamlessly when SSE receives new message without refreshing/flickering
  useEffect(() => {
    if (latestMessage && latestMessage.sessionId) {
      loadConversations(false);
    }
  }, [latestMessage]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((item) => {
      const matchesSearch =
        item.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (filterTab === 'active') return item.status === 'active' || item.status === 'pending';
      if (filterTab === 'completed') return item.status === 'completed';
      return true;
    });
  }, [conversations, searchQuery, filterTab]);

  return (
    <View style={[styles.root, { paddingTop: Platform.OS === 'android' ? Math.max(insets.top, 8) : insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(16) }]} numberOfLines={1}>
            Devotee Chats
          </Text>
          <Text style={[styles.headerSubtitle, { fontSize: scaleFont(10.5) }]} numberOfLines={1}>
            Conversation History & Live Consultations
          </Text>
        </View>

        <View style={styles.headerRightBox}>
          <SunLogo size={scaleFont(22)} color={colors.gold} />
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { marginHorizontal: scaleWidth(16), marginTop: scaleHeight(12) }]}>
        <Ionicons name="search" size={scaleFont(18)} color="#8E8E93" />
        <TextInput
          style={[styles.searchInput, { fontSize: scaleFont(13.5) }]}
          placeholder="Search by devotee, topic, or message..."
          placeholderTextColor="#8E8E93"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={scaleFont(18)} color="#8E8E93" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={[styles.tabRow, { marginHorizontal: scaleWidth(16), marginTop: scaleHeight(12) }]}>
        {(['all', 'active', 'completed'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setFilterTab(tab)}
            style={[
              styles.tabBtn,
              filterTab === tab && styles.tabBtnActive,
              { paddingVertical: scaleHeight(6), paddingHorizontal: scaleWidth(14) },
            ]}
          >
            <Text
              style={[
                styles.tabBtnText,
                filterTab === tab && styles.tabBtnTextActive,
                { fontSize: scaleFont(12.5) },
              ]}
            >
              {tab === 'all' ? 'All Conversations' : tab === 'active' ? 'Active' : 'Completed'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Conversations List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { fontSize: scaleFont(13) }]}>
            Loading devotee conversation history...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContainer,
            {
              paddingHorizontal: scaleWidth(16),
              paddingTop: scaleHeight(10),
              paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20),
            },
          ]}
        >
          {filteredConversations.length === 0 ? (
            <View style={[styles.emptyContainer, { marginTop: scaleHeight(40) }]}>
              <View style={[styles.emptyIconCircle, { width: scaleWidth(70), height: scaleWidth(70), borderRadius: scaleWidth(35) }]}>
                <Ionicons name="chatbubbles-outline" size={scaleFont(34)} color="#800000" />
              </View>
              <Text style={[styles.emptyTitle, { fontSize: scaleFont(16) }]}>
                No Conversations Found
              </Text>
              <Text style={[styles.emptySub, { fontSize: scaleFont(12.5) }]}>
                When devotees initiate chat consultations, their conversation transcripts and real-time messages will appear here.
              </Text>
            </View>
          ) : (
            filteredConversations.map((conv) => {
              const isOngoing = conv.status === 'active' || conv.status === 'pending';

              return (
                <TouchableOpacity
                  key={conv.id}
                  style={[
                    styles.conversationCard,
                    isOngoing && styles.conversationCardActive,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(10) },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => {
                    setConversations((prev) =>
                      prev.map((c) =>
                        c.consultationId === conv.consultationId ? { ...c, unreadCount: 0 } : c
                      )
                    );
                    onNavigateChat(conv.consultationId, conv.userName, conv.status, conv.userAvatar);
                  }}
                >
                  {/* Left: Avatar with Status Indicator */}
                  <View style={styles.avatarWrap}>
                    <View
                      style={[
                        styles.avatarCircle,
                        { width: scaleWidth(46), height: scaleWidth(46), borderRadius: scaleWidth(23), overflow: 'hidden' },
                      ]}
                    >
                      {conv.userAvatar && conv.userAvatar.trim().length > 0 ? (
                        <Image
                          source={{ uri: conv.userAvatar }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={[styles.avatarInitials, { fontSize: scaleFont(17) }]}>
                          {conv.userName.slice(0, 1).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    {isOngoing && <View style={styles.onlineDot} />}
                  </View>

                  {/* Middle: Name and Last message snippet */}
                  <View style={[styles.convInfo, { marginLeft: scaleWidth(12) }]}>
                    <View style={styles.convHeaderRow}>
                      <Text style={[styles.userName, { fontSize: scaleFont(15) }]} numberOfLines={1}>
                        {conv.userName}
                      </Text>
                      <Text style={[styles.timeText, { fontSize: scaleFont(11) }]}>
                        {conv.lastMessageTime}
                      </Text>
                    </View>

                    <Text style={[styles.lastMessagePreview, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]} numberOfLines={1}>
                      {conv.lastMessage}
                    </Text>
                  </View>

                  {/* Right: Unread Badge / Arrow */}
                  <View style={styles.rightActionCol}>
                    {conv.unreadCount > 0 ? (
                      <Animated.View style={[styles.unreadBadge, { opacity: pulseAnim }]}>
                        <Text style={[styles.unreadBadgeText, { fontSize: scaleFont(11) }]}>
                          {conv.unreadCount}
                        </Text>
                      </Animated.View>
                    ) : (
                      <Ionicons name="chevron-forward" size={scaleFont(18)} color="#C7C7CC" />
                    )}
                    <Text style={[styles.rateTag, { fontSize: scaleFont(10.5), marginTop: scaleHeight(4) }]}>
                      ₹{conv.ratePerMin}/min
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF8F5',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.25)',
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  headerSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    marginTop: 1,
  },
  headerRightBox: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
  },
  liveSseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  ssePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
    marginRight: 4,
  },
  liveSseText: {
    fontFamily: typography.sansBold,
    color: '#EF4444',
    fontWeight: '700',
  },
  sseAlertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sseRedDotIcon: {
    marginRight: 8,
  },
  sseAlertText: {
    fontFamily: typography.sansMedium,
    color: '#991B1B',
    flex: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  tabBtnActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  tabBtnText: {
    fontFamily: typography.sansMedium,
    color: '#6B7280',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  loadingText: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    marginTop: 12,
  },
  listContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    backgroundColor: 'rgba(128, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
    marginBottom: 6,
  },
  emptySub: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  conversationCardActive: {
    borderColor: '#D4AF37',
    borderWidth: 1.5,
    backgroundColor: '#FFFCF7',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarCircle: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: typography.serifBold,
    color: '#FAF8F5',
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  convInfo: {
    flex: 1,
  },
  convHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  userName: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
    flex: 1,
    marginRight: 6,
  },
  timeText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  topicBadgeText: {
    fontFamily: typography.sansMedium,
    color: '#B45309',
    marginBottom: 2,
  },
  lastMessagePreview: {
    fontFamily: typography.sansRegular,
    color: '#4B5563',
  },
  rightActionCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  unreadBadge: {
    backgroundColor: '#EF4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  rateTag: {
    fontFamily: typography.sansMedium,
    color: '#9CA3AF',
  },
});

export default AstrologerChatHistoryScreen;

