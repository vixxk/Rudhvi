import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchWalletPlans,
  fetchWalletBalance,
  rechargeWalletApi,
  deductWalletApi,
} from '../api/apiClient';
import { useAuth } from './AuthContext';

export interface WalletPlan {
  planId: string;
  amount: number;
  bonusAmount: number;
  bonusPercentage: number;
  totalCredit: number;
  title: string;
  subtitle: string;
  popularTag?: string;
  badgeColor?: string;
}

export interface WalletTransaction {
  transactionId: string;
  userId: string;
  type: 'credit' | 'debit';
  amount: number;
  bonusAmount?: number;
  balanceAfter: number;
  title: string;
  description: string;
  category: 'recharge' | 'puja' | 'consultation' | 'shop' | 'cashback';
  paymentMethod?: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface WalletContextType {
  balance: number;
  plans: WalletPlan[];
  transactions: WalletTransaction[];
  isLoading: boolean;
  recharge: (
    amount: number,
    bonusAmount: number,
    paymentMethod: string,
    planTitle?: string
  ) => Promise<{ success: boolean; newBalance: number; transactionId?: string; offline?: boolean }>;
  deduct: (
    amount: number,
    description: string,
    category: 'puja' | 'consultation' | 'shop'
  ) => Promise<boolean>;
  refreshBalance: () => Promise<void>;
}

const STORAGE_KEY_WALLET_BALANCE = '@rudhvi_wallet_balance';
const STORAGE_KEY_WALLET_TXS = '@rudhvi_wallet_transactions';

const DEFAULT_PLANS: WalletPlan[] = [
  { planId: 'plan_100', amount: 100, bonusAmount: 0, bonusPercentage: 0, totalCredit: 100, title: 'Starter Pack', subtitle: 'Quick 4 min astrological chat', popularTag: '', badgeColor: '#9E1B22' },
  { planId: 'plan_250', amount: 250, bonusAmount: 25, bonusPercentage: 10, totalCredit: 275, title: 'Devotional Pack', subtitle: 'Get ₹25 extra divine bonus', popularTag: 'POPULAR', badgeColor: '#D99426' },
  { planId: 'plan_500', amount: 500, bonusAmount: 100, bonusPercentage: 20, totalCredit: 600, title: 'Vedic Seeker', subtitle: 'Get ₹100 extra talktime credit', popularTag: 'RECOMMENDED', badgeColor: '#2E7D32' },
  { planId: 'plan_1000', amount: 1000, bonusAmount: 250, bonusPercentage: 25, totalCredit: 1250, title: 'Divine Fortune', subtitle: 'Get ₹250 extra (25% Bonus)', popularTag: 'BEST VALUE', badgeColor: '#7B1FA2' },
  { planId: 'plan_2500', amount: 2500, bonusAmount: 750, bonusPercentage: 30, totalCredit: 3250, title: 'Mahurat Special', subtitle: 'Get ₹750 extra (30% Bonus)', popularTag: 'SAVER', badgeColor: '#C2185B' },
  { planId: 'plan_5000', amount: 5000, bonusAmount: 2000, bonusPercentage: 40, totalCredit: 7000, title: 'VIP Celestial Club', subtitle: 'Get ₹2,000 extra (40% VIP Bonus)', popularTag: 'VIP CLUB', badgeColor: '#E65100' },
];

const WalletContext = createContext<WalletContextType>({
  balance: 0,
  plans: DEFAULT_PLANS,
  transactions: [],
  isLoading: false,
  recharge: async () => ({ success: false, newBalance: 0 }),
  deduct: async () => false,
  refreshBalance: async () => {},
});

export function WalletProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { user } = useAuth();
  const userId = user?.userId || 'default_user';

