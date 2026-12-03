import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { AiFeatureTranslation } from '../../../../i18n/aiFeatureTranslations';

interface ScanProgressCardProps {
  progress: number;
  isScanning: boolean;
  hasResult?: boolean;
  onCaptureCameraPress: () => void;
  onUploadPhotoPress: () => void;
  strings: TranslationDictionary;
  aiStrings: AiFeatureTranslation;
}

export default function ScanProgressCard({
  progress,
  isScanning,
  hasResult = false,
  onCaptureCameraPress,
  onUploadPhotoPress,
  strings,
  aiStrings,
}: ScanProgressCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  const heartDone = progress >= 45 || hasResult;
  const headDone = progress >= 75 || hasResult;
  const lifeDone = progress >= 100 || hasResult;

  return (
    <View style={[styles.container, { marginVertical: scaleHeight(4) }]}>
      {(isScanning || hasResult) && (
        <View
          style={[
            styles.statusCard,
            {
              borderRadius: scaleWidth(14),
              padding: scaleWidth(14),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          <View style={styles.topStatusRow}>
            <Text
              numberOfLines={1}
              style={[styles.scanTitle, { fontSize: scaleFont(15.5), flex: 1, marginRight: scaleWidth(8) }]}
            >
              {isScanning ? aiStrings.analyzingPalm : aiStrings.analysisComplete}
            </Text>
            <Text style={[styles.percentText, { fontSize: scaleFont(17) }]}>
              {progress}%
            </Text>
          </View>

          <View
            style={[
              styles.progressTrack,
              {
                height: scaleHeight(7),
                borderRadius: scaleWidth(4),
                marginVertical: scaleHeight(10),
              },
            ]}
          >
            <View style={[styles.progressBar, { width: `${progress}%`, borderRadius: scaleWidth(4) }]} />
          </View>

          <View style={styles.detectionRow}>
            {[
              { key: 'heart', icon: 'heart-outline' as const, label: strings.heartLine, done: heartDone },
              { key: 'head', icon: 'bulb-outline' as const, label: strings.headLine, done: headDone },
              { key: 'life', icon: 'leaf-outline' as const, label: strings.lifeLine, done: lifeDone },
            ].map((item, idx) => (
              <React.Fragment key={item.key}>
                {idx > 0 && <View style={[styles.separator, { height: scaleHeight(16), marginHorizontal: scaleWidth(4) }]} />}
                <View style={[styles.lineItem, { flex: 1, justifyContent: 'center' }]}>
                  <Ionicons name={item.icon} size={scaleFont(13)} color="#8B4513" style={{ marginRight: scaleWidth(3) }} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[styles.lineName, { fontSize: scaleFont(11), flexShrink: 1 }]}
                  >
                    {item.label}
                  </Text>
                  <Ionicons
                    name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
                    size={scaleFont(13)}
                    color={item.done ? '#2E7D32' : '#9CA3AF'}
                    style={{ marginLeft: scaleWidth(3) }}
                  />
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>
      )}

      <View
        style={[
          styles.privacyBox,
          {
            borderRadius: scaleWidth(10),
            paddingVertical: scaleHeight(8),
            paddingHorizontal: scaleWidth(10),
            marginVertical: scaleHeight(8),
          },
        ]}
      >
        <Ionicons name="lock-closed-outline" size={scaleFont(15)} color="#8B5E3C" style={{ marginRight: scaleWidth(6) }} />
        <Text style={[styles.privacyText, { fontSize: scaleFont(11.5), flexShrink: 1 }]}>
          {strings.palmPrivate}
        </Text>
      </View>

      {isScanning ? (
        <View style={[styles.actionBtn, { paddingVertical: scaleHeight(13), borderRadius: scaleWidth(24) }]}>
          <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: scaleWidth(8) }} />
          <Text style={[styles.actionBtnText, { fontSize: scaleFont(14) }]}>
            {aiStrings.analyzingPalm}
          </Text>
        </View>
      ) : (
        <>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onCaptureCameraPress}
            style={[styles.actionBtn, { paddingVertical: scaleHeight(13), borderRadius: scaleWidth(24) }]}
          >
            <Ionicons name="camera" size={scaleFont(18)} color="#FFFFFF" style={{ marginRight: scaleWidth(8) }} />
            <Text style={[styles.actionBtnText, { fontSize: scaleFont(14.5) }]}>
              {aiStrings.takePalmPhoto}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onUploadPhotoPress}
            style={[
              styles.galleryBtn,
              { paddingVertical: scaleHeight(11), marginTop: scaleHeight(8), borderRadius: scaleWidth(24) },
            ]}
          >
            <Ionicons name="images-outline" size={scaleFont(17)} color={colors.primary} style={{ marginRight: scaleWidth(8) }} />
            <Text style={[styles.galleryBtnText, { fontSize: scaleFont(13.5) }]}>
              {aiStrings.chooseFromGallery}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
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
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
  progressTrack: {
    backgroundColor: '#F3EFE8',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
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
    backgroundColor: '#EBE5DA',
  },
  privacyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#F5E4CE',
  },
  privacyText: {
    fontFamily: typography.sansRegular,
    color: '#6B4E38',
    textAlign: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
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
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8F6',
    borderWidth: 1.2,
    borderColor: '#E9C5C8',
  },
  galleryBtnText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
});
