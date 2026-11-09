import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { getDynamicDateTabs } from '../rashifalData';

interface DateSelectorTabsProps {
  selectedTabKey: string;
  onSelectTab: (tabKey: string, offset: number) => void;
  strings?: {
    today?: string;
    tomorrow?: string;
  };
}

export const DateSelectorTabs: React.FC<DateSelectorTabsProps> = ({
  selectedTabKey,
  onSelectTab,
  strings,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const dateTabs = getDynamicDateTabs();

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding, marginVertical: scaleHeight(12) }]}>
      <View style={styles.tabsRow}>
        {dateTabs.map((tab, idx) => {
          const isSelected = tab.key === selectedTabKey;
          let displayLabel = tab.label;
          if (idx === 0 && strings?.today) displayLabel = strings.today;
          if (idx === 1 && strings?.tomorrow) displayLabel = strings.tomorrow;

          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.8}
              onPress={() => onSelectTab(tab.key, idx)}
              style={[
                styles.tabPill,
                {
                  height: scaleHeight(38),
                  paddingHorizontal: scaleWidth(14),
                  borderRadius: scaleWidth(10),
                },
                isSelected ? styles.tabPillActive : styles.tabPillInactive,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    fontSize: scaleFont(13),
                    color: isSelected ? '#FFFFFF' : '#334155',
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {displayLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabPill: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  tabPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  tabPillInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  tabText: {
    letterSpacing: 0.2,
  },
});

