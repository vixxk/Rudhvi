import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { isPujaDateExpired } from '../../../../utils/pujaDateUtils';

export interface SavedPujaItem {
  id: string;
  title: string;
  subtitle?: string;
  templeLocation?: string;
  pujaDate?: string;
  price: number;
  image: any;
  category?: string;
  savedAt?: string;
}

interface SavedPujasViewProps {
  strings: PujaTranslationDictionary;
  savedPujas: SavedPujaItem[];
  onSelectPuja: (pujaId: string) => void;
  onRemovePuja: (pujaId: string) => void;
  onBack: () => void;
  onExploreMore: () => void;
}

export const SavedPujasView: React.FC<SavedPujasViewProps> = ({
  strings,
  savedPujas,
  onSelectPuja,
  onRemovePuja,
  onBack,
  onExploreMore,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  // Automatically filter out any pujas whose date has expired
  const activeSavedPujas = React.useMemo(() => {
    return (savedPujas || []).filter((item) => !isPujaDateExpired(item.pujaDate));
  }, [savedPujas]);

  // Clean up any expired ones from storage if detected
  React.useEffect(() => {
    savedPujas.forEach((item) => {
      if (isPujaDateExpired(item.pujaDate)) {
        onRemovePuja(item.id);
      }
    });
  }, [savedPujas, onRemovePuja]);

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.headerRow, { paddingHorizontal: horizontalPadding, height: scaleHeight(52) }]}>
        <TouchableOpacity
          onPress={onBack}
          style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          Saved Pujas ({activeSavedPujas.length})
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding, paddingBottom: scaleHeight(40) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner Tag */}
        <View style={[styles.infoBanner, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginVertical: scaleHeight(12) }]}>
          <Ionicons name="sparkles" size={scaleFont(16)} color="#B45309" />
          <Text style={[styles.infoBannerText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
            Your bookmarked sacred rituals are saved here. Book your Sankalp whenever you feel the divine calling.
          </Text>
        </View>

        {activeSavedPujas.length === 0 ? (
          <View style={[styles.emptyContainer, { paddingVertical: scaleHeight(60) }]}>
            <View style={[styles.emptyIconRing, { width: scaleWidth(72), height: scaleWidth(72), borderRadius: scaleWidth(36) }]}>
              <Ionicons name="bookmark-outline" size={scaleFont(32)} color="#B45309" />
            </View>
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(18), marginTop: scaleHeight(14) }]}>
              No Saved Pujas Yet 🪷
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6), paddingHorizontal: scaleWidth(24) }]}>
              Explore our consecrated Vedic rituals and tap the bookmark icon on any puja to save it for later.
            </Text>
            <TouchableOpacity
              style={[styles.exploreBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22), paddingHorizontal: scaleWidth(24), marginTop: scaleHeight(20) }]}
              onPress={onExploreMore}
              activeOpacity={0.88}
            >
              <Text style={[styles.exploreBtnText, { fontSize: scaleFont(13.5) }]}>
                Explore Sacred Pujas →
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pujasGrid}>
            {activeSavedPujas.map((item) => (
              <View
                key={item.id}
                style={[styles.pujaCard, { borderRadius: scaleWidth(14), marginBottom: scaleHeight(14) }]}
              >
                <Image source={item.image} style={[styles.cardImage, { width: scaleWidth(110) }]} resizeMode="cover" />

                <View style={[styles.cardContent, { padding: scaleWidth(10) }]}>
                  {/* Title and Remove Button */}
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.cardTitle, { fontSize: scaleFont(14) }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <TouchableOpacity
                      onPress={() => onRemovePuja(item.id)}
                      style={styles.removeBtn}
                      activeOpacity={0.7}
                      accessibilityLabel="Remove from saved"
                    >
                      <Ionicons name="bookmark" size={scaleFont(18)} color="#8B0D18" />
                    </TouchableOpacity>
                  </View>

                  {/* Subtitle / Temple */}
                  <Text style={[styles.cardSubtitle, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]} numberOfLines={1}>
                    {item.templeLocation || item.subtitle || 'Sacred Temple Ritual'}
                  </Text>

                  {/* Price and Book CTA */}
                  <View style={[styles.cardFooter, { marginTop: scaleHeight(10) }]}>
                    <Text style={[styles.cardPrice, { fontSize: scaleFont(13.5) }]}>
                      From ₹{item.price.toLocaleString('en-IN')}
                    </Text>
                    <TouchableOpacity
                      style={[styles.bookBtn, { height: scaleHeight(28), paddingHorizontal: scaleWidth(12), borderRadius: scaleWidth(14) }]}
                      onPress={() => onSelectPuja(item.id)}
                      activeOpacity={0.88}
                    >
                      <Text style={[styles.bookBtnText, { fontSize: scaleFont(11) }]}>
                        {strings.bookNow} →
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  scrollContent: {
    flexGrow: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  infoBannerText: {
    flex: 1,
    color: '#92400E',
    lineHeight: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconRing: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  exploreBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pujasGrid: {
    width: '100%',
  },
  pujaCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardImage: {
    height: '100%',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontWeight: '700',
    color: '#1E293B',
    marginRight: 6,
  },
  removeBtn: {
    padding: 2,
  },
  cardSubtitle: {
    color: '#64748B',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    color: '#800000',
  },
  bookBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

