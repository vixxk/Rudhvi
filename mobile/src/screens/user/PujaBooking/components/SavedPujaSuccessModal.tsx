import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

export interface SavedPujaSuccessModalProps {
  visible: boolean;
  onClose: () => void;
  onViewSaved: () => void;
  pujaTitle?: string;
  isRemoved?: boolean;
  currentLanguage?: string;
}

export default function SavedPujaSuccessModal({
  visible,
  onClose,
  onViewSaved,
  pujaTitle = 'Sacred Offering',
  isRemoved = false,
  currentLanguage = 'English',
}: SavedPujaSuccessModalProps): React.JSX.Element {
  const { scaleWidth, scaleHeight, scaleFont, width } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const dialogWidth = Math.min(width - scaleWidth(40), 380);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.card, { width: dialogWidth, borderRadius: scaleWidth(20), padding: scaleWidth(22) }]}>
              {/* Icon Circle */}
              <View style={[styles.iconRing, { width: scaleWidth(60), height: scaleWidth(60), borderRadius: scaleWidth(30) }]}>
                <Ionicons
                  name={isRemoved ? 'heart-outline' : 'heart'}
                  size={scaleFont(28)}
                  color={isRemoved ? '#64748B' : '#E11D48'}
                />
              </View>

              {/* Title */}
              <Text style={[styles.title, { fontSize: scaleFont(19), marginTop: scaleHeight(12) }]}>
                {isRemoved ? revStrings.removedFromWishlistTitle : revStrings.addedToWishlistTitle}
              </Text>

              {/* Subtitle */}
              <Text style={[styles.subtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
                &ldquo;{pujaTitle}&rdquo;{' '}
                {isRemoved ? revStrings.removedFromWishlistBody : revStrings.addedToWishlistBody}
              </Text>

              {/* Buttons */}
              <View style={[styles.buttonsRow, { marginTop: scaleHeight(20) }]}>
                <TouchableOpacity
                  style={[styles.outlineBtn, { height: scaleHeight(42), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) }]}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.outlineBtnText, { fontSize: scaleFont(13) }]}>
                    Continue
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryBtn, { height: scaleHeight(42), borderRadius: scaleWidth(10) }]}
                  onPress={onViewSaved}
                  activeOpacity={0.88}
                >
                  <Ionicons name="heart" size={scaleFont(15)} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={[styles.primaryBtnText, { fontSize: scaleFont(13) }]}>
                    {revStrings.viewWishlistBtn}
                  </Text>
                </TouchableOpacity>
              </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  iconRing: {
    backgroundColor: '#FFF1F2',
    borderWidth: 2,
    borderColor: '#FECDD3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    textAlign: 'center',
  },
  subtitle: {
    color: '#555E6D',
    textAlign: 'center',
    lineHeight: 18,
  },
  buttonsRow: {
    flexDirection: 'row',
    width: '100%',
  },
  outlineBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  outlineBtnText: {
    color: '#475569',
    fontWeight: '600',
  },
  primaryBtn: {
    flex: 1.4,
    backgroundColor: '#8B0D18',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

