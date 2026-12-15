import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  StatusBar,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useWallet, WalletTransaction } from '../../context/WalletContext';
import { getTranslation } from '../../i18n/translations';
import { getPaymentTranslation } from '../../i18n/paymentTranslations';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchWalletBalance,
  fetchUserPaymentHistoryApi,
  verifyPaymentApi,
} from '../../api/apiClient';

export interface TransactionHistoryScreenProps {
  onBackPress: () => void;
  role?: 'user' | 'astrologer';
  userId?: string;
  userName?: string;
  currentLanguage?: string;
  onNavigateRecharge?: () => void;
}

type TypeFilter = 'all' | 'credit' | 'debit';
type DateFilter = 'all' | 'today' | 'week' | 'month';

const formatShortTxId = (id?: string): string => {
  if (!id) return 'TXN';
  if (id.length <= 14) return id;
  return `${id.slice(0, 4)}…${id.slice(-8)}`;
};

const getDisplayTxAmount = (item: WalletTransaction): number => {
  if (item.type === 'credit' && item.category === 'consultation' && item.description) {
    const match = item.description.match(/(\d+)\s*min\s*@\s*₹(\d+)\/min/i);
    if (match) {
      const expected = Number(match[1]) * Number(match[2]);
      if (expected > 0 && Number(item.amount) < expected) {
        return expected;
      }
    }
  }
  return Number(item.amount) || 0;
};