  const [balance, setBalance] = useState<number>(0);
  const [plans, setPlans] = useState<WalletPlan[]>(DEFAULT_PLANS);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Restore cached wallet data
  useEffect(() => {
    let isMounted = true;
    const loadCache = async () => {
      try {
        const [cachedBal, cachedTxs] = await Promise.all([
          AsyncStorage.getItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`),
          AsyncStorage.getItem(`${STORAGE_KEY_WALLET_TXS}_${userId}`),
        ]);
        if (isMounted) {
          if (cachedBal !== null) setBalance(Number(cachedBal) || 0);
          if (cachedTxs) setTransactions(JSON.parse(cachedTxs));
        }
      } catch (err) {
        console.warn('Failed loading cached wallet:', err);
      }
    };
    loadCache();
    return () => { isMounted = false; };
  }, [userId]);

  // Sync with live backend
  const refreshBalance = useCallback(async () => {
    try {
      setIsLoading(true);
      const [planRes, balRes] = await Promise.all([
        fetchWalletPlans().catch(() => null),
        fetchWalletBalance(userId).catch(() => null),
      ]);

      if (planRes?.data && Array.isArray(planRes.data) && planRes.data.length > 0) {
        setPlans(planRes.data);
      }

      if (balRes?.data) {
        const liveBal = Number(balRes.data.balance) || 0;
        setBalance(liveBal);
        await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(liveBal));

        if (Array.isArray(balRes.data.transactions)) {
          setTransactions(balRes.data.transactions);
          await AsyncStorage.setItem(
            `${STORAGE_KEY_WALLET_TXS}_${userId}`,
            JSON.stringify(balRes.data.transactions)
          );
        }
      }
    } catch (err) {
      console.warn('Wallet refresh failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const recharge = useCallback(
    async (
      amount: number,
      bonusAmount: number,
      paymentMethod: string,
      planTitle = 'Wallet Recharge'
    ): Promise<{ success: boolean; newBalance: number; transactionId?: string; offline?: boolean }> => {
      try {
        setIsLoading(true);
        const res = await rechargeWalletApi({
          userId,
          amount,
          bonusAmount,
          paymentMethod,
          planTitle,
        });

        if (res?.data) {
          const newBal = res.data.newBalance;
          setBalance(newBal);
          await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(newBal));

          const newTx: WalletTransaction = {
            transactionId: res.data.transactionId || `TXN_${Date.now()}`,
            userId,
            type: 'credit',
            amount: res.data.addedAmount || amount + bonusAmount,
            bonusAmount,
            balanceAfter: newBal,
            title: planTitle,
            description: `Recharge ₹${amount}${bonusAmount > 0 ? ` + Bonus ₹${bonusAmount}` : ''} via ${paymentMethod}`,
            category: 'recharge',
            paymentMethod,
            status: 'completed',
            createdAt: new Date().toISOString(),
          };

          setTransactions((prev) => {
            const updated = [newTx, ...prev];
            AsyncStorage.setItem(`${STORAGE_KEY_WALLET_TXS}_${userId}`, JSON.stringify(updated)).catch(() => {});
            return updated;
          });

          return { success: true, newBalance: newBal, transactionId: res.data.transactionId };
        }

        // Fallback local credit if offline
        const offlineAdded = amount + bonusAmount;
        const offlineNewBal = balance + offlineAdded;
        setBalance(offlineNewBal);
        await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(offlineNewBal));
        return { success: true, newBalance: offlineNewBal, transactionId: `TXN_${Date.now()}`, offline: true };
      } catch (err) {
        console.warn('Recharge error:', err);
        const offlineAdded = amount + bonusAmount;
        const offlineNewBal = balance + offlineAdded;
        setBalance(offlineNewBal);
        await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(offlineNewBal));
        return { success: true, newBalance: offlineNewBal, transactionId: `TXN_${Date.now()}`, offline: true };
      } finally {
        setIsLoading(false);
      }
    },
    [userId, balance]
  );

  const deduct = useCallback(
    async (
      amount: number,
      description: string,
      category: 'puja' | 'consultation' | 'shop'
    ): Promise<boolean> => {
      if (balance < amount) return false;
      try {
        const res = await deductWalletApi({ userId, amount, description, category });
        const newBal = res?.data?.newBalance ?? Math.max(0, balance - amount);
        setBalance(newBal);
        await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(newBal));

        const debitTx: WalletTransaction = {
          transactionId: res?.data?.transactionId || `TXN_${Date.now()}`,
          userId,
          type: 'debit',
          amount,
          balanceAfter: newBal,
          title: description,
          description: `Paid ₹${amount} for ${category}`,
          category,
          status: 'completed',
          createdAt: new Date().toISOString(),
        };

        setTransactions((prev) => {
          const updated = [debitTx, ...prev];
          AsyncStorage.setItem(`${STORAGE_KEY_WALLET_TXS}_${userId}`, JSON.stringify(updated)).catch(() => {});
          return updated;
        });

        return true;
      } catch {
        const newBal = Math.max(0, balance - amount);
        setBalance(newBal);
        await AsyncStorage.setItem(`${STORAGE_KEY_WALLET_BALANCE}_${userId}`, String(newBal));
        return true;
      }
    },
    [userId, balance]
  );

  return (
    <WalletContext.Provider
      value={{
        balance,
        plans,
        transactions,
        isLoading,
        recharge,
        deduct,
        refreshBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextType {
  return useContext(WalletContext);
}

