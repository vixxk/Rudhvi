import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { getDynamicDateTabs } from '../rashifalData';

interface DateSelectorTabsProps {
  selectedTabKey: string;
  onSelectTab: (tabKey: string, offset: number) => void;
  strings?: {
    yesterday?: string;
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
    <View
      style={[
        styles.container,
        {
          paddingHorizontal: horizontalPadding,
          marginTop: scaleHeight(2),
          marginBottom: scaleHeight(10),
        },
      ]}
    >
      <View
        style={[
          styles.tabsTrack,
          {
            padding: scaleWidth(4),
            borderRadius: scaleWidth(12),
          },
        ]}
      >
        {dateTabs.map((tab) => {
          const isSelected = tab.key === selectedTabKey;
          let displayLabel = tab.label;
          if (tab.key === 'yesterday' && strings?.yesterday) displayLabel = strings.yesterday;
          if (tab.key === 'today' && strings?.today) displayLabel = strings.today;
          if (tab.key === 'tomorrow' && strings?.tomorrow) displayLabel = strings.tomorrow;

          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.85}
              onPress={() => onSelectTab(tab.key, tab.offset)}
              style={[
                styles.tabPill,
                {
                  flex: 1,
                  minHeight: scaleHeight(36),
                  paddingHorizontal: scaleWidth(8),
                  paddingVertical: scaleHeight(6),
                  borderRadius: scaleWidth(9),
                },
                isSelected && styles.tabPillActive,
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[
                  styles.tabText,
                  {
                    fontSize: scaleFont(12.5),
                    fontFamily: isSelected ? typography.sansBold : typography.sansSemiBold,
                    color: isSelected ? '#FFFFFF' : '#6E5A4F',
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
  tabsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EDE2',
    borderWidth: 1,
    borderColor: '#E8DFC8',
  },
  tabPill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: '#8B0D18',
    shadowColor: '#7A0E18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    letterSpacing: 0.2,
    textAlign: 'center',
  },
});

