import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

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
  const { scaleFont } = useResponsive();

  const [address, setAddress] = useState<AddressData>({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    country: 'India',
    phoneNumber: '',
  });

  useEffect(() => {
    if (initialAddress) {
      setAddress((prev) => ({ ...prev, ...initialAddress }));
    }
  }, [initialAddress]);

  const handleChange = (field: keyof AddressData, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(address);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={[styles.title, { fontSize: scaleFont(17) }]}>
              Delivery Address
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={scaleFont(22)} color="#666666" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Recipient Full Name</Text>
            <TextInput
              value={address.fullName}
              onChangeText={(t) => handleChange('fullName', t)}
              placeholder="e.g. Ramesh Sharma"
              placeholderTextColor="#9E9E9E"
              style={styles.input}
            />

            <Text style={styles.label}>Address Line 1</Text>
            <TextInput
              value={address.addressLine1}
              onChangeText={(t) => handleChange('addressLine1', t)}
              placeholder="House/Flat No., Building name, Street"
              placeholderTextColor="#9E9E9E"
              style={styles.input}
            />

            <Text style={styles.label}>Address Line 2 (Optional)</Text>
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

            <Text style={styles.label}>Contact Phone Number</Text>
            <TextInput
              value={address.phoneNumber}
              onChangeText={(t) => handleChange('phoneNumber', t)}
              placeholder="10-digit mobile number"
              placeholderTextColor="#9E9E9E"
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
            />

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
      </View>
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
    maxHeight: '85%',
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
