import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useResponsive } from '../../../theme/useResponsive';

interface StickyFooterProps {
  onSaveDraft?: () => void;
  onSaveAndContinue: () => void;
  continueText?: string;
  isSavingDraft?: boolean;
  isLoading?: boolean;
  showRequiredNote?: boolean;
  requiredNoteText?: string;
  saveDraftText?: string;
}

export const StickyFooter: React.FC<StickyFooterProps> = ({
  onSaveDraft,
  onSaveAndContinue,
  continueText = 'Save & Continue →',
  isSavingDraft = false,
  isLoading = false,
  showRequiredNote = true,
  requiredNoteText = 'Required fields are marked *',
  saveDraftText = 'Save Draft',
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding, paddingBottom: scaleHeight(16) }]}>
      {/* Top note bar */}
      <View style={[styles.topRow, { marginBottom: scaleHeight(8) }]}>
        {showRequiredNote ? (
          <Text style={[styles.requiredNote, { fontSize: scaleFont(12) }]}>{requiredNoteText}</Text>
        ) : (
          <View />
        )}

        {onSaveDraft && (
          <TouchableOpacity onPress={onSaveDraft} disabled={isSavingDraft} activeOpacity={0.7}>
            <Text style={[styles.saveDraftText, { fontSize: scaleFont(13) }]}>
              {isSavingDraft ? 'Saving...' : saveDraftText}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Primary Action Button */}
      <TouchableOpacity
        style={[styles.continueButton, { height: scaleHeight(48), borderRadius: scaleWidth(8) }]}
        onPress={onSaveAndContinue}
        disabled={isLoading}
        activeOpacity={0.85}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={[styles.continueButtonText, { fontSize: scaleFont(15) }]}>{continueText}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requiredNote: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  saveDraftText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontWeight: '600',
    color: '#800000',
    textDecorationLine: 'underline',
  },
  continueButton: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default StickyFooter;
