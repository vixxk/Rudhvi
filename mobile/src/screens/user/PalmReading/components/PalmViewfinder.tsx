import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface PalmViewfinderProps {
  isDetected?: boolean;
  strings: TranslationDictionary;
}

export default function PalmViewfinder({
  isDetected = true,
  strings,
}: PalmViewfinderProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <View style={styles.viewfinderContainer}>
      {/* Palm Background Image */}
      <Image
        source={require('../../../../../assets/palm/palm_scan.jpg')}
        style={styles.palmImage}
        resizeMode="cover"
      />

      {/* Camera Viewfinder Corner Brackets */}
      <View style={[styles.corner, styles.cornerTL]} />
      <View style={[styles.corner, styles.cornerTR]} />
      <View style={[styles.corner, styles.cornerBL]} />
      <View style={[styles.corner, styles.cornerBR]} />

      {/* Top Palm Detected Badge */}
      <View style={styles.topBadge}>
        <View style={styles.greenDot} />
        <Text style={[styles.topBadgeText, { fontSize: scaleFont(11) }]}>
          {strings.palmDetected}
        </Text>
      </View>

      {/* SVG Glowing Line Tracings & Hand Contour */}
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 300 320">
        <G stroke="#FBBF24" strokeWidth="2" fill="none">
          {/* Hand contour glowing outline */}
          <Path
            d="M 60 210 C 60 160, 70 145, 80 145 C 90 145, 95 160, 110 115 C 118 95, 130 95, 135 115 C 145 100, 160 100, 168 115 C 178 120, 195 125, 202 145 C 215 175, 225 190, 235 240 C 235 280, 180 300, 120 300 C 70 295, 60 250, 60 210 Z"
            stroke="#F59E0B"
            strokeWidth="2.2"
            opacity="0.85"
          />

          {/* Fingertip glowing dots */}
          <Circle cx="80" cy="145" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <Circle cx="123" cy="105" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <Circle cx="153" cy="108" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <Circle cx="185" cy="130" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <Circle cx="218" cy="160" r="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />

          {/* Heart Line (top curve) */}
          <Path
            d="M 95 200 Q 150 205 205 185"
            stroke="#FBBF24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Head Line (middle curve) */}
          <Path
            d="M 95 215 Q 145 225 195 215"
            stroke="#FDE047"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Life Line (arching down toward wrist) */}
          <Path
            d="M 95 210 Q 115 255 145 285"
            stroke="#FBBF24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Center Crosshair Target (+) */}
          <Circle cx="145" cy="225" r="14" stroke="#FDE047" strokeWidth="1.8" opacity="0.9" />
          <Path d="M 137 225 L 153 225 M 145 217 L 145 233" stroke="#FDE047" strokeWidth="2" />
        </G>
      </Svg>

      {/* Bottom Steady Hand Badge */}
      <View style={styles.bottomBadge}>
        <Text style={[styles.bottomBadgeText, { fontSize: scaleFont(11) }]}>
          {strings.keepHandSteady}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewfinderContainer: {
    height: 310,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  palmImage: {
    width: '100%',
    height: '100%',
    opacity: 0.9,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#C62828',
    zIndex: 10,
  },
  cornerTL: {
    top: 14,
    left: 14,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 14,
    right: 14,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 14,
    left: 14,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 14,
    right: 14,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 6,
  },
  topBadge: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28, 28, 30, 0.75)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4.5,
    zIndex: 10,
  },
  greenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4ADE80',
    marginRight: 6,
  },
  topBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomBadge: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: 'rgba(28, 28, 30, 0.75)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 5,
    zIndex: 10,
  },
  bottomBadgeText: {
    fontFamily: typography.sansMedium,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
