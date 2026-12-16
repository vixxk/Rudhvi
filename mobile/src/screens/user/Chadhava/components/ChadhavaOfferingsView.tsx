import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { colors } from '../../../../theme/colors';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import {
  ChadhavaItemCartHandler,
  ChadhavaPlanInfo,
  ChadhavaSelectedCartItem,
} from '../types';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import RichTextRenderer, { stripRichText } from '../../common/RichTextRenderer';
import { typography } from '../../../../theme/typography';

interface ChadhavaPlanActionRowsProps {
  item: ChadhavaPlanInfo;
  selectedItems: ChadhavaSelectedCartItem[];
  currentLanguage?: string;
  compact?: boolean;
  onUpdateItem: ChadhavaItemCartHandler;
}

export const ChadhavaPlanActionRows: React.FC<ChadhavaPlanActionRowsProps> = ({
  item,
  selectedItems,
  currentLanguage = 'English',
  compact = false,
  onUpdateItem,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const getQty = (purchaseType: 'one_time' | 'subscription') =>
    selectedItems.find((i) => i.id === item.id && i.purchaseType === purchaseType)?.quantity || 0;

  const getBillingSuffix = (cycle?: string) => {
    switch (cycle) {
      case 'Weekly':
        return revStrings.billingWeekly;
      case 'Quarterly':
        return revStrings.billingQuarterly;
      case 'Yearly':
        return revStrings.billingYearly;
      default:
        return revStrings.billingMonthly;
    }
  };

  const oneTimeEnabled = item.oneTimeEnabled !== false;
  const oneTimePrice = Number(item.oneTimePrice ?? 0);
  const subEnabled = Boolean(item.subscriptionEnabled);
  const subPrice = Number(item.subscriptionPrice || 0);
  const cycleText = getBillingSuffix(item.billingCycle);
  const isClosed = Boolean(item.isBookingClosed);

  const subQty = getQty('subscription');
  const oneTimeQty = getQty('one_time');

  const renderStepper = (
    purchaseType: 'one_time' | 'subscription',
    qty: number,
    filled: boolean
  ) => (
    <View
      style={[
        styles.stepperContainer,
        {
          backgroundColor: filled ? colors.primary : '#FFF5F5',
          borderColor: colors.primary,
          borderRadius: scaleWidth(10),
          paddingVertical: scaleHeight(compact ? 3 : 4),
          paddingHorizontal: scaleWidth(6),
          minWidth: scaleWidth(compact ? 94 : 102),
        },
      ]}
    >
      <TouchableOpacity
        disabled={isClosed}
        onPress={() => onUpdateItem(item, purchaseType, -1)}
        style={[
          styles.stepBtn,
          {
            width: scaleWidth(compact ? 24 : 26),
            height: scaleWidth(compact ? 24 : 26),
            borderRadius: scaleWidth(7),
            backgroundColor: filled ? 'rgba(255,255,255,0.22)' : '#FDE8E8',
          },
        ]}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      >
        <Ionicons name="remove" size={scaleFont(14)} color={filled ? '#FFFFFF' : colors.primary} />
      </TouchableOpacity>

      <Text
        style={[
          styles.stepQtyText,
          { fontSize: scaleFont(compact ? 12.5 : 13.5), color: filled ? '#FFFFFF' : colors.primary },
        ]}
      >
        {qty}
      </Text>

      <TouchableOpacity
        disabled={isClosed}
        onPress={() => onUpdateItem(item, purchaseType, 1)}
        style={[
          styles.stepBtn,
          {
            width: scaleWidth(compact ? 24 : 26),
            height: scaleWidth(compact ? 24 : 26),
            borderRadius: scaleWidth(7),
            backgroundColor: filled ? 'rgba(255,255,255,0.22)' : '#FDE8E8',
          },
        ]}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      >
        <Ionicons name="add" size={scaleFont(14)} color={filled ? '#FFFFFF' : colors.primary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={{ gap: scaleHeight(compact ? 6 : 8) }}>
      {subEnabled && subPrice > 0 && (
        <View
          style={[
            styles.planOptionRow,
            subQty > 0 ? styles.planOptionRowSubActive : styles.planOptionRowSub,
            {
              borderRadius: scaleWidth(12),
              paddingHorizontal: scaleWidth(compact ? 10 : 11),
              paddingVertical: scaleHeight(compact ? 7.5 : 9),
            },
          ]}
        >
          <View style={{ flex: 1, paddingRight: scaleWidth(8) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="repeat" size={scaleFont(13)} color="#B45309" />
              <Text
                style={[
                  styles.planOptionTitle,
                  { fontSize: scaleFont(compact ? 12 : 12.8), marginLeft: scaleWidth(5) },
                ]}
              >
                {revStrings.firstChadhavaPrefix} ₹{subPrice.toLocaleString('en-IN')}
              </Text>
            </View>
            <Text
              style={[
                styles.planOptionSub,
                { fontSize: scaleFont(compact ? 10 : 10.5), lineHeight: scaleFont(13.5), marginTop: scaleHeight(1.5) },
              ]}
            >
              {revStrings.thenPrefix} ₹{subPrice.toLocaleString('en-IN')}/{cycleText} ·{' '}
              {revStrings.cancelAnytime}
            </Text>
          </View>

          {subQty > 0 ? (
            <TouchableOpacity
              disabled={isClosed}
              onPress={() => onUpdateItem(item, 'subscription', -1)}
              activeOpacity={0.86}
              accessibilityRole="button"
              accessibilityLabel={`${revStrings.removeBtn} ₹${subPrice.toLocaleString('en-IN')}`}
              style={[
                styles.primaryActionBtn,
                {
                  minWidth: scaleWidth(compact ? 94 : 102),
                  height: scaleHeight(compact ? 33 : 36),
                  borderRadius: scaleWidth(10),
                  paddingHorizontal: scaleWidth(10),
                  backgroundColor: '#15803D',
                },
              ]}
            >
              <Ionicons name="checkmark-circle" size={scaleFont(14)} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={[styles.primaryActionText, { fontSize: scaleFont(compact ? 11.5 : 12) }]}>
                ₹{subPrice.toLocaleString('en-IN')}
              </Text>
              <Ionicons name="close" size={scaleFont(13)} color="rgba(255,255,255,0.88)" style={{ marginLeft: 5 }} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              disabled={isClosed}
              onPress={() => onUpdateItem(item, 'subscription', 1)}
              activeOpacity={0.86}
              style={[
                styles.primaryActionBtn,
                isClosed && { backgroundColor: '#9CA3AF' },
                {
                  minWidth: scaleWidth(compact ? 86 : 94),
                  height: scaleHeight(compact ? 33 : 36),
                  borderRadius: scaleWidth(10),
                  paddingHorizontal: scaleWidth(11),
                },
              ]}
            >
              <Text style={[styles.primaryActionText, { fontSize: scaleFont(compact ? 12 : 12.5) }]}>
                ₹{subPrice.toLocaleString('en-IN')}
              </Text>
              <Ionicons name="add" size={scaleFont(14)} color="#FFFFFF" style={{ marginLeft: 3 }} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {oneTimeEnabled && (
        <View
          style={[
            styles.planOptionRow,
            oneTimeQty > 0 ? styles.planOptionRowOneTimeActive : styles.planOptionRowOneTime,
            {
              borderRadius: scaleWidth(12),
              paddingHorizontal: scaleWidth(compact ? 10 : 11),
              paddingVertical: scaleHeight(compact ? 7.5 : 9),
            },
          ]}
        >
          <View style={{ flex: 1, paddingRight: scaleWidth(8), flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="flower-outline" size={scaleFont(14)} color={colors.primary} />
            <Text
              style={[
                styles.planOptionTitle,
                { fontSize: scaleFont(compact ? 12 : 12.8), marginLeft: scaleWidth(5), color: '#292524' },
              ]}
            >
              {revStrings.oneTimeChadhavaPrefix}
            </Text>
          </View>

          {oneTimeQty > 0 ? (
            renderStepper('one_time', oneTimeQty, false)
          ) : (
            <TouchableOpacity
              disabled={isClosed}
              onPress={() => onUpdateItem(item, 'one_time', 1)}
              activeOpacity={0.84}
              style={[
                styles.outlineActionBtn,
                isClosed && { borderColor: '#CBD5E1', backgroundColor: '#F3F4F6' },
                {
                  minWidth: scaleWidth(compact ? 86 : 94),
                  height: scaleHeight(compact ? 33 : 36),
                  borderRadius: scaleWidth(10),
                  paddingHorizontal: scaleWidth(11),
                },
              ]}
            >
              <Text
                style={[
                  styles.outlineActionText,
                  isClosed && { color: '#9CA3AF' },
                  { fontSize: scaleFont(compact ? 12 : 12.5) },
                ]}
              >
                ₹{oneTimePrice.toLocaleString('en-IN')}
              </Text>
              <Ionicons
                name="add"
                size={scaleFont(14)}
                color={isClosed ? '#9CA3AF' : colors.primary}
                style={{ marginLeft: 3 }}
              />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

interface ChadhavaDirectOfferingSectionProps {
  currentLanguage?: string;
  chadhava: ChadhavaPlanInfo;
  descriptionHtml?: string;
  selectedItems: ChadhavaSelectedCartItem[];
  onUpdateItem: ChadhavaItemCartHandler;
}

export const ChadhavaOfferingSelectorSection: React.FC<ChadhavaDirectOfferingSectionProps> = ({
  currentLanguage = 'English',
  chadhava,
  descriptionHtml,
  selectedItems,
  onUpdateItem,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const badge = (chadhava.subscriptionBadge || '').trim();
  const descText = stripRichText(descriptionHtml || chadhava.shortDescription || chadhava.subtitle || '');
  const isSelected = selectedItems.some((i) => i.id === chadhava.id);

  return (
    <View style={{ marginTop: scaleHeight(18) }}>
      <View style={styles.sectionHeaderBlock}>
        <Text style={[styles.sectionEyebrow, { fontSize: scaleFont(10.5) }]}>
          {revStrings.chooseYourOfferingOverline}
        </Text>
        <Text style={[styles.sectionMainHeading, { fontSize: scaleFont(21), marginTop: scaleHeight(2) }]}>
          {revStrings.chooseYourChadhavaTitle}
        </Text>
        <Text
          style={[
            styles.multiPackageHint,
            { fontSize: scaleFont(12), lineHeight: scaleFont(17), marginTop: scaleHeight(4) },
          ]}
        >
          {revStrings.multiPackageHint}
        </Text>
      </View>

      {/* Current Chadhava Direct Selection Card (No Packages) */}
      <View
        style={[
          styles.offeringCard,
          isSelected && styles.offeringCardSelected,
          { borderRadius: scaleWidth(16), marginTop: scaleHeight(12) },
        ]}
      >
        {!!badge && (
          <View
            style={[
              styles.cornerRibbon,
              {
                borderTopLeftRadius: scaleWidth(14),
                borderBottomRightRadius: scaleWidth(10),
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(3),
              },
            ]}
          >
            <Text style={[styles.cornerRibbonText, { fontSize: scaleFont(10) }]}>{badge}</Text>
          </View>
        )}

        <View
          style={{
            paddingHorizontal: scaleWidth(14),
            paddingBottom: scaleHeight(14),
            paddingTop: badge ? scaleHeight(26) : scaleHeight(14),
          }}
        >
          <View style={styles.cardHeaderRow}>
            <RitualImage
              source={chadhava.image}
              style={{
                width: scaleWidth(76),
                height: scaleWidth(76),
                borderRadius: scaleWidth(12),
                backgroundColor: '#F5EFE6',
              }}
              resizeMode="stretch"
            />
            <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
              <Text style={[styles.packageTitle, { fontSize: scaleFont(16.5), lineHeight: scaleFont(21.5) }]}>
                {chadhava.title}
              </Text>
              {!!descText && (
                <View style={{ marginTop: scaleHeight(3) }}>
                  {descriptionHtml && stripRichText(descriptionHtml) ? (
                    <RichTextRenderer
                      content={descriptionHtml}
                      baseFontSize={scaleFont(12)}
                      color="#5A4A3A"
                      lineHeight={scaleFont(17)}
                    />
                  ) : (
                    <Text style={[styles.packageDescFallback, { fontSize: scaleFont(12), lineHeight: scaleFont(17) }]}>
                      {descText}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>

          <View style={[styles.cardDivider, { marginVertical: scaleHeight(12) }]} />

          <ChadhavaPlanActionRows
            item={chadhava}
            selectedItems={selectedItems}
            currentLanguage={currentLanguage}
            onUpdateItem={onUpdateItem}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionHeaderBlock: {
    alignItems: 'center',
  },
  sectionEyebrow: {
    fontFamily: typography.sansBold,
    color: '#D97706',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  sectionMainHeading: {
    fontFamily: typography.serifBold,
    color: '#800000',
    textAlign: 'center',
  },
  multiPackageHint: {
    fontFamily: typography.sansMedium,
    color: '#6B7280',
    textAlign: 'center',
  },
  offeringCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.3,
    borderColor: '#EAE0D0',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  offeringCardSelected: {
    borderColor: '#D99426',
    backgroundColor: '#FFFCF7',
  },
  cornerRibbon: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#D99426',
    zIndex: 2,
  },
  cornerRibbonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  packageTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
  },
  packageDescFallback: {
    fontFamily: typography.sansRegular,
    color: '#5A4A3A',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1E8DA',
    width: '100%',
  },
  planOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
  },
  planOptionRowSub: {
    backgroundColor: '#FFFBF2',
    borderColor: '#E8D5A8',
  },
  planOptionRowSubActive: {
    backgroundColor: '#FFF5F5',
    borderColor: colors.primary,
  },
  planOptionRowOneTime: {
    backgroundColor: '#FCFAF7',
    borderColor: '#EAE0D0',
  },
  planOptionRowOneTimeActive: {
    backgroundColor: '#FFF5F5',
    borderColor: colors.primary,
  },
  planOptionTitle: {
    fontFamily: typography.sansBold,
    color: '#800000',
    flexShrink: 1,
  },
  planOptionSub: {
    fontFamily: typography.sansMedium,
    color: '#6B7280',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  primaryActionText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
  },
  outlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    borderWidth: 1.3,
    borderColor: colors.primary,
  },
  outlineActionText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.3,
  },
  stepBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQtyText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    minWidth: 22,
    textAlign: 'center',
  },
});

export default ChadhavaOfferingSelectorSection;
