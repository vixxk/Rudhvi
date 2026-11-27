import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { uploadMediaFile } from '../../../../api/apiClient';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import VedicPopupModal from '../../../common/VedicPopupModal';

export interface Step2FormData {
  profilePhotoUri: string | null;
  displayName: string;
  experienceYears: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
}

interface Step2Props {
  data: Step2FormData;
  onChange: (data: Partial<Step2FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal'
];

const COUNTRIES = ['India', 'Nepal', 'United States', 'United Kingdom', 'Canada', 'Australia', 'United Arab Emirates', 'Singapore'];

export const Step2ProfileLocation: React.FC<Step2Props> = ({ data, onChange, strings }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoActionModalVisible, setPhotoActionModalVisible] = useState(false);

  // Themed Feedback Vedic Popup Modal State (No Native Alerts)
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    title: string;
    badgeText?: string;
    subBadgeText?: string;
    message: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showFeedbackModal = (title: string, message: string, badgeText = 'Profile Photo', subBadgeText?: string) => {
    setFeedbackModal({
      visible: true,
      title,
      badgeText,
      subBadgeText,
      message,
    });
  };

  const processSelectedImage = async (asset: ImagePicker.ImagePickerAsset) => {
    const fileUri = asset.uri;
    const mimeType = asset.mimeType || 'image/jpeg';
    const originalName = asset.fileName || `astrologer_avatar_${Date.now()}.jpg`;

    // Immediately display preview locally with real image data
    const initialUri = asset.base64 ? `data:${mimeType};base64,${asset.base64}` : fileUri;
    onChange({ profilePhotoUri: initialUri });
    AsyncStorage.setItem('@rudhvi_astrologer_avatar', initialUri).catch(() => {});

    setIsUploadingPhoto(true);
    try {
      const uploadRes = await uploadMediaFile(fileUri, mimeType, originalName, 'astrologers', asset.base64 || undefined);
      const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
      if (uploadedUrl) {
        onChange({ profilePhotoUri: uploadedUrl });
        AsyncStorage.setItem('@rudhvi_astrologer_avatar', uploadedUrl).catch(() => {});
      } else if (asset.base64) {
        onChange({ profilePhotoUri: initialUri });
      }
    } catch (err) {
      console.warn('Astrologer photo upload fallback to data URI:', err);
      if (asset.base64) {
        onChange({ profilePhotoUri: initialUri });
      }
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handlePickFromGallery = async () => {
    setPhotoActionModalVisible(false);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showFeedbackModal('Permission Required', 'Please grant photo library access to upload your profile photo.', 'Device Permission');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        await processSelectedImage(res.assets[0]);
      }
    } catch (err: any) {
      showFeedbackModal('Gallery Error', err?.message || 'Unable to open gallery.', 'Gallery Error');
    }
  };

