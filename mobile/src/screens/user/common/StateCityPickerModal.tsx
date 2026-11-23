import React, { useState, useMemo } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import LotusIcon from '../UserDashboard/components/LotusIcon';

export interface StateCityPickerModalProps {
  visible: boolean;
  mode: 'state' | 'city';
  selectedValue: string;
  selectedState?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  title?: string;
}

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const HOLY_AND_MAJOR_CITIES: Record<string, string[]> = {
  'Uttar Pradesh': [
    'Varanasi',
    'Ayodhya',
    'Mathura',
    'Vrindavan',
    'Prayagraj',
    'Lucknow',
    'Kanpur',
    'Agra',
    'Noida',
    'Ghaziabad',
    'Gorakhpur',
    'Vindhyachal',
    'Chitrakoot',
    'Naimisharanya',
    'Jhansi',
    'Bareilly',
    'Aligarh',
    'Meerut',
  ],
  Uttarakhand: [
    'Haridwar',
    'Rishikesh',
    'Badrinath',
    'Kedarnath',
    'Dehradun',
    'Gangotri',
    'Yamunotri',
    'Nainital',
    'Roorkee',
    'Haldwani',
  ],
  Maharashtra: [
    'Mumbai',
    'Pune',
    'Nashik',
    'Shirdi',
    'Nagpur',
    'Thane',
    'Kolhapur',
    'Trimbakeshwar',
    'Pandharpur',
    'Aurangabad (Chhatrapati Sambhajinagar)',
    'Navi Mumbai',
  ],
  'Madhya Pradesh': [
    'Ujjain',
    'Omkareshwar',
    'Bhopal',
    'Indore',
    'Jabalpur',
    'Gwalior',
    'Chitrakoot',
    'Maheshwar',
    'Khajuraho',
  ],
  Gujarat: [
    'Dwarka',
    'Somnath',
    'Ahmedabad',
    'Surat',
    'Vadodara',
    'Rajkot',
    'Gandhinagar',
    'Bhavnagar',
    'Ambaji',
    'Dakore',
  ],
  Odisha: [
    'Puri',
    'Bhubaneswar',
    'Cuttack',
    'Rourkela',
    'Konark',
    'Sambalpur',
    'Balasore',
  ],
  'Tamil Nadu': [
    'Madurai',
    'Rameswaram',
    'Chennai',
    'Kanchipuram',
    'Tiruvannamalai',
    'Thanjavur',
    'Coimbatore',
    'Tiruchirappalli',
    'Salem',
    'Palani',
    'Chidambaram',
  ],
  'Andhra Pradesh': [
    'Tirupati',
    'Vijayawada',
    'Visakhapatnam',
    'Srisailam',
    'Guntur',
    'Nellore',
    'Kalahasti',
    'Kurnool',
  ],
  Karnataka: [
    'Bengaluru',
    'Mysuru',
    'Udupi',
    'Gokarna',
    'Mangaluru',
    'Hubballi',
    'Dharmasthala',
    'Murudeshwar',
    'Hampi',
    'Belagavi',
  ],
  Bihar: [
    'Gaya',
    'Patna',
    'Muzaffarpur',
    'Bhagalpur',
    'Bodh Gaya',
    'Darbhanga',
    'Rajgir',
    'Deoghar',
  ],
  Rajasthan: [
    'Jaipur',
    'Pushkar',
    'Nathdwara',
    'Khatu',
    'Udaipur',
    'Jodhpur',
    'Kota',
    'Ajmer',
    'Salasar',
    'Bikaner',
  ],
  Delhi: ['New Delhi', 'North Delhi', 'South Delhi', 'East Delhi', 'West Delhi', 'Dwarka'],
  'West Bengal': ['Kolkata', 'Kalighat', 'Dakshineswar', 'Howrah', 'Siliguri', 'Mayapur', 'Tarapith', 'Durgapur'],
  Punjab: ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'Bathinda'],
  Haryana: ['Kurukshetra', 'Gurugram', 'Faridabad', 'Panipat', 'Ambala'],
  Telangana: ['Hyderabad', 'Secunderabad', 'Warangal', 'Yadagirigutta', 'Nizamabad'],
  Kerala: ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Guruvayur', 'Sabarimala', 'Thrissur'],
  Jharkhand: ['Ranchi', 'Deoghar', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
  Assam: ['Guwahati', 'Kamakhya', 'Silchar', 'Dibrugarh', 'Jorhat'],
  Chhattisgarh: ['Raipur', 'Bilaspur', 'Durg', 'Bhilai', 'Rajnandgaon'],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Kullu', 'Manali', 'Mandi', 'Kangra'],
  'Jammu and Kashmir': ['Jammu', 'Katra (Vaishno Devi)', 'Srinagar', 'Udhampur', 'Anantnag'],
};

