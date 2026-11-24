import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { useAuth } from '../../../../context/AuthContext';

export interface AddressData {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  phoneNumber: string;
}

interface AddressModalProps {
  visible: boolean;
  initialAddress?: Partial<AddressData>;
  onSave: (address: AddressData) => void;
  onClose: () => void;
}

export default function AddressModal({
  visible,
  initialAddress,
  onSave,
  onClose,
}: AddressModalProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const { user } = useAuth();

  // Track keyboard height to prevent covering modal content
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const [address, setAddress] = useState<AddressData>({
    fullName: initialAddress?.fullName || '',
    addressLine1: initialAddress?.addressLine1 || '',
    addressLine2: initialAddress?.addressLine2 || '',
    city: initialAddress?.city || '',
    district: initialAddress?.district || '',
    state: initialAddress?.state || '',
    pincode: initialAddress?.pincode || '',
    country: initialAddress?.country || 'India',
    phoneNumber: user?.mobileNumber || initialAddress?.phoneNumber || '',
  });

  useEffect(() => {
    if (initialAddress) {
      setAddress((prev) => ({
        ...prev,
        ...initialAddress,
        phoneNumber: user?.mobileNumber || initialAddress.phoneNumber || prev.phoneNumber || '',
      }));
    }
  }, [initialAddress, user?.mobileNumber]);

  const handleChange = (field: keyof AddressData, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (!address.fullName.trim()) {
      Alert.alert('Missing Details', 'Please enter recipient full name.');
      return;
    }
    if (!address.addressLine1.trim()) {
      Alert.alert('Missing Details', 'Please enter House/Flat No. and Street.');
      return;
    }
    if (!address.addressLine2.trim()) {
      Alert.alert('Missing Details', 'Please enter Area / Landmark.');
      return;
    }
    if (!address.city.trim() || !address.state.trim()) {
      Alert.alert('Missing Details', 'Please enter your City and State.');
      return;
    }
    if (!address.pincode.trim() || address.pincode.replace(/\D/g, '').length !== 6) {
      Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode.');
      return;
    }

    onSave({
      ...address,
      phoneNumber: user?.mobileNumber || address.phoneNumber || initialAddress?.phoneNumber || '',
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[
          styles.overlay,
          { paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
        />
        <View
          style={[
            styles.container,
            {
              maxHeight: keyboardHeight > 0
                ? Math.max(height - keyboardHeight - insets.top - 16, 260)
                : '92%',
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { fontSize: scaleFont(17) }]}>
              Delivery Address
            </Text>
            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={scaleFont(22)} color="#666666" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.formScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: scaleHeight(24) }}
          >
            <Text style={styles.label}>Recipient Full Name *</Text>
            <TextInput
              value={address.fullName}
              onChangeText={(t) => handleChange('fullName', t)}
              placeholder="e.g. Ramesh Sharma"
              placeholderTextColor="#9E9E9E"
              style={styles.input}
            />

            <Text style={styles.label}>House / Flat No., Building, Street *</Text>
            <TextInput
              value={address.addressLine1}
              onChangeText={(t) => handleChange('addressLine1', t)}
              placeholder="House/Flat No., Building name, Street"
              placeholderTextColor="#9E9E9E"
              style={styles.input}
            />

            <Text style={styles.label}>Area / Landmark *</Text>
            <TextInput
              value={address.addressLine2}
              onChangeText={(t) => handleChange('addressLine2', t)}
              placeholder="Landmark, Area"
              placeholderTextColor="#9E9E9E"
              style={styles.input}
            />

            <View style={styles.row}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  value={address.city}
                  onChangeText={(t) => handleChange('city', t)}
                  placeholder="City"
                  placeholderTextColor="#9E9E9E"
                  style={styles.input}
                />
              </View>

              <View style={styles.halfCol}>
                <Text style={styles.label}>District</Text>
                <TextInput
                  value={address.district}
                  onChangeText={(t) => handleChange('district', t)}
                  placeholder="District"
                  placeholderTextColor="#9E9E9E"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>State</Text>
                <TextInput
                  value={address.state}
                  onChangeText={(t) => handleChange('state', t)}
                  placeholder="State"
                  placeholderTextColor="#9E9E9E"
                  style={styles.input}
                />
              </View>

              <View style={styles.halfCol}>
                <Text style={styles.label}>Pincode</Text>
                <TextInput
                  value={address.pincode}
                  onChangeText={(t) => handleChange('pincode', t)}
                  placeholder="6-digit pincode"
                  placeholderTextColor="#9E9E9E"
                  keyboardType="numeric"
                  maxLength={6}
                  style={styles.input}
                />
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSave}
              style={styles.saveBtn}
            >
              <Text style={[styles.saveBtnText, { fontSize: scaleFont(14) }]}>
                Save Delivery Address
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EFEA',
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  closeBtn: {
    padding: 4,
  },
  formScroll: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  label: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
    fontSize: 12,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FBFBFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E7E4DC',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: typography.sansRegular,
    fontSize: 13,
    color: colors.textDark,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfCol: {
    width: '48%',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    marginTop: 20,
    marginBottom: 20,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
