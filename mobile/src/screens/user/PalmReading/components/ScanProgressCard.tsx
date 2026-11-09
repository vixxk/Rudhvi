import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface ScanProgressCardProps {
  progress?: number; // 76
  onUploadPhotoPress?: () => void;
  strings: TranslationDictionary;
}

export default function ScanProgressCard({
  progress = 76,
  onUploadPhotoPress,
  strings,
}: ScanProgressCardProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <View style={styles.container}>
      {/* Scanning status and percentage */}
      <View style={styles.statusCard}>
        <View style={styles.topStatusRow}>
          <Text style={[styles.scanTitle, { fontSize: scaleFont(16.5) }]}>
            {strings.scanningYourPalm}
          </Text>
          <Text style={[styles.percentText, { fontSize: scaleFont(18) }]}>
            {progress}%
          </Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>

        {/* Line Detection Checklist */}
        <View style={styles.detectionRow}>
          {/* Heart Line */}
          <View style={styles.lineItem}>
            <Ionicons name="heart-outline" size={scaleFont(15)} color="#8B4513" style={{ marginRight: 4 }} />
            <Text style={[styles.lineName, { fontSize: scaleFont(11.5) }]}>
              {strings.heartLine}
            </Text>
            <Ionicons name="checkmark-circle" size={scaleFont(14)} color="#2E7D32" style={{ marginLeft: 4 }} />
          </View>

          <View style={styles.separator} />

          {/* Head Line */}
          <View style={styles.lineItem}>
            <Ionicons name="bulb-outline" size={scaleFont(15)} color="#8B4513" style={{ marginRight: 4 }} />
            <Text style={[styles.lineName, { fontSize: scaleFont(11.5) }]}>
              {strings.headLine}
            </Text>
            <Ionicons name="checkmark-circle" size={scaleFont(14)} color="#2E7D32" style={{ marginLeft: 4 }} />
          </View>

          <View style={styles.separator} />

          {/* Life Line */}
          <View style={styles.lineItem}>
            <Ionicons name="leaf-outline" size={scaleFont(15)} color="#8B4513" style={{ marginRight: 4 }} />
            <Text style={[styles.lineName, { fontSize: scaleFont(11.5) }]}>
              {strings.lifeLine}
            </Text>
            <Ionicons name="radio-button-off" size={scaleFont(14)} color="#C62828" style={{ marginLeft: 4 }} />
          </View>
        </View>
      </View>

      {/* Privacy Shield Box */}
      <View style={styles.privacyBox}>
        <Ionicons name="lock-closed-outline" size={scaleFont(15)} color="#8B5E3C" style={{ marginRight: 6 }} />
        <Text style={[styles.privacyText, { fontSize: scaleFont(11.5) }]}>
          {strings.palmPrivate}
        </Text>
      </View>

      {/* Scanning In Progress Button */}
      <View style={styles.actionBtn}>
        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={[styles.actionBtnText, { fontSize: scaleFont(14) }]}>
          {strings.scanningInProgress}
        </Text>
      </View>

      {/* Upload photo link */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onUploadPhotoPress}
        style={styles.uploadLink}
      >
        <Text style={[styles.uploadLinkText, { fontSize: scaleFont(12) }]}>
          {strings.uploadPhotoInstead}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    padding: 14,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  topStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scanTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
  },
  percentText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  progressTrack: {
    height: 7,
    backgroundColor: '#F3EFE8',
    borderRadius: 4,
    marginVertical: 10,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  detectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  lineItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lineName: {
    fontFamily: typography.sansMedium,
    color: '#333333',
  },
  separator: {
    width: 1,
    height: 16,
    backgroundColor: '#EBE5DA',
  },
  privacyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#F5E4CE',
    borderRadius: 10,
    paddingVertical: 7,
    marginVertical: 10,
  },
  privacyText: {
    fontFamily: typography.sansRegular,
    color: '#6B4E38',
  },
  actionBtn: {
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
  actionBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  uploadLink: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginTop: 2,
  },
  uploadLinkText: {
    fontFamily: typography.sansMedium,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
});
