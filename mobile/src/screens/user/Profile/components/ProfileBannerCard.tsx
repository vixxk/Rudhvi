import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface ProfileBannerCardProps {
  name?: string;
  avatarUrl?: string;
  onAddPhoto?: () => void;
  onEditProfile?: () => void;
}

export default function ProfileBannerCard({
  name,
  avatarUrl,
  onAddPhoto,
  onEditProfile,
}: ProfileBannerCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={[styles.bannerContainer, { marginVertical: scaleWidth(10) }]}>
      <LinearGradient
        colors={['#FFFDF8', '#FFF8EA', '#FDF2DC']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.diyaDecoration}>
        <Image
          source={require('../../../../../assets/dashboard/online_puja.jpg')}
          style={styles.diyaImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['#FFF8EA', 'rgba(255, 248, 234, 0.4)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 0.6, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={styles.avatarSection}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onAddPhoto}
          style={styles.avatarTouchable}
        >
          <View style={styles.avatarCircle}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarPhoto} />
            ) : (
              <Ionicons name="person" size={scaleFont(38)} color="#9E9E9E" />
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={scaleFont(11)} color="#FFFFFF" />
            </View>
          </View>
        </TouchableOpacity>

        <Text style={[styles.addPhotoText, { fontSize: scaleFont(10), marginTop: 4 }]}>
          Add Profile Photo
        </Text>
      </View>

      <View style={styles.infoSection}>
        <Text
          numberOfLines={1}
          style={[
            styles.nameText,
            { fontSize: scaleFont(21), color: colors.primary },
          ]}
        >
          {name && name.trim().length > 0 ? name : 'Your Name'}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onEditProfile}
          style={styles.completeProfileRow}
        >
          <View style={styles.pencilBadge}>
            <Ionicons name="pencil" size={scaleFont(10)} color="#D99426" />
          </View>
          <Text
            style={[
              styles.completeProfileText,
              { fontSize: scaleFont(11), marginLeft: 4 },
            ]}
          >
            Complete your profile
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3E5CE',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    position: 'relative',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  diyaDecoration: {
    position: 'absolute',
    right: -10,
    top: 0,
    bottom: 0,
    width: '45%',
    opacity: 0.9,
  },
  diyaImage: {
    width: '100%',
    height: '100%',
  },
  avatarSection: {
    alignItems: 'center',
    marginRight: 12,
    zIndex: 2,
  },
  avatarTouchable: {
    position: 'relative',
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#E6E9EE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  addPhotoText: {
    fontFamily: typography.sansMedium,
    color: '#6E6E73',
  },
  infoSection: {
    flex: 1,
    justifyContent: 'center',
    zIndex: 2,
  },
  nameText: {
    fontFamily: typography.serifBold,
    letterSpacing: -0.2,
  },
  completeProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  pencilBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFF4DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeProfileText: {
    fontFamily: typography.sansMedium,
    color: '#555555',
  },
});
