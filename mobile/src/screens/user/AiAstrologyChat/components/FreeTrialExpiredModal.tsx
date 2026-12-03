import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { AiFeatureTranslation } from '../../../../i18n/aiFeatureTranslations';

interface FreeTrialExpiredModalProps {
  visible: boolean;
  ratePerMin: number;
  walletBalance: number;
  onPayAndContinue: () => void;
  onEndChat: () => void;
  onClose: () => void;
  strings: TranslationDictionary;
  aiStrings: AiFeatureTranslation;
}

export default function FreeTrialExpiredModal({
  visible,
  ratePerMin = 15,
  walletBalance = 0,
  onPayAndContinue,
  onEndChat,
  onClose,
  strings,
  aiStrings,
}: FreeTrialExpiredModalProps): React.JSX.Element {
  const { scaleFont } = useResponsive();
  const rateDisplay = ratePerMin > 0 ? `₹ ${ratePerMin}${aiStrings.perMinShort}` : 'FREE';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              {/* Drag Handle */}
              <View style={styles.dragHandle} />

              {/* Illustration + Header Block */}
              <View style={styles.headerBlock}>
                {/* Golden Clock Icon Badge */}
                <View style={styles.clockIllustration}>
                  <Ionicons name="timer-outline" size={scaleFont(36)} color="#D99426" />
                </View>

                {/* Title & Explanation */}
                <View style={styles.headerTextCol}>
                  <Text style={[styles.title, { fontSize: scaleFont(17.5) }]}>
                    {strings.freeTwoMinutesOver}
                  </Text>
                  <Text style={[styles.subtitle, { fontSize: scaleFont(11.5) }]}>
                    {aiStrings.startPaidPromptSub}
                  </Text>
                </View>
              </View>

              {/* Session Rate & Wallet Balance Box */}
              <View style={styles.priceBox}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.unlockLabel, { fontSize: scaleFont(13) }]}>
                    {aiStrings.perMinRateLabel}
                  </Text>
                  <Text style={[styles.walletSub, { fontSize: scaleFont(11) }]}>
                    {`Wallet: ₹${walletBalance}`}
                  </Text>
                </View>
                <Text style={[styles.priceAmount, { fontSize: scaleFont(17) }]}>
                  {rateDisplay}
                </Text>
              </View>

              {/* Secure Payment Note */}
              <View style={styles.secureRow}>
                <Ionicons name="shield-checkmark-outline" size={scaleFont(13)} color="#6E6E73" />
                <Text style={[styles.secureText, { fontSize: scaleFont(11) }]}>
                  {strings.securePayment}
                </Text>
              </View>

              {/* Confirm & Start Timer Button */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={onPayAndContinue}
                style={styles.payBtn}
              >
                <Ionicons name="play-circle-outline" size={scaleFont(17)} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={[styles.payBtnText, { fontSize: scaleFont(14) }]}>
                  {aiStrings.confirmStartTimerBtn}
                </Text>
              </TouchableOpacity>

              {/* End Chat Button */}
              <TouchableOpacity activeOpacity={0.7} onPress={onEndChat} style={styles.endChatBtn}>
                <Text style={[styles.endChatText, { fontSize: scaleFont(13) }]}>
                  {strings.endChat}
                </Text>
              </TouchableOpacity>

              {/* Footnote */}
              <Text style={[styles.footnote, { fontSize: scaleFont(10.5) }]}>
                {strings.messagesStaySaved}
              </Text>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D1D6',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  clockIllustration: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF8E6',
    borderWidth: 2,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 3,
    lineHeight: 16,
  },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8F4',
    borderWidth: 1,
    borderColor: '#F8D8CC',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  unlockLabel: {
    fontFamily: typography.sansMedium,
    color: '#4A3B32',
  },
  walletSub: {
    fontFamily: typography.sansRegular,
    color: '#7E6B65',
    marginTop: 2,
  },
  priceAmount: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  secureText: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginLeft: 4,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingVertical: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  payBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  endChatBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  endChatText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  footnote: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 2,
  },
});
