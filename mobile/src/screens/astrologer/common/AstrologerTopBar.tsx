import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';

interface AstrologerTopBarProps {
  onBack?: () => void;
  onHelp?: () => void;
  onExit?: () => void;
  exitLabel?: string;
}

export const AstrologerTopBar: React.FC<AstrologerTopBarProps> = ({
  onBack,
  onExit,
  exitLabel = 'Exit',
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          style={[styles.actionBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[styles.backArrow, { fontSize: scaleFont(24) }]}>‹</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: scaleWidth(36) }} />
      )}

      <View style={styles.brandRow}>
        <Text style={[styles.sunIcon, { fontSize: scaleFont(22), marginRight: scaleWidth(6) }]}>🔆</Text>
        <Text style={[styles.brandTitle, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
      </View>

      {onExit ? (
        <TouchableOpacity
          onPress={onExit}
          style={[
            styles.exitBtn,
            {
              paddingHorizontal: scaleWidth(10),
              height: scaleHeight(32),
              borderRadius: scaleWidth(8),
            },
          ]}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name="close"
            size={scaleFont(15)}
            color="#800000"
            style={{ marginRight: scaleWidth(3) }}
          />
          <Text style={[styles.exitText, { fontSize: scaleFont(12.5) }]}>{exitLabel}</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: scaleWidth(36) }} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(180, 83, 9, 0.1)',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#800000',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sunIcon: {
    color: '#E65100',
  },
  brandTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  exitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDF2F2',
    borderWidth: 1,
    borderColor: 'rgba(128, 0, 0, 0.2)',
  },
  exitText: {
    color: '#800000',
    fontWeight: '600',
  },
});

export default AstrologerTopBar;
