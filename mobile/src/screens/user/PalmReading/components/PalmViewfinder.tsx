import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface PalmViewfinderProps {
  imageUri?: string | null;
  statusBadge?: string;
  isScanning?: boolean;
  isComplete?: boolean;
  onPressCapture?: () => void;
  strings: TranslationDictionary;
}

export default function PalmViewfinder({
  imageUri,
  statusBadge,
  isScanning = false,
  isComplete = false,
  onPressCapture,
  strings,
}: PalmViewfinderProps): React.JSX.Element {
  const { scaleFont, scaleHeight, scaleWidth } = useResponsive();
  const viewfinderHeight = scaleHeight(270);
  const cornerSize = scaleWidth(26);
  const cornerOffset = scaleWidth(14);
  const cornerRadius = scaleWidth(6);

  return (
    <TouchableOpacity
      activeOpacity={onPressCapture ? 0.92 : 1}
      onPress={onPressCapture}
      disabled={!onPressCapture || isScanning}
      style={[
        styles.viewfinderContainer,
        {
          height: viewfinderHeight,
          borderRadius: scaleWidth(20),
          marginVertical: scaleHeight(6),
        },
      ]}
    >
      <Image
        source={
          imageUri
            ? { uri: imageUri }
            : require('../../../../../assets/palm/palm_scan.jpg')
        }
        style={styles.palmImage}
        resizeMode="cover"
      />

      {/* Corner Brackets */}
      <View
        style={[
          styles.corner,
          styles.cornerTL,
          {
            width: cornerSize,
            height: cornerSize,
            top: cornerOffset,
            left: cornerOffset,
            borderTopLeftRadius: cornerRadius,
          },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerTR,
          {
            width: cornerSize,
            height: cornerSize,
            top: cornerOffset,
            right: cornerOffset,
            borderTopRightRadius: cornerRadius,
          },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerBL,
          {
            width: cornerSize,
            height: cornerSize,
            bottom: cornerOffset,
            left: cornerOffset,
            borderBottomLeftRadius: cornerRadius,
          },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerBR,
          {
            width: cornerSize,
            height: cornerSize,
            bottom: cornerOffset,
            right: cornerOffset,
            borderBottomRightRadius: cornerRadius,
          },
        ]}
      />

      {/* Top Status Badge */}
      <View
        style={[
          styles.topBadge,
          {
            top: scaleHeight(14),
            borderRadius: scaleWidth(14),
            paddingHorizontal: scaleWidth(12),
            paddingVertical: scaleHeight(4.5),
            maxWidth: '82%',
          },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            {
              width: scaleWidth(7),
              height: scaleWidth(7),
              borderRadius: scaleWidth(3.5),
              marginRight: scaleWidth(6),
              backgroundColor: isComplete
                ? '#4ADE80'
                : isScanning
                ? '#FBBF24'
                : '#60A5FA',
            },
          ]}
        />
        <Text numberOfLines={1} style={[styles.topBadgeText, { fontSize: scaleFont(11) }]}>
          {statusBadge || (isComplete ? strings.palmDetected : strings.keepHandSteady)}
        </Text>
      </View>

      {/* Subtle SVG Alignment Overlay when awaiting photo */}
      {!imageUri && (
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 300 320">
          <G stroke="#FBBF24" strokeWidth="2" fill="none">
            <Path
              d="M 60 210 C 60 160, 70 145, 80 145 C 90 145, 95 160, 110 115 C 118 95, 130 95, 135 115 C 145 100, 160 100, 168 115 C 178 120, 195 125, 202 145 C 215 175, 225 190, 235 240 C 235 280, 180 300, 120 300 C 70 295, 60 250, 60 210 Z"
              stroke="#F59E0B"
              strokeWidth="2.2"
              opacity="0.75"
            />
            <Circle cx="80" cy="145" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <Circle cx="123" cy="105" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <Circle cx="153" cy="108" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <Circle cx="185" cy="130" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <Circle cx="218" cy="160" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <Circle cx="145" cy="225" r="14" stroke="#FDE047" strokeWidth="1.8" opacity="0.85" />
            <Path d="M 137 225 L 153 225 M 145 217 L 145 233" stroke="#FDE047" strokeWidth="2" />
          </G>
        </Svg>
      )}

      <View
        style={[
          styles.bottomBadge,
          {
            bottom: scaleHeight(14),
            borderRadius: scaleWidth(14),
            paddingHorizontal: scaleWidth(14),
            paddingVertical: scaleHeight(5),
            maxWidth: '82%',
          },
        ]}
      >
        <Text numberOfLines={1} style={[styles.bottomBadgeText, { fontSize: scaleFont(11) }]}>
          {strings.keepHandSteady}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  viewfinderContainer: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#120D0A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  palmImage: {
    width: '100%',
    height: '100%',
    opacity: 0.92,
  },
  corner: {
    position: 'absolute',
    borderColor: '#C62828',
    zIndex: 10,
  },
  cornerTL: {
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
  },
  cornerTR: {
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
  },
  cornerBL: {
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
  },
  cornerBR: {
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
  },
  topBadge: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28, 28, 30, 0.78)',
    zIndex: 10,
  },
  statusDot: {},
  topBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomBadge: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(28, 28, 30, 0.78)',
    zIndex: 10,
  },
  bottomBadgeText: {
    fontFamily: typography.sansMedium,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