// General fallback prominent cities for nationwide selection
const ALL_COMMON_CITIES: string[] = [
  'Varanasi',
  'Ayodhya',
  'Haridwar',
  'Rishikesh',
  'Mathura',
  'Vrindavan',
  'Prayagraj',
  'Ujjain',
  'Puri',
  'Dwarka',
  'Rameswaram',
  'Tirupati',
  'Shirdi',
  'Badrinath',
  'Kedarnath',
  'Somnath',
  'Gaya',
  'Madurai',
  'New Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Kanpur',
  'Patna',
  'Bhopal',
  'Indore',
  'Surat',
  'Nagpur',
  'Chandigarh',
  'Dehradun',
  'Noida',
  'Gurugram',
  'Amritsar',
  'Bhubaneswar',
  'Coimbatore',
  'Visakhapatnam',
  'Kochi',
  'Guwahati',
];

export default function StateCityPickerModal({
  visible,
  mode,
  selectedValue,
  selectedState,
  onSelect,
  onClose,
  title,
}: StateCityPickerModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const [search, setSearch] = useState('');

  const displayTitle =
    title ||
    (mode === 'state'
      ? 'Select State / Union Territory'
      : selectedState
      ? `Select City (${selectedState})`
      : 'Select City');

  const itemsList = useMemo(() => {
    if (mode === 'state') {
      return INDIAN_STATES;
    }
    // City mode
    if (selectedState && HOLY_AND_MAJOR_CITIES[selectedState]) {
      // Show this state's cities first, then other common cities
      const stateCities = HOLY_AND_MAJOR_CITIES[selectedState];
      const otherCities = ALL_COMMON_CITIES.filter((c) => !stateCities.includes(c));
      return [...stateCities, ...otherCities];
    }
    return ALL_COMMON_CITIES;
  }, [mode, selectedState]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return itemsList;
    return itemsList.filter((item) => item.toLowerCase().includes(q));
  }, [itemsList, search]);

  const showCustomOption =
    mode === 'city' &&
    search.trim().length > 1 &&
    !filteredItems.some((it) => it.toLowerCase() === search.trim().toLowerCase());

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}
        >
          <View
            style={[
              styles.card,
              {
                maxHeight: Math.min(height * 0.78, scaleHeight(560)),
                borderRadius: scaleWidth(20),
                paddingTop: scaleHeight(16),
                paddingBottom: scaleHeight(16),
              },
            ]}
          >
            {/* Modal Header */}
            <View style={[styles.headerRow, { paddingHorizontal: scaleWidth(18), marginBottom: scaleHeight(12) }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: scaleWidth(8) }}>
                <LotusIcon size={scaleFont(18)} color={colors.primary} />
                <Text
                  style={[
                    styles.headerTitle,
                    { fontSize: scaleFont(15.5), marginLeft: scaleWidth(8) },
                  ]}
                  numberOfLines={1}
                >
                  {displayTitle}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[
                  styles.closeBtn,
                  { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) },
                ]}
              >
                <Ionicons name="close" size={scaleFont(18)} color="#4B5563" />
              </TouchableOpacity>
            </View>

            {/* Search Input Box */}
            <View
              style={[
                styles.searchBox,
                {
                  marginHorizontal: scaleWidth(18),
                  height: scaleHeight(44),
                  borderRadius: scaleWidth(12),
                  paddingHorizontal: scaleWidth(12),
                  marginBottom: scaleHeight(10),
                },
              ]}
            >
              <Ionicons name="search" size={scaleFont(16)} color="#9CA3AF" />
              <TextInput
                style={[styles.searchInput, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(8) }]}
                placeholder={mode === 'state' ? 'Search state or UT...' : 'Search city, town, or sacred tirtha...'}
                placeholderTextColor="#9CA3AF"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            {/* Custom City Entry Button */}
            {showCustomOption && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  onSelect(search.trim());
                  onClose();
                }}
                style={[
                  styles.customCityBtn,
                  {
                    marginHorizontal: scaleWidth(18),
                    marginBottom: scaleHeight(10),
                    paddingVertical: scaleHeight(10),
                    paddingHorizontal: scaleWidth(14),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons name="add-circle" size={scaleFont(18)} color="#800000" />
                <Text
                  style={[
                    styles.customCityText,
                    { fontSize: scaleFont(13), marginLeft: scaleWidth(8) },
                  ]}
                >
                  Use &quot;<Text style={{ fontWeight: '700' }}>{search.trim()}</Text>&quot; as City
                </Text>
              </TouchableOpacity>
            )}

            {/* Items List */}
            <ScrollView
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: scaleWidth(18), paddingBottom: scaleHeight(16) }}
            >
              {filteredItems.length === 0 && !showCustomOption ? (
                <View style={{ alignItems: 'center', paddingVertical: scaleHeight(28) }}>
                  <Text style={[styles.emptyText, { fontSize: scaleFont(13) }]}>
                    No matching {mode === 'state' ? 'state' : 'city'} found.
                  </Text>
                  {mode === 'city' && search.trim().length > 0 && (
                    <TouchableOpacity
                      onPress={() => {
                        onSelect(search.trim());
                        onClose();
                      }}
                      style={{ marginTop: scaleHeight(10) }}
                    >
                      <Text style={[styles.useCustomText, { fontSize: scaleFont(13) }]}>
                        Tap here to use &quot;{search.trim()}&quot;
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = selectedValue.toLowerCase() === item.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={item}
                      activeOpacity={0.7}
                      onPress={() => {
                        onSelect(item);
                        onClose();
                      }}
                      style={[
                        styles.itemRow,
                        isSelected && styles.itemRowActive,
                        {
                          paddingVertical: scaleHeight(11),
                          paddingHorizontal: scaleWidth(12),
                          borderRadius: scaleWidth(10),
                          marginBottom: scaleHeight(4),
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && styles.radioCircleActive,
                            {
                              width: scaleWidth(18),
                              height: scaleWidth(18),
                              borderRadius: scaleWidth(9),
                              marginRight: scaleWidth(10),
                            },
                          ]}
                        >
                          {isSelected && (
                            <View
                              style={[
                                styles.radioDot,
                                {
                                  width: scaleWidth(8),
                                  height: scaleWidth(8),
                                  borderRadius: scaleWidth(4),
                                },
                              ]}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.itemText,
                            isSelected && styles.itemTextActive,
                            { fontSize: scaleFont(13.5) },
                          ]}
                        >
                          {item}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark" size={scaleFont(16)} color="#800000" />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  keyboardContainer: {
    width: '100%',
    maxWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#FAF7F2',
    borderWidth: 1.5,
    borderColor: '#E8DEC8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE4',
    paddingBottom: 10,
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  closeBtn: {
    backgroundColor: '#EDE8E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDD6CA',
  },
  searchInput: {
    flex: 1,
    color: '#1C1C1E',
    fontFamily: typography.sansRegular,
    paddingVertical: 0,
  },
  customCityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E5',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  customCityText: {
    fontFamily: typography.sansMedium,
    color: '#800000',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0ECE4',
  },
  itemRowActive: {
    backgroundColor: '#FFF8F0',
    borderColor: '#D4AF37',
  },
  radioCircle: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: '#800000',
  },
  radioDot: {
    backgroundColor: '#800000',
  },
  itemText: {
    fontFamily: typography.sansMedium,
    color: '#334155',
  },
  itemTextActive: {
    fontFamily: typography.sansSemiBold,
    color: '#800000',
    fontWeight: '700',
  },
  emptyText: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  useCustomText: {
    fontFamily: typography.sansSemiBold,
    color: '#800000',
    textDecorationLine: 'underline',
  },
});

