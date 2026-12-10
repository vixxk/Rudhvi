import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { RevisionTranslationDictionary } from '../../../../i18n/revisionTranslations';

interface ChadhavaStageRibbonProps {
  currentStage: 'sankalp' | 'confirm';
  revStrings: RevisionTranslationDictionary;
  onSelectStage?: (stage: 'offerings' | 'sankalp') => void;
}

export const ChadhavaStageRibbon: React.FC<ChadhavaStageRibbonProps> = ({
  currentStage,
  revStrings,
  onSelectStage,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  const stages: Array<{
    key: 'offerings' | 'sankalp' | 'confirm';
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: 'offerings', label: revStrings.chadhavaOfferingsStepLabel, icon: 'flower-outline' },
    { key: 'sankalp', label: revStrings.chadhavaSankalpStepLabel, icon: 'person-outline' },
    { key: 'confirm', label: revStrings.chadhavaOfferStepLabel, icon: 'flower-outline' },
  ];

  const activeIdx = currentStage === 'confirm' ? 2 : 1;

  return (
    <View style={[styles.row, { gap: scaleWidth(6), marginBottom: scaleHeight(14) }]}>
      {stages.map((st, idx) => {
        const isDone = idx < activeIdx;
        const isCurrent = idx === activeIdx;
        const canTap = isDone && Boolean(onSelectStage) && (st.key === 'offerings' || st.key === 'sankalp');

        return (
          <React.Fragment key={st.key}>
            <TouchableOpacity
              disabled={!canTap}
              activeOpacity={0.75}
              onPress={() => {
                if (st.key === 'offerings' || st.key === 'sankalp') {
                  onSelectStage?.(st.key);
                }
              }}
              style={[
                styles.pill,
                {
                  paddingHorizontal: scaleWidth(9),
                  paddingVertical: scaleHeight(6),
                  borderRadius: scaleWidth(16),
                },
                isCurrent && styles.pillActive,
                isDone && styles.pillDone,
              ]}
            >
              <Ionicons
                name={isDone ? 'checkmark-circle' : st.icon}
                size={scaleFont(13)}
                color={isCurrent ? '#FFFFFF' : isDone ? '#800000' : '#9CA3AF'}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.pillText,
                  { fontSize: scaleFont(11), marginLeft: scaleWidth(4) },
                  isCurrent && styles.pillTextActive,
                  isDone && styles.pillTextDone,
                ]}
              >
                {st.label}
              </Text>
            </TouchableOpacity>
            {idx < stages.length - 1 && (
              <View style={[styles.connector, isDone && styles.connectorDone]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D0',
    flexShrink: 1,
  },
  pillActive: {
    backgroundColor: '#8B0D18',
    borderColor: '#8B0D18',
  },
  pillDone: {
    backgroundColor: '#FAF5EA',
    borderColor: '#E8DCB8',
  },
  pillText: {
    fontWeight: '600',
    color: '#9CA3AF',
    flexShrink: 1,
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pillTextDone: {
    color: '#800000',
    fontWeight: '700',
  },
  connector: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#EAE0D0',
    minWidth: 6,
  },
  connectorDone: {
    backgroundColor: '#D99426',
  },
});