export const TransactionHistoryScreen: React.FC<TransactionHistoryScreenProps> = ({
  onBackPress,
  role = 'user',
  userId = 'default_user',
  userName = 'Devotee',
  currentLanguage = 'en',
  onNavigateRecharge,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getTranslation(currentLanguage);
  const pt = getPaymentTranslation(currentLanguage);
  const { balance: devoteeBalance, transactions: devoteeTransactions, refreshBalance } = useWallet();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);
  const [gatewayRecords, setGatewayRecords] = useState<any[]>([]);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);

  // Dedicated astrologer transactions state
  const [astroTransactions, setAstroTransactions] = useState<WalletTransaction[]>([]);
  const [astroBalance, setAstroBalance] = useState<number>(0);

  const isAstrologer = role === 'astrologer';

  // Load astrologer transactions if in astrologer role
  useEffect(() => {
    let isMounted = true;
    if (isAstrologer) {
      const loadAstroData = async () => {
        try {
          setIsLoading(true);
          const [storedAstroSession, storedTxs] = await Promise.all([
            AsyncStorage.getItem('@rudhvi_auth_astrologer_session'),
            AsyncStorage.getItem('@rudhvi_astrologer_transactions'),
          ]);

          let currentAstroId = userId;
          if (storedAstroSession) {
            const parsed = JSON.parse(storedAstroSession);
            if (parsed?._id || parsed?.name) {
              currentAstroId = parsed._id || parsed.name;
              setAstroBalance(parsed.walletBalance ?? parsed.totalEarnings ?? 1450);
            }
          }

          // Fetch from API
          const res = await fetchWalletBalance(currentAstroId);
          if (isMounted && res?.data) {
            if (res.data.balance !== undefined) setAstroBalance(res.data.balance);
            if (Array.isArray(res.data.transactions) && res.data.transactions.length > 0) {
              setAstroTransactions(res.data.transactions);
            } else if (storedTxs) {
              setAstroTransactions(JSON.parse(storedTxs));
            } else {
              // Default seed records for astrologer
              setAstroTransactions([
                {
                  transactionId: 'TXN_DAKSHINA_98241',
                  userId: currentAstroId,
                  type: 'credit',
                  amount: 250,
                  balanceAfter: 1450,
                  title: 'Chat Dakshina: Priya Sharma',
                  description: 'CHAT consultation • 10 min @ ₹25/min',
                  category: 'consultation',
                  status: 'completed',
                  createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
                },
                {
                  transactionId: 'TXN_DAKSHINA_98112',
                  userId: currentAstroId,
                  type: 'credit',
                  amount: 500,
                  balanceAfter: 1200,
                  title: 'Audio Call Dakshina: Rajesh Kumar',
                  description: 'AUDIO consultation • 10 min @ ₹50/min',
                  category: 'consultation',
                  status: 'completed',
                  createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
                },
                {
                  transactionId: 'TXN_DAKSHINA_98113',
                  userId: currentAstroId,
                  type: 'credit',
                  amount: 600,
                  balanceAfter: 1800,
                  title: 'Video Call Dakshina: Sunita Verma',
                  description: 'VIDEO consultation • 12 min @ ₹50/min',
                  category: 'consultation',
                  status: 'completed',
                  createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
                },
              ]);
            }
          }
        } catch {
          // Fallback
        } finally {
          if (isMounted) setIsLoading(false);
        }
      };
      loadAstroData();
    } else {
      refreshBalance().catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [isAstrologer, userId]);

  useEffect(() => {
    if (isAstrologer || !userId) return;
    let active = true;
    fetchUserPaymentHistoryApi(userId)
      .then((res) => {
        if (active && res?.success && Array.isArray(res?.data?.payments)) {
          setGatewayRecords(res.data.payments);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAstrologer, userId]);

  const handleVerifyGatewayOrder = async (paymentOrderId: string) => {
    if (!paymentOrderId || verifyingOrderId) return;
    setVerifyingOrderId(paymentOrderId);
    try {
      await verifyPaymentApi(paymentOrderId);
      await refreshBalance().catch(() => {});
      const hist = await fetchUserPaymentHistoryApi(userId).catch(() => null);
      if (hist?.success && Array.isArray(hist?.data?.payments)) {
        setGatewayRecords(hist.data.payments);
      }
    } finally {
      setVerifyingOrderId(null);
    }
  };

  // Source list of transactions (merge non-wallet Cashfree gateway attempts like PENDING / FAILED / REFUNDED)
  const devoteeCombinedList: Array<WalletTransaction & { paymentOrderId?: string; gatewayStatus?: string }> = useMemo(() => {
    const base = [...devoteeTransactions];
    const seenOrders = new Set(
      base.map((t: any) => String(t.paymentOrderId || t.gatewayRef || '')).filter(Boolean)
    );
    for (const gp of gatewayRecords) {
      if (!gp?.paymentOrderId || seenOrders.has(gp.paymentOrderId)) continue;
      if (gp.fulfilled && gp.status === 'PAID') continue;
      base.push({
        transactionId: gp.paymentOrderId,
        userId,
        type: gp.status === 'REFUNDED' || gp.status === 'PARTIALLY_REFUNDED' ? 'credit' : 'debit',
        amount: Number(gp.netPayableAmount || gp.gatewayAmount || 0),
        balanceAfter: devoteeBalance,
        title:
          gp.businessPayload?.planTitle ||
          gp.businessPayload?.pujaTitle ||
          gp.purpose ||
          'Cashfree Checkout',
        description:
          gp.failureReason ||
          `${gp.paymentMethod || gp.paymentMode || 'Cashfree'} • ${gp.status}${
            gp.cfPaymentId ? ` • Ref ${gp.cfPaymentId}` : ''
          }`,
        category: gp.status === 'REFUNDED' || gp.status === 'PARTIALLY_REFUNDED' ? 'refund' : 'recharge',
        paymentMethod: gp.paymentMethod || gp.paymentMode,
        status:
          gp.status === 'PAID' || gp.status === 'REFUNDED'
            ? 'completed'
            : gp.status === 'PENDING' || gp.status === 'CREATED'
            ? 'pending'
            : 'failed',
        createdAt: gp.createdAt || new Date().toISOString(),
        paymentOrderId: gp.paymentOrderId,
        gatewayStatus: gp.status,
      });
    }
    return base;
  }, [devoteeTransactions, gatewayRecords, userId, devoteeBalance]);

  const rawList: Array<WalletTransaction & { paymentOrderId?: string; gatewayStatus?: string }> = isAstrologer
    ? astroTransactions
    : devoteeCombinedList;

  const activeBalance = isAstrologer ? astroBalance : devoteeBalance;

  // Filter categories
  const categoryFilters = isAstrologer
    ? [
        { id: 'all', label: 'All Records' },
        { id: 'chat', label: 'Chat Dakshina' },
        { id: 'audio_call', label: 'Audio Call Dakshina' },
        { id: 'video_call', label: 'Video Call Dakshina' },
      ]
    : [
        { id: 'all', label: 'All Categories' },
        { id: 'recharge', label: 'Packs & Recharge' },
        { id: 'chat', label: 'Chat Consultation' },
        { id: 'audio_call', label: 'Audio Call' },
        { id: 'video_call', label: 'Video Call' },
        { id: 'puja', label: 'Puja Bookings' },
        { id: 'shop', label: 'Divine Shop' },
        { id: 'refund', label: 'Refunds' },
      ];

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    let result = [...rawList];

    // Category Filter
    if (selectedCategory !== 'all') {
      result = result.filter((tx) => {
        const cat = (tx.category || '').toLowerCase();
        const desc = (tx.description || '').toLowerCase();
        const title = (tx.title || '').toLowerCase();

        if (selectedCategory === 'recharge') {
          return cat === 'recharge' || title.includes('recharge') || title.includes('pack');
        }
        if (selectedCategory === 'chat') {
          return (
            (cat === 'consultation' && (desc.includes('chat') || (!desc.includes('audio') && !desc.includes('video')))) ||
            title.includes('chat')
          );
        }
        if (selectedCategory === 'audio_call') {
          return (
            (cat === 'consultation' && (desc.includes('audio') || (desc.includes('call') && !desc.includes('video')))) ||
            title.includes('audio') ||
            (title.includes('call') && !title.includes('video'))
          );
        }
        if (selectedCategory === 'video_call') {
          return (
            (cat === 'consultation' && (desc.includes('video') || title.includes('video'))) ||
            title.includes('video')
          );
        }
        if (selectedCategory === 'puja') return cat === 'puja' || cat === 'chadhava' || title.includes('puja');
        if (selectedCategory === 'shop') return cat === 'shop' || title.includes('shop');
        if (selectedCategory === 'refund') return cat === 'refund' || title.includes('refund');
        return true;
      });
    }

    // 3. Date Filter
    if (dateFilter !== 'all') {
      const now = new Date();
      result = result.filter((tx) => {
        const txDate = new Date(tx.createdAt || Date.now());
        const diffMs = now.getTime() - txDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (dateFilter === 'today') return diffDays <= 1;
        if (dateFilter === 'week') return diffDays <= 7;
        if (dateFilter === 'month') return diffDays <= 30;
        return true;
      });
    }

    // 4. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (tx) =>
          tx.title.toLowerCase().includes(q) ||
          tx.description.toLowerCase().includes(q) ||
          tx.transactionId.toLowerCase().includes(q)
      );
    }

    // Sort by latest
    result.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    return result;
  }, [rawList, typeFilter, selectedCategory, dateFilter, searchQuery]);

  // Total summary calculations
  const totalCredits = useMemo(() => {
    return rawList.filter((tx) => tx.type === 'credit').reduce((acc, curr) => acc + (curr.amount || 0), 0);
  }, [rawList]);

  const totalDebits = useMemo(() => {
    return rawList.filter((tx) => tx.type === 'debit').reduce((acc, curr) => acc + (curr.amount || 0), 0);
  }, [rawList]);

  const handleCopyTxId = (id: string) => {
    setCopiedTxId(id);
    setTimeout(() => setCopiedTxId(null), 2500);
  };

  const handleShareStatement = async () => {
    try {
      const statementSummary = `Rudhvi Sacred Sanctuary - Transaction Statement\nAccount: ${userName} (${role.toUpperCase()})\nBalance: ₹${activeBalance}\nTotal Credits: ₹${totalCredits} | Total Debits: ₹${totalDebits}\nGenerated on: ${new Date().toLocaleDateString()}`;
      await Share.share({ message: statementSummary, title: 'Rudhvi Transaction Statement' });
    } catch {}
  };

  const renderTransactionIcon = (tx: WalletTransaction) => {
    const isCredit = tx.type === 'credit';
    const cat = (tx.category || '').toLowerCase();
    const title = (tx.title || '').toLowerCase();

    if (cat === 'recharge' || title.includes('recharge') || title.includes('pack')) {
      return (
        <View style={[styles.iconCircle, { backgroundColor: '#E8F5E9' }]}>
          <Ionicons name="wallet" size={scaleWidth(20)} color="#2E7D32" />
        </View>
      );
    }
    if (title.includes('call') || (cat === 'consultation' && tx.description?.toLowerCase().includes('audio'))) {
      return (
        <View style={[styles.iconCircle, { backgroundColor: '#EDE7F6' }]}>
          <Ionicons name="call" size={scaleWidth(18)} color="#673AB7" />
        </View>
      );
    }
    if (cat === 'consultation' || title.includes('chat')) {
      return (
        <View style={[styles.iconCircle, { backgroundColor: '#FFF3E0' }]}>
          <Ionicons name="chatbubble-ellipses" size={scaleWidth(18)} color="#E65100" />
        </View>
      );
    }
    if (cat === 'puja') {
      return (
        <View style={[styles.iconCircle, { backgroundColor: '#FFF8E1' }]}>
          <MaterialCommunityIcons name="fire" size={scaleWidth(20)} color="#D4AF37" />
        </View>
      );
    }
    if (cat === 'shop') {
      return (
        <View style={[styles.iconCircle, { backgroundColor: '#FCE4EC' }]}>
          <Ionicons name="bag-handle" size={scaleWidth(18)} color="#C2185B" />
        </View>
      );
    }

    return (
      <View style={[styles.iconCircle, { backgroundColor: isCredit ? '#E8F5E9' : '#FFEBEE' }]}>
        <Ionicons
          name={isCredit ? 'arrow-down-circle' : 'arrow-up-circle'}
          size={scaleWidth(20)}
          color={isCredit ? '#2E7D32' : '#C62828'}
        />
      </View>
    );
  };

  const formatTimestamp = (dateStr?: string) => {
    if (!dateStr) return 'Just now';
    try {
      const d = new Date(dateStr);
      return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return String(dateStr);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header Bar */}
      <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={onBackPress}
          activeOpacity={0.7}
          style={styles.backButton}
          accessibilityLabel="Back button"
        >
          <Ionicons name="arrow-back" size={scaleWidth(22)} color="#1C1C1E" />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
            {isAstrologer ? strings.transactionHistory || 'Earnings Ledger' : strings.transactionHistory || 'Transaction History'}
          </Text>
          <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11.5) }]}>
            {isAstrologer ? 'Sacred Council Dakshina Ledger' : 'Sanctuary Wallet & Consultation Records'}
          </Text>
        </View>
      </View>

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item, index) => item.transactionId || `tx_${index}`}
        contentContainerStyle={[styles.listContent, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Top Balance Summary Card (Devotee only) */}
            {!isAstrologer && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={{ flex: 1, marginRight: scaleWidth(12) }}>
                    <Text style={[styles.summaryLabel, { fontSize: scaleFont(12) }]}>
                      Current Available Balance
                    </Text>
                    <Text
                      style={[styles.summaryBalance, { fontSize: scaleFont(28) }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      ₹{Number(activeBalance || 0).toLocaleString('en-IN')}
                    </Text>
                  </View>
                  {onNavigateRecharge && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={onNavigateRecharge}
                      style={[styles.rechargeCta, { flexShrink: 0, justifyContent: 'center' }]}
                    >
                      <Ionicons name="add-circle" size={scaleWidth(16)} color="#FFFFFF" style={{ marginRight: 5 }} />
                      <Text
                        style={[
                          styles.rechargeCtaText,
                          { fontSize: scaleFont(12.5), lineHeight: scaleFont(16), includeFontPadding: false },
                        ]}
                      >
                        Add Pack
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Search Box */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={scaleWidth(16)} color="#8E8E93" style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.searchInput, { fontSize: scaleFont(13) }]}
                placeholder={isAstrologer ? 'Search devotee, session, or TXN ID...' : 'Search recharge pack, astrologer, or TXN ID...'}
                placeholderTextColor="#A0A0A5"
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                  <Ionicons name="close-circle" size={scaleWidth(18)} color="#8E8E93" />
                </TouchableOpacity>
              )}
            </View>

            {/* Filter Bar 2: Horizontal Category Pills */}
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={categoryFilters}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.categoryPillsContainer}
              renderItem={({ item }) => {
                const isSelected = selectedCategory === item.id;
                return (
                  <TouchableOpacity
                    onPress={() => setSelectedCategory(item.id)}
                    style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                  >
                    <Text style={[styles.categoryPillText, isSelected && styles.categoryPillTextActive, { fontSize: scaleFont(11.5) }]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />

            {/* Filter Bar 3: Date Timeline Pills */}
            <View style={styles.dateFilterRow}>
              {(['all', 'today', 'week', 'month'] as DateFilter[]).map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setDateFilter(d)}
                  style={[styles.datePill, dateFilter === d && styles.datePillActive]}
                >
                  <Text style={[styles.datePillText, dateFilter === d && styles.datePillTextActive, { fontSize: scaleFont(11) }]}>
                    {d === 'all' ? 'All Time' : d === 'today' ? 'Today' : d === 'week' ? 'Past 7 Days' : 'This Month'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* List Header Count */}
            <View style={styles.recordsCountRow}>
              <Text style={[styles.recordsCountText, { fontSize: scaleFont(12) }]}>
                Showing {filteredTransactions.length} {filteredTransactions.length === 1 ? 'Transaction' : 'Transactions'}
              </Text>
              {isLoading && <ActivityIndicator size="small" color={colors.primary} />}
            </View>
          </View>
        }
        renderItem={({ item }: { item: WalletTransaction & { paymentOrderId?: string; gatewayStatus?: string } }) => {
          const isCredit = item.type === 'credit';
          const isCopied = copiedTxId === item.transactionId;
          const displayAmount = getDisplayTxAmount(item);
          const isFailed = item.status === 'failed';
          const isPending = item.status === 'pending';

          return (
            <View style={styles.transactionCard}>
              <View style={styles.cardHeader}>
                {renderTransactionIcon(item)}
                <View style={styles.cardTitleCol}>
                  <Text style={[styles.txTitle, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                    {item.title}
                  </Text>
                  <Text style={[styles.txTimestamp, { fontSize: scaleFont(11) }]} numberOfLines={1}>
                    {formatTimestamp(item.createdAt)}
                  </Text>
                </View>
                <View style={styles.cardAmountCol}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[
                      styles.txAmount,
                      {
                        fontSize: scaleFont(15),
                        color: isFailed ? '#991B1B' : isCredit ? '#2E7D32' : '#C62828',
                      },
                    ]}
                  >
                    {isCredit ? `+₹${displayAmount}` : `₹${displayAmount}`}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: isFailed ? '#FEE2E2' : isPending ? '#FFF3E0' : '#E8F5E9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          fontSize: scaleFont(9.5),
                          color: isFailed ? '#B91C1C' : isPending ? '#E65100' : '#2E7D32',
                        },
                      ]}
                    >
                      {item.gatewayStatus || (isFailed ? pt.statusFailed : isPending ? pt.statusPending : pt.statusPaid)}
                    </Text>
                  </View>
                </View>
              </View>

              {item.description ? (
                <Text style={[styles.txDescription, { fontSize: scaleFont(12) }]} numberOfLines={2} ellipsizeMode="tail">
                  {item.description}
                </Text>
              ) : null}

              <View style={styles.cardFooter}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleCopyTxId(item.transactionId)}
                  style={styles.txIdBadge}
                >
                  <Ionicons name="copy-outline" size={scaleWidth(11)} color="#8E8E93" style={{ marginRight: 4 }} />
                  <Text style={[styles.txIdText, { fontSize: scaleFont(10.5) }]} numberOfLines={1} ellipsizeMode="middle">
                    {isCopied ? 'Copied!' : formatShortTxId(item.transactionId)}
                  </Text>
                </TouchableOpacity>

                {isPending && (item.paymentOrderId || item.transactionId.startsWith('CF') || item.transactionId.startsWith('RUD_')) ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleVerifyGatewayOrder(item.paymentOrderId || item.transactionId)}
                    style={{
                      paddingHorizontal: scaleWidth(8),
                      paddingVertical: scaleHeight(3),
                      borderRadius: scaleWidth(6),
                      backgroundColor: '#FFF5EB',
                      borderWidth: 1,
                      borderColor: '#D99426',
                    }}
                  >
                    <Text style={{ fontSize: scaleFont(10), fontWeight: '700', color: '#8B5A00' }}>
                      {verifyingOrderId === (item.paymentOrderId || item.transactionId) ? '...' : pt.verifyGatewayBtn}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text
                    style={[styles.balanceAfterText, { fontSize: scaleFont(11) }]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    Balance: ₹{Number(item.balanceAfter ?? 0).toLocaleString('en-IN')}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="receipt-outline" size={scaleWidth(40)} color="#D4AF37" />
            </View>
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(16) }]}>
              {strings.noTransactions || 'No Records Found'}
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(12.5) }]}>
              {searchQuery.trim()
                ? `No transactions matching "${searchQuery}". Try a different filter.`
                : 'No transaction activity in this category yet. Recharges, consultations, and dakshina will be recorded here.'}
            </Text>
            {!isAstrologer && onNavigateRecharge && (
              <TouchableOpacity
                onPress={onNavigateRecharge}
                activeOpacity={0.85}
                style={styles.emptyActionBtn}
              >
                <Text style={[styles.emptyActionBtnText, { fontSize: scaleFont(13) }]}>
                  Recharge Devotee Wallet
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE4',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  headerSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 1,
  },
  headerRightAction: {
    padding: 6,
  },
  listContent: {
    paddingTop: 14,
  },
  summaryCard: {
    backgroundColor: '#800000',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: typography.sansRegular,
    color: '#FDE68A',
  },
  summaryBalance: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 2,
  },
  rechargeCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  rechargeCtaText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 12,
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  metricLabel: {
    fontFamily: typography.sansRegular,
    color: '#FFFFFF',
    opacity: 0.9,
    marginRight: 4,
  },
  metricValue: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
    padding: 0,
  },
  filterTabsRow: {
    flexDirection: 'row',
    backgroundColor: '#F0ECE4',
    borderRadius: 10,
    padding: 3,
    marginBottom: 10,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 8,
  },
  filterTabActive: {
    backgroundColor: '#800000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  filterTabText: {
    fontFamily: typography.sansBold,
    color: '#666666',
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  categoryPillsContainer: {
    paddingVertical: 4,
    gap: 8,
    marginBottom: 10,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginRight: 6,
  },
  categoryPillActive: {
    backgroundColor: '#D4AF37',
    borderColor: '#D4AF37',
  },
  categoryPillText: {
    fontFamily: typography.sansRegular,
    color: '#555555',
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  dateFilterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  datePill: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 6,
    backgroundColor: '#F4EFE6',
  },
  datePillActive: {
    backgroundColor: '#1C1C1E',
  },
  datePillText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
  },
  datePillTextActive: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  recordsCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  recordsCountText: {
    fontFamily: typography.sansBold,
    color: '#8E8E93',
    fontWeight: '600',
  },
  transactionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#EFEAE0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardTitleCol: {
    flex: 1,
    flexShrink: 1,
    marginRight: 10,
  },
  txTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  txTimestamp: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 2,
  },
  cardAmountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    maxWidth: '40%',
  },
  txAmount: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginTop: 3,
  },
  statusText: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  txDescription: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    marginTop: 8,
    lineHeight: 17,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F5F1EB',
  },
  txIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F4EE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 1,
    maxWidth: '48%',
    marginRight: 8,
  },
  txIdText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
  },
  balanceAfterText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    flex: 1,
    textAlign: 'right',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF9E6',
    borderWidth: 1.5,
    borderColor: '#F3E5AB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  emptyActionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 24,
  },
  emptyActionBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default TransactionHistoryScreen;
