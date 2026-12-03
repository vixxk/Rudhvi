import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologyTranslationDictionary } from '../../../../i18n/astrologyTranslations';
import { getAiFeatureTranslation } from '../../../../i18n/aiFeatureTranslations';

interface KundliResultModalProps {
  visible: boolean;
  onClose: () => void;
  chart: any | null;
  strings: AstrologyTranslationDictionary;
  currentLanguage?: string;
}

type ChartTab = 'overview' | 'chart' | 'planets' | 'dasha';

// North-Indian Kundli Diamond coordinates for Houses 1..12 inside a 300x300 viewBox
const HOUSE_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 72 },
  2: { x: 82, y: 34 },
  3: { x: 34, y: 82 },
  4: { x: 75, y: 150 },
  5: { x: 34, y: 218 },
  6: { x: 82, y: 266 },
  7: { x: 150, y: 226 },
  8: { x: 218, y: 266 },
  9: { x: 266, y: 218 },
  10: { x: 224, y: 150 },
  11: { x: 266, y: 82 },
  12: { x: 218, y: 34 },
};

function shortPlanetLabel(name: string): string {
  const n = (name || '').toLowerCase();
  if (n.includes('sun') || n.includes('surya')) return 'Su';
  if (n.includes('moon') || n.includes('chandra')) return 'Mo';
  if (n.includes('mars') || n.includes('mangal')) return 'Ma';
  if (n.includes('mercury') || n.includes('budha')) return 'Me';
  if (n.includes('jupiter') || n.includes('brihaspati')) return 'Ju';
  if (n.includes('venus') || n.includes('shukra')) return 'Ve';
  if (n.includes('saturn') || n.includes('shani')) return 'Sa';
  if (n.includes('rahu')) return 'Ra';
  if (n.includes('ketu')) return 'Ke';
  if (n.includes('asc')) return 'As';
  return name.slice(0, 2);
}

