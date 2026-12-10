import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { colors } from '../../../theme/colors';
import { resolvePujaImageSource } from '../PujaBooking/components/PujaDetailsView';

export interface TestimonialItem {
  id?: string;
  name: string;
  location?: string;
  rating?: number;
  comment: string;
  avatarUrl?: string;
}

interface DevoteeTestimonialsSectionProps {
  title: string;
  testimonials: TestimonialItem[];
  marginTop?: number;
  titleFontSize?: number;
}

function getInitials(name?: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '✦';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export const DevoteeTestimonialsSection: React.FC<DevoteeTestimonialsSectionProps> = ({
  title,
  testimonials,
  marginTop,
  titleFontSize,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  if (!testimonials || testimonials.length === 0) return null;

  return (
    <View style={[styles.section, { marginTop: marginTop ?? scaleHeight(16) }]}>
      <Text
        style={[
          styles.sectionHeading,
          { fontSize: titleFontSize ?? scaleFont(16.5), marginBottom: scaleHeight(10) },
        ]}
      >
        {title}
      </Text>

      <View style={{ gap: scaleHeight(10) }}>
        {testimonials.map((t, idx) => {
          const itemKey = String(t.id || `testimonial-${idx}`);
          const stars = Math.max(1, Math.min(5, Number(t.rating || 5)));
          const resolvedAvatar =
            t.avatarUrl && !failedAvatars[itemKey] ? resolvePujaImageSource(t.avatarUrl) : null;

          return (
            <View
              key={itemKey}
              style={[
                styles.card,
                {
                  width: '100%',
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(14),
                },
              ]}
            >
              {/* Header Row: Avatar + Name/Location + Star Rating Pill */}
              <View style={styles.headerRow}>
                <View style={styles.authorRow}>
                  {resolvedAvatar ? (
                    <Image
                      source={resolvedAvatar}
                      onError={() =>
                        setFailedAvatars((prev) => ({ ...prev, [itemKey]: true }))
                      }
                      style={[
                        styles.avatarImage,
                        {
                          width: scaleWidth(38),
                          height: scaleWidth(38),
                          borderRadius: scaleWidth(19),
                        },
                      ]}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatarCircle,
                        {
                          width: scaleWidth(38),
                          height: scaleWidth(38),
                          borderRadius: scaleWidth(19),
                        },
                      ]}
                    >
                      <Text style={[styles.avatarText, { fontSize: scaleFont(13) }]}>
                        {getInitials(t.name)}
                      </Text>
                    </View>
                  )}

                  <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                    <Text
                      style={[styles.authorName, { fontSize: scaleFont(13.5) }]}
                      numberOfLines={1}
                    >
                      {t.name}
                    </Text>
                    {!!t.location?.trim() && (
                      <View style={styles.locationRow}>
                        <Ionicons
                          name="location-outline"
                          size={scaleFont(11)}
                          color="#8C7A68"
                        />
                        <Text
                          style={[
                            styles.locationText,
                            { fontSize: scaleFont(11), marginLeft: scaleWidth(3) },
                          ]}
                          numberOfLines={1}
                        >
                          {t.location}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <View
                  style={[
                    styles.ratingPill,
                    {
                      paddingHorizontal: scaleWidth(8),
                      paddingVertical: scaleHeight(4),
                      borderRadius: scaleWidth(12),
                      marginLeft: scaleWidth(8),
                    },
                  ]}
                >
                  {Array.from({ length: stars }).map((_, sIdx) => (
                    <Ionicons
                      key={sIdx}
                      name="star"
                      size={scaleFont(11.5)}
                      color="#D97706"
                      style={sIdx > 0 ? { marginLeft: 2 } : undefined}
                    />
                  ))}
                </View>
              </View>

              {/* Quote Body */}
              {!!t.comment?.trim() && (
                <View
                  style={[
                    styles.quoteBox,
                    {
                      marginTop: scaleHeight(10),
                      paddingLeft: scaleWidth(10),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.commentText,
                      { fontSize: scaleFont(12.8), lineHeight: scaleFont(19) },
                    ]}
                  >
                    &ldquo;{t.comment.trim()}&rdquo;
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
  sectionHeading: {
    fontFamily: typography.serifBold,
    color: '#800000',
  },
  card: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1.2,
    borderColor: '#E8D8B8',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    backgroundColor: '#FFF0EC',
    borderWidth: 1,
    borderColor: '#EBC9C2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    backgroundColor: '#FFF0EC',
    borderWidth: 1.2,
    borderColor: '#D99426',
  },
  avatarText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  authorName: {
    fontFamily: typography.sansBold,
    color: '#1F2937',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  locationText: {
    fontFamily: typography.sansMedium,
    color: '#6B5E52',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F3DFB6',
  },
  quoteBox: {
    borderLeftWidth: 2.5,
    borderLeftColor: '#D99426',
  },
  commentText: {
    fontFamily: typography.sansRegular,
    color: '#374151',
    fontStyle: 'italic',
  },
});

export default DevoteeTestimonialsSection;
