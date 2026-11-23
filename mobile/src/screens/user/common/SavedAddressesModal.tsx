import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  Alert,
  Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { SavedAddress } from '../Shop/components/CartView';
import DivineConfirmModal from './DivineConfirmModal';

export interface SavedAddressesModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAddress?: (address: SavedAddress) => void;
  selectedAddressId?: string | null;
  currentLanguage?: string;
}

export default function SavedAddressesModal({
  visible,
  onClose,
  onSelectAddress,
  selectedAddressId,
}: SavedAddressesModalProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const { user } = useAuth();
  const userId = user?.userId || 'default_user';
  const addressesStorageKey = `@rudhvi_saved_addresses_${userId}`;

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressSearch, setAddressSearch] = useState('');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  // Track keyboard height and ScrollView ref to keep the focused input just above the keyboard
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const formScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const fieldYMap = useRef<Record<string, number>>({});
  const focusedFieldRef = useRef<string | null>(null);

  const scrollToField = (key: string) => {
    focusedFieldRef.current = key;
    const y = fieldYMap.current[key];
    if (y !== undefined && formScrollRef.current) {
      setTimeout(() => {
        formScrollRef.current?.scrollTo({
          y: Math.max(0, y - scaleHeight(16)),
          animated: true,
        });
      }, 90);
    }
  };

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        if (focusedFieldRef.current) {
          scrollToField(focusedFieldRef.current);
        }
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

  // Load saved addresses on modal open
  useEffect(() => {
    if (!visible) return;
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(addressesStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setSavedAddresses(parsed);
          }
        }
      } catch (err) {
        console.warn('Failed loading saved addresses:', err);
      }
    };
    load();
  }, [visible, addressesStorageKey]);

  const filteredAddresses = useMemo(() => {
    if (!addressSearch.trim()) return savedAddresses;
    const q = addressSearch.toLowerCase().trim();
    return savedAddresses.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.addressLine1.toLowerCase().includes(q) ||
        (a.addressLine2 && a.addressLine2.toLowerCase().includes(q)) ||
        a.city.toLowerCase().includes(q) ||
        a.state.toLowerCase().includes(q) ||
        a.pincode.includes(q)
    );
  }, [savedAddresses, addressSearch]);

  const resetAddressForm = () => {
    setAddrLabel('Home');
    setAddrLine1('');
    setAddrLine2('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setEditingAddressId(null);
  };

  const openAddAddressForm = () => {
    resetAddressForm();
    setIsEditingAddress(true);
  };

  const openEditAddressForm = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddrLabel((['Home', 'Work', 'Other'].includes(addr.label) ? addr.label : 'Home') as 'Home' | 'Work' | 'Other');
    setAddrLine1(addr.addressLine1);
    setAddrLine2(addr.addressLine2 || '');
    setAddrCity(addr.city);
    setAddrState(addr.state);
    setAddrPincode(addr.pincode);
    setIsEditingAddress(true);
  };

  const handleSaveAddress = async () => {
    if (!addrLine1.trim() || !addrLine2.trim() || !addrCity.trim() || !addrState.trim() || !addrPincode.trim()) {
      setValidationMsg('Please fill all required address fields (*).');
      return;
    }

    const phone = user?.mobileNumber || '';

    let updated: SavedAddress[];
    let targetSavedAddr: SavedAddress;

    if (editingAddressId) {
      targetSavedAddr = {
        id: editingAddressId,
        label: addrLabel,
        addressLine1: addrLine1.trim(),
        addressLine2: addrLine2.trim() || undefined,
        city: addrCity.trim(),
        state: addrState.trim(),
        pincode: addrPincode.trim(),
        phoneNumber: phone,
      };
      updated = savedAddresses.map((a) => (a.id === editingAddressId ? targetSavedAddr : a));
    } else {
      targetSavedAddr = {
        id: `addr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        label: addrLabel,
        fullName: user?.fullName || '',
        addressLine1: addrLine1.trim(),
        addressLine2: addrLine2.trim() || undefined,
        city: addrCity.trim(),
        state: addrState.trim(),
        pincode: addrPincode.trim(),
        phoneNumber: phone,
      };
      updated = [targetSavedAddr, ...savedAddresses];
    }

    setSavedAddresses(updated);
    try {
      await AsyncStorage.setItem(addressesStorageKey, JSON.stringify(updated));
    } catch {}

    resetAddressForm();
    setIsEditingAddress(false);

    if (onSelectAddress) {
      onSelectAddress(targetSavedAddr);
    }
  };

  const handleDeleteSavedAddress = (id: string) => {
    setDeleteConfirmId(id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
          accessibilityLabel="Close overlay"
        />

        {/* KeyboardAvoidingView handles iOS; Android Modal window resizes natively to sit flush above the keyboard */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoid}
        >
          <View
            style={[
              styles.modalSheet,
              {
                paddingHorizontal: scaleWidth(18),
                paddingTop: scaleHeight(18),
                paddingBottom: keyboardHeight > 0 ? scaleHeight(10) : Math.max(insets.bottom, scaleHeight(16)),
                borderTopLeftRadius: scaleWidth(22),
                borderTopRightRadius: scaleWidth(22),
                maxHeight: keyboardHeight > 0
                  ? Math.max(height - keyboardHeight - insets.top - scaleHeight(12), 260)
                  : (isEditingAddress ? Math.min(height * 0.90, 720) : Math.min(height * 0.86, 680)),
              },
            ]}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
                  {isEditingAddress
                    ? editingAddressId
                      ? 'Edit Address'
                      : 'Add New Address'
                    : 'Saved Addresses'}
                </Text>
                {!isEditingAddress && (
                  <View style={[styles.countPill, { marginLeft: scaleWidth(8), paddingHorizontal: scaleWidth(8), paddingVertical: 2, borderRadius: 10 }]}>
                    <Text style={[styles.countPillText, { fontSize: scaleFont(11) }]}>
                      {savedAddresses.length}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[styles.closeBtn, { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) }]}
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={scaleFont(20)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            {isEditingAddress ? (
              <ScrollView
                ref={formScrollRef}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: scaleHeight(16) }}
              >
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(8) }]}>
                  Address Label
                </Text>
                <View style={[styles.labelChipsRow, { marginTop: scaleHeight(4) }]}>
                  {(['Home', 'Work', 'Other'] as const).map((item) => (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setAddrLabel(item)}
                      style={[
                        styles.labelChip,
                        { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(7), borderRadius: scaleWidth(18), marginRight: scaleWidth(8) },
                        addrLabel === item && styles.labelChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.labelChipText,
                          { fontSize: scaleFont(12) },
                          addrLabel === item && styles.labelChipTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View onLayout={(e) => { fieldYMap.current.line1 = e.nativeEvent.layout.y; }}>
                  <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(12) }]}>
                    Flat, House No., Building, Apartment *
                  </Text>
                  <TextInput
                    style={[styles.textInput, { fontSize: scaleFont(13.5), height: scaleHeight(44) }]}
                    placeholder="e.g. Flat 402, Shanti Kunj Apartments"
                    placeholderTextColor="#9CA3AF"
                    value={addrLine1}
                    onChangeText={setAddrLine1}
                    onFocus={() => scrollToField('line1')}
                  />
                </View>

                <View onLayout={(e) => { fieldYMap.current.line2 = e.nativeEvent.layout.y; }}>
                  <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                    Area, Street, Sector, Village *
                  </Text>
                  <TextInput
                    style={[styles.textInput, { fontSize: scaleFont(13.5), height: scaleHeight(44) }]}
                    placeholder="e.g. Near Kalighat Temple Road"
                    placeholderTextColor="#9CA3AF"
                    value={addrLine2}
                    onChangeText={setAddrLine2}
                    onFocus={() => scrollToField('line2')}
                  />
                </View>

                <View
                  onLayout={(e) => { fieldYMap.current.cityPin = e.nativeEvent.layout.y; }}
                  style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(10) }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                      Town / City *
                    </Text>
                    <TextInput
                      style={[styles.textInput, { fontSize: scaleFont(13.5), height: scaleHeight(44) }]}
                      placeholder="e.g. Varanasi"
                      placeholderTextColor="#9CA3AF"
                      value={addrCity}
                      onChangeText={setAddrCity}
                      onFocus={() => scrollToField('cityPin')}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                      PIN Code *
                    </Text>
                    <TextInput
                      style={[styles.textInput, { fontSize: scaleFont(13.5), height: scaleHeight(44) }]}
                      placeholder="6 digits PIN"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={addrPincode}
                      onChangeText={setAddrPincode}
                      onFocus={() => scrollToField('cityPin')}
                    />
                  </View>
                </View>

                <View onLayout={(e) => { fieldYMap.current.state = e.nativeEvent.layout.y; }}>
                  <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                    State *
                  </Text>
                  <TextInput
                    style={[styles.textInput, { fontSize: scaleFont(13.5), height: scaleHeight(44) }]}
                    placeholder="e.g. Uttar Pradesh"
                    placeholderTextColor="#9CA3AF"
                    value={addrState}
                    onChangeText={setAddrState}
                    onFocus={() => scrollToField('state')}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(16) }}>
                  <TouchableOpacity
                    onPress={() => {
                      resetAddressForm();
                      setIsEditingAddress(false);
                    }}
                    style={[styles.cancelBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                  >
                    <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13.5) }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleSaveAddress}
                    style={[styles.saveBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                  >
                    <Text style={[styles.saveBtnText, { fontSize: scaleFont(13.5) }]}>
                      {editingAddressId ? 'Update Address' : 'Save Address'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : (
              <>
                {/* Search Bar with auto-keyboard avoiding lift */}
                <View style={[styles.searchBox, { height: scaleHeight(44), marginTop: scaleHeight(8), marginBottom: scaleHeight(10) }]}>
                  <Ionicons name="search" size={scaleFont(16)} color="#6B7280" />
                  <TextInput
                    style={[styles.searchInput, { fontSize: scaleFont(13) }]}
                    placeholder="Search saved addresses by city, PIN, street..."
                    placeholderTextColor="#9CA3AF"
                    value={addressSearch}
                    onChangeText={setAddressSearch}
                    returnKeyType="search"
                  />
                  {addressSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setAddressSearch('')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {filteredAddresses.length === 0 ? (
                    <View style={{ paddingVertical: scaleHeight(32), alignItems: 'center' }}>
                      <Ionicons name="location-outline" size={scaleFont(38)} color="#D1D5DB" />
                      <Text style={{ color: '#6B7280', fontSize: scaleFont(13), marginTop: scaleHeight(8), textAlign: 'center' }}>
                        {savedAddresses.length === 0
                          ? 'No saved addresses yet. Add your delivery address below.'
                          : 'No addresses match your search.'}
                      </Text>
                    </View>
                  ) : (
                    filteredAddresses.map((addr) => {
                      const isSelected = selectedAddressId === addr.id;
                      return (
                        <TouchableOpacity
                          key={addr.id}
                          activeOpacity={0.85}
                          onPress={() => {
                            if (onSelectAddress) {
                              onSelectAddress(addr);
                              onClose();
                            }
                          }}
                          style={[
                            styles.addressCard,
                            { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(10) },
                            isSelected && styles.addressCardSelected,
                          ]}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                              <View style={[styles.labelBadge, addr.label === 'Home' ? styles.homeBadge : styles.otherBadge]}>
                                <Text style={[styles.labelBadgeText, { fontSize: scaleFont(10) }]}>
                                  {addr.label}
                                </Text>
                              </View>
                              {isSelected && (
                                <View style={[styles.selectedPill, { marginLeft: scaleWidth(6) }]}>
                                  <Ionicons name="checkmark-circle" size={scaleFont(12)} color="#166534" />
                                  <Text style={[styles.selectedPillText, { fontSize: scaleFont(10), marginLeft: 3 }]}>Active</Text>
                                </View>
                              )}
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(12) }}>
                              <TouchableOpacity
                                onPress={() => openEditAddressForm(addr)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Ionicons name="create-outline" size={scaleFont(18)} color={colors.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => handleDeleteSavedAddress(addr.id)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Ionicons name="trash-outline" size={scaleFont(17)} color="#B91C1C" />
                              </TouchableOpacity>
                            </View>
                          </View>

                          <Text style={[styles.addressLineText, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
                            {[addr.addressLine1, addr.addressLine2, addr.city, `${addr.state} - ${addr.pincode}`]
                              .filter(Boolean)
                              .join(', ')}
                          </Text>

                          {(addr.phoneNumber || user?.mobileNumber) ? (
                            <Text style={[styles.phoneText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(3) }]}>
                              📞 {addr.phoneNumber || user?.mobileNumber}
                            </Text>
                          ) : null}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>

                <TouchableOpacity
                  onPress={openAddAddressForm}
                  activeOpacity={0.88}
                  style={[
                    styles.addNewBtn,
                    { marginTop: scaleHeight(12), paddingVertical: scaleHeight(12), borderRadius: scaleWidth(12) },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={scaleFont(18)} color="#FFFFFF" />
                  <Text style={[styles.addNewBtnText, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                    Add New Address
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>

      {/* Delete Address Confirmation Modal */}
      <DivineConfirmModal
        visible={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={async () => {
          if (deleteConfirmId) {
            const updated = savedAddresses.filter((a) => a.id !== deleteConfirmId);
            setSavedAddresses(updated);
            try {
              await AsyncStorage.setItem(addressesStorageKey, JSON.stringify(updated));
            } catch {}
            setDeleteConfirmId(null);
          }
        }}
        title="Delete Address"
        message="Are you sure you want to remove this saved delivery address?"
        iconName="trash-outline"
        iconColor="#DC2626"
        iconBg="#FEF2F2"
        isDestructive
        confirmText="Delete"
        cancelText="Cancel"
      />

      {/* Address Form Incomplete Notice */}
      <DivineConfirmModal
        visible={!!validationMsg}
        onClose={() => setValidationMsg(null)}
        onConfirm={() => setValidationMsg(null)}
        title="Incomplete Address"
        message={validationMsg || ''}
        iconName="alert-circle-outline"
        iconColor="#B45309"
        iconBg="#FEF3C7"
        singleButton
        confirmText="Understood"
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  keyboardAvoid: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  countPill: {
    backgroundColor: '#F3F4F6',
  },
  countPillText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  closeBtn: {
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontFamily: typography.sansRegular,
    color: '#1E293B',
  },
  addressCard: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  addressCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFF7F7',
  },
  labelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  homeBadge: {
    backgroundColor: '#E0F2FE',
  },
  otherBadge: {
    backgroundColor: '#F3E8FF',
  },
  labelBadgeText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  selectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  selectedPillText: {
    fontFamily: typography.sansBold,
    color: '#166534',
  },
  addressLineText: {
    fontFamily: typography.sansRegular,
    color: colors.textDark,
    lineHeight: 18,
  },
  phoneText: {
    fontFamily: typography.sansMedium,
    color: '#6B7280',
  },
  addNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  addNewBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  inputLabel: {
    fontFamily: typography.sansMedium,
    color: '#374151',
  },
  labelChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  labelChip: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  labelChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  labelChipText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  labelChipTextActive: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 4,
    color: '#111827',
    fontFamily: typography.sansRegular,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  cancelBtnText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  saveBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  saveBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