  const handleTakePhoto = async () => {
    setPhotoActionModalVisible(false);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showFeedbackModal('Permission Required', 'Please grant camera access to take your profile photo.', 'Device Permission');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        await processSelectedImage(res.assets[0]);
      }
    } catch (err: any) {
      showFeedbackModal('Camera Error', err?.message || 'Unable to open camera.', 'Camera Error');
    }
  };

  const handlePickPhoto = () => {
    setPhotoActionModalVisible(true);
  };

  return (
    <View style={styles.container}>
      {/* Public Profile Heading */}
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(12) }]}>
        {strings.publicProfileSection}
      </Text>

      {/* Card 1: Profile Photo */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarWrapper}>
            <View
              style={[
                styles.avatarCircle,
                { width: scaleWidth(76), height: scaleWidth(76), borderRadius: scaleWidth(38) },
              ]}
            >
              {isUploadingPhoto ? (
                <ActivityIndicator size="small" color="#800000" />
              ) : data.profilePhotoUri ? (
                data.profilePhotoUri === 'sample_avatar' || data.profilePhotoUri.startsWith('/assets') ? (
                  <Image
                    source={require('../../../../../assets/astrologers/mentor_hero.jpg')}
                    style={[styles.avatarImage, { borderRadius: scaleWidth(38) }]}
                  />
                ) : (
                  <Image
                    source={{ uri: data.profilePhotoUri }}
                    style={[styles.avatarImage, { borderRadius: scaleWidth(38) }]}
                  />
                )
              ) : (
                <Text style={{ fontSize: scaleFont(36), color: '#94A3B8' }}>👤</Text>
              )}
            </View>
            <TouchableOpacity
              style={[
                styles.cameraBadge,
                { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13) },
              ]}
              onPress={handlePickPhoto}
              activeOpacity={0.8}
              disabled={isUploadingPhoto}
            >
              <Text style={{ fontSize: scaleFont(12) }}>📷</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.photoActionWrapper, { marginLeft: scaleWidth(16) }]}>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(6) }]}>
              {strings.profilePhotoLabel}
            </Text>
            <TouchableOpacity
              style={[styles.uploadPhotoBtn, { height: scaleHeight(36), borderRadius: scaleWidth(6) }]}
              onPress={handlePickPhoto}
              activeOpacity={0.8}
              disabled={isUploadingPhoto}
            >
              <Text style={[styles.uploadPhotoText, { fontSize: scaleFont(12.5) }]}>
                {isUploadingPhoto
                  ? 'Uploading...'
                  : data.profilePhotoUri
                  ? 'Change Photo'
                  : strings.uploadPhoto}
              </Text>
            </TouchableOpacity>
            <Text style={[styles.photoGuidelines, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
              {strings.photoGuidelines}
            </Text>
          </View>
        </View>
      </View>

      {/* Card 2: Professional Display Name & Experience */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(16) }]}>
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>👤</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.displayNameLabel}</Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.displayNamePlaceholder}
            placeholderTextColor="#94A3B8"
            value={data.displayName}
            onChangeText={(displayName) => onChange({ displayName })}
          />
          <Text style={[styles.inputHint, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
            ℹ {strings.displayNameHint}
          </Text>
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>📅</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.experienceYearsLabel}</Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.experienceYearsPlaceholder}
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            value={data.experienceYears}
            onChangeText={(experienceYears) => onChange({ experienceYears })}
          />
        </View>
      </View>

      {/* Your Location Heading */}
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(12) }]}>
        {strings.yourLocationSection}
      </Text>

      {/* Card 3: Location Details */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        {/* City & District */}
        <View style={[styles.rowFields, { marginBottom: scaleHeight(14) }]}>
          <View style={[styles.halfCol, { marginRight: scaleWidth(8) }]}>
            <View style={styles.labelRow}>
              <View style={[styles.fieldIconCircle, { width: scaleWidth(24), height: scaleWidth(24) }]}>
                <Text style={{ fontSize: scaleFont(11) }}>📍</Text>
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>{strings.cityLabel}</Text>
            </View>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(13.5), borderRadius: scaleWidth(8) }]}
              placeholder={strings.cityPlaceholder}
              placeholderTextColor="#94A3B8"
              value={data.city}
              onChangeText={(city) => onChange({ city })}
            />
          </View>

          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(2) }]}>
                {strings.districtLabel}
              </Text>
            </View>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(13.5), borderRadius: scaleWidth(8) }]}
              placeholder={strings.districtPlaceholder}
              placeholderTextColor="#94A3B8"
              value={data.district}
              onChangeText={(district) => onChange({ district })}
            />
          </View>
        </View>

        {/* State & Pincode */}
        <View style={[styles.rowFields, { marginBottom: scaleHeight(14) }]}>
          <View style={[styles.halfCol, { marginRight: scaleWidth(8) }]}>
            <View style={styles.labelRow}>
              <View style={[styles.fieldIconCircle, { width: scaleWidth(24), height: scaleWidth(24) }]}>
                <Text style={{ fontSize: scaleFont(11) }}>🗺️</Text>
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>{strings.stateLabel}</Text>
            </View>
            <TouchableOpacity
              style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
              onPress={() => setStateModalVisible(true)}
              activeOpacity={0.8}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.dropdownText,
                  { fontSize: scaleFont(13), color: data.state ? '#1E293B' : '#94A3B8' },
                ]}
              >
                {data.state || strings.selectStatePlaceholder}
              </Text>
              <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>▾</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <View style={[styles.fieldIconCircle, { width: scaleWidth(24), height: scaleWidth(24) }]}>
                <Text style={{ fontSize: scaleFont(11) }}>🏛️</Text>
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>{strings.pincodeLabel}</Text>
            </View>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(13.5), borderRadius: scaleWidth(8) }]}
              placeholder={strings.pincodePlaceholder}
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={6}
              value={data.pincode}
              onChangeText={(pincode) => onChange({ pincode })}
            />
          </View>
        </View>

        {/* Country */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(24), height: scaleWidth(24) }]}>
              <Text style={{ fontSize: scaleFont(11) }}>🌐</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>{strings.countryLabel}</Text>
          </View>
          <TouchableOpacity
            style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
            onPress={() => setCountryModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.dropdownText,
                { fontSize: scaleFont(13.5), color: data.country ? '#1E293B' : '#94A3B8' },
              ]}
            >
              {data.country || strings.selectCountryPlaceholder}
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>▾</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Privacy Banner */}
      <View
        style={[
          styles.privacyBanner,
          {
            paddingVertical: scaleHeight(10),
            paddingHorizontal: scaleWidth(14),
            borderRadius: scaleWidth(10),
            marginTop: scaleHeight(14),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), marginRight: scaleWidth(8) }}>🛡️</Text>
        <Text style={[styles.privacyText, { fontSize: scaleFont(12.5) }]}>{strings.addressPrivate}</Text>
      </View>

      {/* State Picker Modal */}
      <Modal
        visible={stateModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setStateModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalContent,
              {
                borderRadius: scaleWidth(14),
                padding: scaleWidth(16),
                maxHeight: '75%',
                flexShrink: 1,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: scaleHeight(12),
                paddingBottom: scaleHeight(8),
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: '#E2E8F0',
              }}
            >
              <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]}>
                {strings.selectStatePlaceholder}
              </Text>
              <TouchableOpacity
                onPress={() => setStateModalVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={{ fontSize: scaleFont(16), color: '#64748B', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: scaleHeight(12) }}
            >
              {INDIAN_STATES.map((st) => {
                const isSelected = data.state === st;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[
                      styles.modalOption,
                      isSelected && styles.modalOptionSelected,
                      {
                        paddingVertical: scaleHeight(12),
                        paddingHorizontal: scaleWidth(10),
                        borderRadius: scaleWidth(6),
                      },
                    ]}
                    onPress={() => {
                      onChange({ state: st });
                      setStateModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        isSelected && styles.modalOptionTextSelected,
                        { fontSize: scaleFont(14) },
                      ]}
                    >
                      {st} {isSelected ? ' ✓' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Country Picker Modal */}
      <Modal
        visible={countryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCountryModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalContent,
              {
                borderRadius: scaleWidth(14),
                padding: scaleWidth(16),
                maxHeight: '75%',
                flexShrink: 1,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: scaleHeight(12),
                paddingBottom: scaleHeight(8),
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: '#E2E8F0',
              }}
            >
              <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]}>
                {strings.selectCountryPlaceholder}
              </Text>
              <TouchableOpacity
                onPress={() => setCountryModalVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={{ fontSize: scaleFont(16), color: '#64748B', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: scaleHeight(12) }}
            >
              {COUNTRIES.map((c) => {
                const isSelected = data.country === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.modalOption,
                      isSelected && styles.modalOptionSelected,
                      {
                        paddingVertical: scaleHeight(12),
                        paddingHorizontal: scaleWidth(10),
                        borderRadius: scaleWidth(6),
                      },
                    ]}
                    onPress={() => {
                      onChange({ country: c });
                      setCountryModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        isSelected && styles.modalOptionTextSelected,
                        { fontSize: scaleFont(14) },
                      ]}
                    >
                      {c} {isSelected ? ' ✓' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Vedic Custom Profile Photo Actions Modal */}
      <Modal
        visible={photoActionModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPhotoActionModalVisible(false)}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: scaleWidth(20),
          }}
          activeOpacity={1}
          onPress={() => setPhotoActionModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={{
              width: '100%',
              maxWidth: 420,
              backgroundColor: '#FFFFFF',
              borderRadius: scaleWidth(16),
              padding: scaleWidth(20),
              borderWidth: 1,
              borderColor: '#FEF3C7',
            }}
          >
            <View style={{ alignItems: 'center', marginBottom: scaleHeight(16) }}>
              <View
                style={{
                  width: scaleWidth(48),
                  height: scaleWidth(48),
                  borderRadius: scaleWidth(24),
                  backgroundColor: '#FEF3C7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: scaleHeight(8),
                }}
              >
                <Ionicons name="camera" size={scaleFont(22)} color="#800000" />
              </View>
              <Text style={{ fontSize: scaleFont(17), fontFamily: 'PlayfairDisplay_700Bold', color: '#800000' }}>
                Profile Photo Options
              </Text>
              <Text style={{ fontSize: scaleFont(12.5), color: '#64748B', marginTop: 3, textAlign: 'center' }}>
                Choose how you would like to upload your Vedic profile portrait
              </Text>
            </View>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#FAF5ED',
                borderWidth: 1,
                borderColor: '#FDE68A',
                paddingVertical: scaleHeight(12),
                paddingHorizontal: scaleWidth(14),
                borderRadius: scaleWidth(10),
                marginBottom: scaleHeight(10),
              }}
              onPress={handlePickFromGallery}
              activeOpacity={0.8}
            >
              <Ionicons name="images-outline" size={scaleFont(20)} color="#800000" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: scaleFont(14), fontWeight: '700', color: '#1E293B' }}>
                  Choose from Gallery
                </Text>
                <Text style={{ fontSize: scaleFont(11.5), color: '#64748B' }}>
                  Select existing photo from files
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#FAF5ED',
                borderWidth: 1,
                borderColor: '#FDE68A',
                paddingVertical: scaleHeight(12),
                paddingHorizontal: scaleWidth(14),
                borderRadius: scaleWidth(10),
                marginBottom: scaleHeight(10),
              }}
              onPress={handleTakePhoto}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-outline" size={scaleFont(20)} color="#800000" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: scaleFont(14), fontWeight: '700', color: '#1E293B' }}>
                  Capture with Camera
                </Text>
                <Text style={{ fontSize: scaleFont(11.5), color: '#64748B' }}>
                  Take a new portrait now
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
            </TouchableOpacity>

            {data.profilePhotoUri ? (
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FEF2F2',
                  borderWidth: 1,
                  borderColor: '#FECACA',
                  paddingVertical: scaleHeight(10),
                  paddingHorizontal: scaleWidth(14),
                  borderRadius: scaleWidth(10),
                  marginBottom: scaleHeight(10),
                }}
                onPress={() => {
                  onChange({ profilePhotoUri: null });
                  setPhotoActionModalVisible(false);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={scaleFont(18)} color="#DC2626" style={{ marginRight: 12 }} />
                <Text style={{ fontSize: scaleFont(13.5), fontWeight: '600', color: '#DC2626' }}>
                  Remove Current Photo
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={{
                paddingVertical: scaleHeight(10),
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: scaleHeight(4),
              }}
              onPress={() => setPhotoActionModalVisible(false)}
            >
              <Text style={{ fontSize: scaleFont(13.5), color: '#64748B', fontWeight: '600' }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Vedic Feedback Modal for Permissions / Errors */}
      <VedicPopupModal
        visible={feedbackModal.visible}
        type="info"
        title={feedbackModal.title}
        badgeText={feedbackModal.badgeText}
        subBadgeText={feedbackModal.subBadgeText}
        message={feedbackModal.message}
        confirmText="Understood"
        onConfirm={() => setFeedbackModal((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarCircle: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  photoActionWrapper: {
    flex: 1,
  },
  uploadPhotoBtn: {
    borderWidth: 1.5,
    borderColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  uploadPhotoText: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  photoGuidelines: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  inputGroup: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  fieldIconCircle: {
    borderRadius: 13,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  fieldLabel: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  textInput: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  inputHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
  },
  rowFields: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  halfCol: {
    flex: 1,
  },
  dropdownSelector: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  dropdownText: {
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  privacyText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  modalOption: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F5F9',
  },
  modalOptionSelected: {
    backgroundColor: '#FFF7ED',
  },
  modalOptionText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#334155',
  },
  modalOptionTextSelected: {
    color: '#800000',
    fontWeight: '700',
  },
});

export default Step2ProfileLocation;
