import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { MobilePaymentMode, PaymentGatewayConfigResponse } from '../../api/apiClient';
import { getPaymentTranslation } from '../../i18n/paymentTranslations';

interface PaymentMethodSelectorProps {
  totalPayable: number;
  walletBalance: number;
  selectedMode: MobilePaymentMode;
  onSelectMode: (mode: MobilePaymentMode) => void;
  config?: Partial<PaymentGatewayConfigResponse> | null;
  currentLanguage?: string;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  totalPayable,
  walletBalance,
  selectedMode,
  onSelectMode,
  config,
  currentLanguage = 'English',
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const safePayable = Math.max(0, Number(totalPayable) || 0);
  const safeWallet = Math.max(0, Number(walletBalance) || 0);

  const cashfreeEnabled = config?.cashfreeEnabled !== false;
  const walletEnabled = config?.walletEnabled !== false;
  const hybridSplitEnabled = config?.hybridSplitEnabled !== false;

  const walletSufficient = safeWallet >= safePayable;
  const canSplit = safeWallet > 0 && safeWallet < safePayable && cashfreeEnabled && hybridSplitEnabled && walletEnabled;
  const splitGatewayAmt = Math.max(0, safePayable - safeWallet);

  if (safePayable <= 0) {
    return (
      <View style={[styles.container, { padding: scaleWidth(12), borderRadius: scaleWidth(14) }]}>
        <View style={styles.optionRow}>
          <Ionicons name="checkmark-circle" size={scaleFont(20)} color="#2E7D32" />
          <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
            <Text style={[styles.optionTitle, { fontSize: scaleFont(13.5), color: '#1B5E20' }]}>
              ₹0 — {pt.freeZeroOrderSub}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { padding: scaleWidth(12), borderRadius: scaleWidth(14), marginTop: scaleHeight(10) }]}>
      <View style={[styles.headerRow, { marginBottom: scaleHeight(8) }]}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(13.5) }]}>
          {pt.selectPaymentMethod}
        </Text>
        {config?.environment === 'sandbox' && (
          <View style={styles.badge}>
            <Text style={[styles.badgeText, { fontSize: scaleFont(9) }]}>{pt.sandboxModeBadge}</Text>
          </View>
        )}
      </View>

      {/* 1. Cashfree Online */}
      {cashfreeEnabled && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onSelectMode('cashfree_gateway')}
          style={[
            styles.optionCard,
            selectedMode === 'cashfree_gateway' && styles.optionCardActive,
            { padding: scaleWidth(11), borderRadius: scaleWidth(12), marginBottom: scaleHeight(8) },
          ]}
        >
          <View style={styles.optionRow}>
            <View style={[styles.radioOuter, selectedMode === 'cashfree_gateway' && styles.radioOuterActive]}>
              {selectedMode === 'cashfree_gateway' && <View style={styles.radioInner} />}
            </View>
            <Ionicons name="card-outline" size={scaleFont(19)} color="#9E1B22" style={{ marginLeft: scaleWidth(8) }} />
            <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
              <Text style={[styles.optionTitle, { fontSize: scaleFont(13) }]}>{pt.cashfreeOnline}</Text>
              <Text style={[styles.optionSub, { fontSize: scaleFont(11) }]}>{pt.cashfreeOnlineSub}</Text>
            </View>
            <Text style={[styles.amountTag, { fontSize: scaleFont(13) }]}>
              ₹{safePayable.toLocaleString('en-IN')}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* 2. Rudhvi Wallet */}
      {walletEnabled && (
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={!walletSufficient}
          onPress={() => walletSufficient && onSelectMode('wallet')}
          style={[
            styles.optionCard,
            selectedMode === 'wallet' && styles.optionCardActive,
            !walletSufficient && styles.optionCardDisabled,
            { padding: scaleWidth(11), borderRadius: scaleWidth(12), marginBottom: canSplit ? scaleHeight(8) : 0 },
          ]}
        >
          <View style={styles.optionRow}>
            <View style={[styles.radioOuter, selectedMode === 'wallet' && styles.radioOuterActive]}>
              {selectedMode === 'wallet' && <View style={styles.radioInner} />}
            </View>
            <Ionicons name="wallet-outline" size={scaleFont(19)} color="#800000" style={{ marginLeft: scaleWidth(8) }} />
            <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
              <Text style={[styles.optionTitle, { fontSize: scaleFont(13) }]}>
                {pt.rudhviWallet} ({pt.rudhviWalletBalance}: ₹{safeWallet.toLocaleString('en-IN')})
              </Text>
              {!walletSufficient && (
                <Text style={[styles.insufficientText, { fontSize: scaleFont(11) }]}>
                  {pt.insufficientBalance}
                </Text>
              )}
            </View>
            {walletSufficient && (
              <Text style={[styles.amountTag, { fontSize: scaleFont(13) }]}>
                ₹{safePayable.toLocaleString('en-IN')}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      )}

      {/* 3. Hybrid Split (Wallet + Cashfree) */}
      {canSplit && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onSelectMode('wallet_plus_cashfree')}
          style={[
            styles.optionCard,
            selectedMode === 'wallet_plus_cashfree' && styles.optionCardActive,
            { padding: scaleWidth(11), borderRadius: scaleWidth(12) },
          ]}
        >
          <View style={styles.optionRow}>
            <View style={[styles.radioOuter, selectedMode === 'wallet_plus_cashfree' && styles.radioOuterActive]}>
              {selectedMode === 'wallet_plus_cashfree' && <View style={styles.radioInner} />}
            </View>
            <Ionicons name="git-compare-outline" size={scaleFont(19)} color="#B45309" style={{ marginLeft: scaleWidth(8) }} />
            <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
              <Text style={[styles.optionTitle, { fontSize: scaleFont(13) }]}>{pt.splitWalletCashfree}</Text>
              <Text style={[styles.optionSub, { fontSize: scaleFont(11) }]}>
                {pt.walletPortion}: ₹{safeWallet.toLocaleString('en-IN')} + {pt.cashfreePortion}: ₹{splitGatewayAmt.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FCFAF7',
    borderWidth: 1,
    borderColor: '#EADCCF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#2E1A1A',
  },
  badge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontWeight: '700',
    color: '#B45309',
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EADCCF',
  },
  optionCardActive: {
    borderColor: '#9E1B22',
    backgroundColor: '#FFF7F5',
  },
  optionCardDisabled: {
    opacity: 0.55,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#B59E9E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: '#9E1B22',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#9E1B22',
  },
  optionTitle: {
    fontWeight: '700',
    color: '#2E1A1A',
  },
  optionSub: {
    color: '#6E5A5A',
    marginTop: 2,
  },
  insufficientText: {
    color: '#C62828',
    marginTop: 2,
    fontWeight: '600',
  },
  amountTag: {
    fontWeight: '800',
    color: '#800000',
    marginLeft: 6,
  },
});

export default PaymentMethodSelector;

