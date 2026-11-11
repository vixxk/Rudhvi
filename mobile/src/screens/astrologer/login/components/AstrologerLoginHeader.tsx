import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Modal,
  FlatList,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

const AVAILABLE_LANGUAGES: string[] = [
  'English',
  'हिन्दी (Hindi)',
  'বাংলা (Bengali)',
  'తెలుగు (Telugu)',
  'मराठी (Marathi)',
  'தமிழ் (Tamil)',
  'ગુજરાતી (Gujarati)',
  'ಕನ್ನಡ (Kannada)',
  'മലയാളം (Malayalam)',
  'ਪੰਜਾਬੀ (Punjabi)',
  'ଓଡ଼ିଆ (Odia)',
];

interface AstrologerLoginHeaderProps {
  strings: AstrologerPortalTranslationDictionary;
  onBack?: () => void;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export const AstrologerLoginHeader: React.FC<AstrologerLoginHeaderProps> = ({
  strings,
  onBack,
  currentLanguage = 'English',
  onLanguageChange,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const [langModalVisible, setLangModalVisible] = useState(false);

  const displayLangShort = currentLanguage.split(' ')[0] || currentLanguage;

  return (
    <>
      <View style={styles.container}>
        {/* Top Bar: Back | Brand | Language */}
        <View style={[styles.brandHeader, { paddingHorizontal: horizontalPadding }]}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={[styles.backButton, { width: scaleWidth(36), height: scaleWidth(36) }]}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="arrow-back" size={scaleFont(20)} color={colors.primary} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: scaleWidth(36) }} />
          )}

          <View style={styles.brandRow}>
            <Text style={[styles.sunIcon, { fontSize: scaleFont(22), marginRight: scaleWidth(6) }]}>🔆</Text>
            <Text style={[styles.brandText, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
          </View>

          {/* Language Selector Pill */}
          {onLanguageChange ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLangModalVisible(true)}
              style={[
                styles.langPill,
                {
                  height: scaleHeight(34),
                  paddingHorizontal: scaleWidth(10),
                  borderRadius: scaleHeight(17),
                },
              ]}
            >
              <Ionicons
                name="globe-outline"
                size={scaleFont(14)}
                color={colors.primary}
                style={styles.langIcon}
              />
              <Text
                style={[
                  styles.langPillText,
                  {
                    fontSize: scaleFont(12.5),
                    marginHorizontal: scaleWidth(5),
                  },
                ]}
                numberOfLines={1}
              >
                {displayLangShort}
              </Text>
              <Ionicons
                name="chevron-down"
                size={scaleFont(12)}
                color="#7A7269"
                style={styles.chevronIcon}
              />
            </TouchableOpacity>
          ) : (
            <View style={{ width: scaleWidth(36) }} />
          )}
        </View>

        {/* Hero Overline, Title & Subtitle */}
        <View style={[styles.textContainer, { paddingHorizontal: horizontalPadding, marginTop: scaleHeight(8) }]}>
          <View style={styles.overlineRow}>
            <View style={styles.ornamentLine} />
            <Text style={[styles.overlineText, { fontSize: scaleFont(11), marginHorizontal: scaleWidth(8) }]}>
              {strings.astrologerPartnerPortal}
            </Text>
            <View style={styles.ornamentLine} />
          </View>

          <Text style={[styles.welcomeTitle, { fontSize: scaleFont(28), marginVertical: scaleHeight(4) }]}>
            {strings.welcomeBack}
          </Text>

          <Text style={[styles.subtitleText, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(12) }]}>
            {strings.signInSubtitle}
          </Text>
        </View>

        {/* Hero Sacred Imagery */}
        <View style={[styles.heroImageWrapper, { height: scaleHeight(160) }]}>
          <Image
            source={require('../../../../../assets/astrologers/portal_hero.jpg')}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.bottomShadowGradient} />
        </View>
      </View>

      {/* Language Selection Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setLangModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { width: scaleWidth(290) }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]}>
                    Select Language / भाषा चुनें
                  </Text>
                  <TouchableOpacity
                    onPress={() => setLangModalVisible(false)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close" size={scaleFont(20)} color="#6B5E52" />
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={AVAILABLE_LANGUAGES}
                  keyExtractor={(item) => item}
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: scaleHeight(340) }}
                  renderItem={({ item }) => {
                    const isSelected =
                      currentLanguage === item ||
                      currentLanguage.toLowerCase().includes(item.toLowerCase().split(' ')[0]);

                    return (
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          if (onLanguageChange) {
                            onLanguageChange(item);
                          }
                          setLangModalVisible(false);
                        }}
                        style={[
                          styles.langOptionItem,
                          isSelected && styles.langOptionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.langOptionText,
                            { fontSize: scaleFont(14) },
                            isSelected && styles.langOptionTextSelected,
                          ]}
                        >
                          {item}
                        </Text>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={scaleFont(18)} color={colors.primary} />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
  },
  brandHeader: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(158, 27, 34, 0.06)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunIcon: {
    color: '#E07A00',
  },
  brandText: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.4)',
  },
  langIcon: {
    alignSelf: 'center',
  },
  langPillText: {
    fontFamily: typography.sansMedium,
    fontWeight: '600',
    color: colors.primary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chevronIcon: {
    alignSelf: 'center',
  },
  textContainer: {
    alignItems: 'center',
  },
  overlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  ornamentLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D4AF37',
    maxWidth: 40,
  },
  overlineText: {
    fontFamily: typography.sansMedium,
    color: '#D48806',
    fontWeight: '800',
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  welcomeTitle: {
    fontFamily: typography.serifBold,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  subtitleText: {
    fontFamily: typography.sansRegular,
    color: '#4B5563',
    textAlign: 'center',
    fontWeight: '500',
    includeFontPadding: false,
  },
  heroImageWrapper: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  bottomShadowGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 20, 16, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.3)',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EAE1',
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: '#2C221E',
    includeFontPadding: false,
  },
  langOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginVertical: 2,
  },
  langOptionSelected: {
    backgroundColor: 'rgba(158, 27, 34, 0.08)',
  },
  langOptionText: {
    fontFamily: typography.sansRegular,
    color: '#4A3E36',
    includeFontPadding: false,
  },
  langOptionTextSelected: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: colors.primary,
  },
});
