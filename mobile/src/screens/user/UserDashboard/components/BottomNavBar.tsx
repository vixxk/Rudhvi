import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from './LotusIcon';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

export interface TabItem {
  id: string;
  label: string;
  iconType: 'ionicons' | 'lotus';
  iconName?: keyof typeof Ionicons.glyphMap;
}

const TABS: TabItem[] = [
  { id: 'home', label: 'Home', iconType: 'ionicons', iconName: 'home' },
  { id: 'astrologer', label: 'Astrologer', iconType: 'ionicons', iconName: 'person-outline' },
  { id: 'puja', label: 'Puja', iconType: 'lotus' },
  { id: 'shop', label: 'Shop', iconType: 'ionicons', iconName: 'bag-handle-outline' },
  { id: 'profile', label: 'Profile', iconType: 'ionicons', iconName: 'person-outline' },
];

interface BottomNavBarProps {
  activeTab?: string;
  onTabPress?: (tabId: string) => void;
  bottomInset?: number;
}

export default function BottomNavBar({
  activeTab = 'home',
  onTabPress,
  bottomInset = 0,
}: BottomNavBarProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <View style={[styles.barContainer, { paddingBottom: Math.max(bottomInset, 8) }]}>
      {TABS.map((tab) => {
        const isAstrologerTab = tab.id === 'astrologer';
        const isActive =
          tab.id === activeTab ||
          (isAstrologerTab && (activeTab === 'astrologer' || activeTab === 'ai_astrologer'));
        const tintColor = isActive ? colors.primary : colors.inactiveTab;

        const isAiAstrologerScreen = activeTab === 'ai_astrologer';
        const displayLabel = isAstrologerTab && isAiAstrologerScreen ? 'AI Astrologer' : tab.label;

        let iconName: keyof typeof Ionicons.glyphMap = tab.iconName || 'ellipse';
        if (isAstrologerTab) {
          iconName = isAiAstrologerScreen
            ? (isActive ? 'sparkles' : 'sparkles-outline')
            : (isActive ? 'person' : 'person-outline');
        } else if (tab.id === 'home') {
          iconName = isActive ? 'home' : 'home-outline';
        } else if (tab.id === 'shop') {
          iconName = isActive ? 'bag-handle' : 'bag-handle-outline';
        } else if (tab.id === 'profile') {
          iconName = isActive ? 'person' : 'person-outline';
        }

        return (
          <TouchableOpacity
            key={tab.id}
            activeOpacity={0.75}
            onPress={() => onTabPress && onTabPress(tab.id)}
            style={styles.tabButton}
          >
            <View style={styles.iconContainer}>
              {tab.iconType === 'lotus' ? (
                <LotusIcon size={scaleFont(30)} color={tintColor} />
              ) : (
                <Ionicons name={iconName} size={scaleFont(22)} color={tintColor} />
              )}
            </View>

            <Text
              style={[
                styles.tabLabel,
                {
                  fontSize: scaleFont(10),
                  color: tintColor,
                  fontFamily: isActive ? typography.sansBold : typography.sansMedium,
                  fontWeight: isActive ? '700' : '500',
                  marginTop: 2,
                },
              ]}
            >
              {displayLabel}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0ECE8',
    paddingTop: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    letterSpacing: 0.1,
  },
});