export const KundliResultModal: React.FC<KundliResultModalProps> = ({
  visible,
  onClose,
  chart,
  strings,
  currentLanguage = 'English',
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);
  const [activeTab, setActiveTab] = useState<ChartTab>('overview');

  if (!chart) return null;

  const houses: any[] = Array.isArray(chart.houses) ? chart.houses : [];
  const planets: any[] = Array.isArray(chart.planets) ? chart.planets : [];
  const chartSize = Math.min(scaleWidth(285), 310);

  const tabs: Array<{ id: ChartTab; label: string }> = [
    { id: 'overview', label: aiStrings.overviewTab },
    { id: 'chart', label: aiStrings.chartTab },
    { id: 'planets', label: aiStrings.planetsTab },
    { id: 'dasha', label: aiStrings.dashaDoshaTab },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalCard,
            { borderRadius: scaleWidth(20), maxHeight: '90%' },
          ]}
        >
          {/* Modal Header */}
          <View style={[styles.headerBar, { padding: scaleWidth(16) }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                {strings.kundliResultTitle}
              </Text>
              <Text style={[styles.modalSub, { fontSize: scaleFont(12), marginTop: 2 }]}>
                {chart.name} • {chart.dateOfBirth} • {chart.birthTime} {chart.birthPeriod}
                {chart.birthPlace?.city ? ` • ${chart.birthPlace.city}` : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeIconBtn}>
              <Ionicons name="close" size={scaleFont(22)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Top 3 Tri-Badges */}
          <View style={[styles.triBadgeRow, { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(10) }]}>
            <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8) }]}>
              <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagLagna}</Text>
              <Text numberOfLines={1} style={[styles.triBadgeValue, { fontSize: scaleFont(11.5) }]}>
                {chart.lagna || '—'}
              </Text>
            </View>
            <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8), marginHorizontal: scaleWidth(6) }]}>
              <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagRashi}</Text>
              <Text numberOfLines={1} style={[styles.triBadgeValue, { fontSize: scaleFont(11.5) }]}>
                {chart.rashi || '—'}
              </Text>
            </View>
            <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8) }]}>
              <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagNakshatra}</Text>
              <Text numberOfLines={1} style={[styles.triBadgeValue, { fontSize: scaleFont(11.5) }]}>
                {chart.nakshatra || '—'}{chart.charan ? ` (${chart.charan})` : ''}
              </Text>
            </View>
          </View>

          {/* 4-Tab Bar */}
          <View style={[styles.tabRow, { paddingHorizontal: scaleWidth(14) }]}>
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={[
                    styles.tabBtn,
                    active && styles.tabBtnActive,
                    { paddingVertical: scaleHeight(8) },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabText,
                      active && styles.tabTextActive,
                      { fontSize: scaleFont(12) },
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Scrollable Tab Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: scaleWidth(14), paddingBottom: scaleHeight(22) }}
          >
            {activeTab === 'overview' && (
              <View>
                {/* Birth Panchang */}
                {(chart.panchang || chart.tithi) && (
                  <View style={[styles.sectionCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5) }]}>
                      {aiStrings.panchangHeading}
                    </Text>
                    <View style={styles.kvGrid}>
                      {[
                        ['Tithi', chart.panchang?.tithi || chart.tithi],
                        ['Yog', chart.panchang?.yog || chart.yog],
                        ['Karan', chart.panchang?.karan || chart.karan],
                        ['Sunrise / Sunset', chart.panchang?.sunrise ? `${chart.panchang.sunrise} / ${chart.panchang.sunset}` : ''],
                      ]
                        .filter(([, v]) => Boolean(v))
                        .map(([k, v]) => (
                          <View key={String(k)} style={styles.kvPill}>
                            <Text style={[styles.kvLabel, { fontSize: scaleFont(10) }]}>{k}</Text>
                            <Text style={[styles.kvVal, { fontSize: scaleFont(12) }]}>{v}</Text>
                          </View>
                        ))}
                    </View>
                  </View>
                )}

                {/* Avakhada Chakra */}
                <View style={[styles.sectionCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
                  <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5) }]}>
                    {aiStrings.avakhadaHeading}
                  </Text>
                  <View style={styles.kvGrid}>
                    {[
                      ['Varna', chart.varna],
                      ['Vashya', chart.vashya],
                      ['Yoni', chart.yoni],
                      ['Gan', chart.gan],
                      ['Nadi', chart.nadi],
                      ['Tatva', chart.tatva],
                      ['Paya', chart.paya],
                      ['Alphabet', chart.nameAlphabet],
                    ]
                      .filter(([, v]) => Boolean(v))
                      .map(([k, v]) => (
                        <View key={String(k)} style={styles.kvPill}>
                          <Text style={[styles.kvLabel, { fontSize: scaleFont(10) }]}>{k}</Text>
                          <Text style={[styles.kvVal, { fontSize: scaleFont(12) }]}>{v}</Text>
                        </View>
                      ))}
                  </View>
                </View>

                {/* Ascendant Report */}
                {chart.ascendantReport ? (
                  <View style={[styles.sectionCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}>
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5) }]}>
                      {chart.lagna} Lagna Insights
                    </Text>
                    <Text style={[styles.bodyText, { fontSize: scaleFont(13), lineHeight: scaleFont(19) }]}>
                      {chart.ascendantReport}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            {activeTab === 'chart' && (
              <View>
                {/* Dynamic North-Indian Diamond Chart */}
                <View style={{ alignItems: 'center', marginBottom: scaleHeight(14) }}>
                  <View style={styles.diamondFrame}>
                    <Svg width={chartSize} height={chartSize} viewBox="0 0 300 300">
                      <Rect x="4" y="4" width="292" height="292" fill="#FFFBF2" stroke="#8B0D18" strokeWidth="2.5" />
                      <Line x1="4" y1="4" x2="296" y2="296" stroke="#D4AF37" strokeWidth="1.5" />
                      <Line x1="296" y1="4" x2="4" y2="296" stroke="#D4AF37" strokeWidth="1.5" />
                      <Line x1="150" y1="4" x2="4" y2="150" stroke="#8B0D18" strokeWidth="1.6" />
                      <Line x1="4" y1="150" x2="150" y2="296" stroke="#8B0D18" strokeWidth="1.6" />
                      <Line x1="150" y1="296" x2="296" y2="150" stroke="#8B0D18" strokeWidth="1.6" />
                      <Line x1="296" y1="150" x2="150" y2="4" stroke="#8B0D18" strokeWidth="1.6" />

                      {Array.from({ length: 12 }, (_, idx) => {
                        const houseNum = idx + 1;
                        const h = houses.find((it) => it.houseNumber === houseNum);
                        const coord = HOUSE_COORDS[houseNum];
                        const pLabels = Array.isArray(h?.planets)
                          ? h.planets.map((p: string) => shortPlanetLabel(p)).join(' ')
                          : '';

                        return (
                          <React.Fragment key={houseNum}>
                            <SvgText
                              x={coord.x}
                              y={coord.y - 6}
                              fill="#B45309"
                              fontSize="10"
                              fontWeight="bold"
                              textAnchor="middle"
                            >
                              {h?.signNumber || houseNum}
                            </SvgText>
                            {pLabels ? (
                              <SvgText
                                x={coord.x}
                                y={coord.y + 9}
                                fill="#800000"
                                fontSize="10.5"
                                fontWeight="bold"
                                textAnchor="middle"
                              >
                                {pLabels}
                              </SvgText>
                            ) : null}
                          </React.Fragment>
                        );
                      })}
                    </Svg>
                  </View>
                </View>

                <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5), marginBottom: scaleHeight(8) }]}>
                  {aiStrings.twelveHousesHeading}
                </Text>
                <View style={styles.housesGrid}>
                  {houses.map((h) => (
                    <View key={h.houseNumber} style={[styles.houseCard, { borderRadius: scaleWidth(10), padding: scaleWidth(10) }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={[styles.houseNumText, { fontSize: scaleFont(12) }]}>
                          H{h.houseNumber}
                        </Text>
                        <Text style={[styles.houseSignText, { fontSize: scaleFont(11) }]}>
                          {h.sign}
                        </Text>
                      </View>
                      <Text style={[styles.housePlanetsText, { fontSize: scaleFont(11.5), marginTop: 4 }]}>
                        {h.planets?.length ? h.planets.join(', ') : '—'}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {activeTab === 'planets' && (
              <View>
                {planets.map((p, idx) => (
                  <View key={`${p.name}_${idx}`} style={[styles.planetRowCard, { borderRadius: scaleWidth(10), padding: scaleWidth(12), marginBottom: scaleHeight(8) }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.planetName, { fontSize: scaleFont(14) }]}>{p.name}</Text>
                        {p.isRetrograde && (
                          <View style={styles.retroBadge}>
                            <Text style={[styles.retroText, { fontSize: scaleFont(9.5) }]}>Vakri (R)</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.planetHouse, { fontSize: scaleFont(12) }]}>
                        House {p.house} • {Number(p.normDegree || 0).toFixed(1)}°
                      </Text>
                    </View>
                    <Text style={[styles.planetMeta, { fontSize: scaleFont(12), marginTop: 4 }]}>
                      {p.sign}{p.signLord ? ` (Lord: ${p.signLord})` : ''}{p.nakshatra ? ` • ${p.nakshatra}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'dasha' && (
              <View>
                {/* Manglik Dosha */}
                <View
                  style={[
                    styles.manglikCard,
                    {
                      backgroundColor: chart.manglik?.isManglik ? '#FEF2F2' : '#F0FDF4',
                      borderColor: chart.manglik?.isManglik ? '#FECACA' : '#BBF7D0',
                      borderRadius: scaleWidth(12),
                      padding: scaleWidth(12),
                      marginBottom: scaleHeight(12),
                    },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5), color: chart.manglik?.isManglik ? '#B91C1C' : '#166534' }]}>
                    {aiStrings.manglikStatusHeading}:{' '}
                    {chart.manglik?.isManglik ? `Manglik (${chart.manglik.percentage}%)` : 'Non-Manglik'}
                  </Text>
                  <Text style={[styles.bodyText, { fontSize: scaleFont(13), lineHeight: scaleFont(19) }]}>
                    {chart.manglik?.report}
                  </Text>
                </View>

                {/* Current Vimshottari Dasha */}
                {chart.currentDasha && (
                  <View style={[styles.sectionCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5) }]}>
                      {aiStrings.currentDashaHeading}
                    </Text>
                    {['major', 'minor', 'sub_minor'].map((lvl) => {
                      const d = chart.currentDasha?.[lvl];
                      if (!d) return null;
                      return (
                        <View key={lvl} style={styles.dashaRow}>
                          <Text style={[styles.dashaLevel, { fontSize: scaleFont(12) }]}>
                            {lvl === 'major' ? 'Mahadasha' : lvl === 'minor' ? 'Antardasha' : 'Pratyantardasha'}:{' '}
                            <Text style={{ fontWeight: '700', color: '#800000' }}>{d.planet}</Text>
                          </Text>
                          <Text style={[styles.dashaDate, { fontSize: scaleFont(11) }]}>
                            {d.start} → {d.end}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Major Mahadasha Timeline */}
                {Array.isArray(chart.majorDasha) && chart.majorDasha.length > 0 && (
                  <View style={[styles.sectionCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}>
                    <Text style={[styles.sectionTitle, { fontSize: scaleFont(14.5) }]}>
                      {aiStrings.majorDashaHeading}
                    </Text>
                    {chart.majorDasha.map((d: any, i: number) => (
                      <View key={`${d.planet}_${i}`} style={styles.dashaRow}>
                        <Text style={[styles.dashaLevel, { fontSize: scaleFont(12.5), fontWeight: '700', color: '#800000' }]}>
                          {d.planet}
                        </Text>
                        <Text style={[styles.dashaDate, { fontSize: scaleFont(11.5) }]}>
                          {d.start} — {d.end}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          {/* Footer Close Button */}
          <View style={[styles.footerBar, { padding: scaleWidth(14) }]}>
            <TouchableOpacity
              style={[styles.closeBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
              onPress={onClose}
              activeOpacity={0.88}
            >
              <Text style={[styles.closeBtnText, { fontSize: scaleFont(14) }]}>{strings.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  modalCard: {
    backgroundColor: '#FAFAF7',
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    overflow: 'hidden',
  },
  headerBar: {
    backgroundColor: '#8B0D18',
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: 'serif',
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSub: {
    color: '#FDE68A',
    fontWeight: '600',
  },
  closeIconBtn: {
    padding: 4,
    marginLeft: 8,
  },
  triBadgeRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFE7DA',
  },
  triBadge: {
    flex: 1,
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    alignItems: 'center',
  },
  triBadgeLabel: {
    color: '#B45309',
    fontWeight: '700',
  },
  triBadgeValue: {
    color: '#800000',
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5DDD0',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: '#8B0D18',
  },
  tabText: {
    color: '#64748B',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EADBC8',
  },
  sectionTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    marginBottom: 8,
  },
  kvGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kvPill: {
    width: '48%',
    backgroundColor: '#FAF7F2',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  kvLabel: {
    color: '#A16207',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  kvVal: {
    color: '#1C1917',
    fontWeight: '700',
    marginTop: 2,
  },
  bodyText: {
    color: '#334155',
  },
  diamondFrame: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  housesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  houseCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EADBC8',
  },
  houseNumText: {
    fontWeight: '700',
    color: '#800000',
  },
  houseSignText: {
    color: '#64748B',
    fontStyle: 'italic',
  },
  housePlanetsText: {
    color: '#1C1917',
    fontWeight: '600',
  },
  planetRowCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EADBC8',
  },
  planetName: {
    fontWeight: '700',
    color: '#800000',
  },
  retroBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  retroText: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  planetHouse: {
    color: '#334155',
    fontWeight: '700',
  },
  planetMeta: {
    color: '#64748B',
  },
  manglikCard: {
    borderWidth: 1,
  },
  dashaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFE9',
  },
  dashaLevel: {
    color: '#334155',
  },
  dashaDate: {
    color: '#64748B',
  },
  footerBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFE7DA',
  },
  closeBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

