import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors, radii, shadow } from '../../src/theme';
import { api } from '../../src/api';
import { useCart, useI18n, formatINR, formatGrams } from '../../src/store';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const { t, lang } = useI18n();
  const [p, setP] = useState<any>(null);
  const [weight, setWeight] = useState<number>(1000);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    api.getProduct(id).then((d) => { setP(d); setWeight(d.weights.includes(1000) ? 1000 : d.weights[0]); });
  }, [id]);

  if (!p) return (
    <SafeAreaView style={styles.safe}><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></SafeAreaView>
  );

  const calcPrice = Math.round((p.price_per_kg * weight) / 1000);

  async function handleAdd() {
    if (Platform.OS !== 'web') {
      try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
    }
    add({
      product_id: p.id, name_en: p.name_en, name_hi: p.name_hi, icon: p.icon,
      price_per_kg: p.price_per_kg, weight_g: weight, quantity: 1, butcher_id: p.butcher_id,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/(tabs)/cart')}>
          <MaterialCommunityIcons name="basket-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroCircle}>
            {p.image_url ? (
              <Image source={{ uri: p.image_url }} style={styles.heroImg} />
            ) : (
              <MaterialCommunityIcons name={p.icon as any} size={120} color={colors.primary} />
            )}
          </View>
          <View style={styles.badgeRow}>
            {p.fresh_today && (
              <View style={[styles.badge, { backgroundColor: colors.fresh }]}>
                <MaterialCommunityIcons name="leaf" size={12} color="#FFF" />
                <Text style={styles.badgeText}>{t('freshBadge')}</Text>
              </View>
            )}
            <View style={[styles.badge, { backgroundColor: '#E9F5EE' }]}>
              <MaterialCommunityIcons name="shield-check-outline" size={12} color={colors.success} />
              <Text style={[styles.badgeText, { color: colors.success }]}>{t('fssai')}</Text>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <Text style={styles.title}>{lang === 'hi' ? p.name_hi : p.name_en}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <MaterialCommunityIcons name="star" size={14} color={colors.accent} />
            <Text style={{ fontWeight: '700', color: colors.text }}>{p.rating.toFixed(1)}</Text>
            <Text style={{ color: colors.textMuted }}>({p.reviews_count} reviews)</Text>
            <Text style={{ color: colors.textMuted }}>· {p.sold_today} sold today</Text>
          </View>

          <View style={styles.priceBox}>
            <View>
              <Text style={styles.priceBig}>{formatINR(calcPrice)}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>for {formatGrams(weight)} · {formatINR(p.price_per_kg)}/kg</Text>
            </View>
            {p.mrp_per_kg > p.price_per_kg && (
              <View style={styles.discChip}>
                <Text style={styles.discText}>{Math.round((1 - p.price_per_kg / p.mrp_per_kg) * 100)}% OFF</Text>
              </View>
            )}
          </View>

          {/* Weight */}
          <Text style={styles.sectionLabel}>{t('weight')}</Text>
          <View style={styles.wRow}>
            {p.weights.map((w: number) => (
              <TouchableOpacity
                key={w}
                testID={`weight-${w}`}
                style={[styles.wBtn, weight === w && styles.wBtnActive]}
                onPress={() => setWeight(w)}
              >
                <Text style={[styles.wText, weight === w && { color: '#FFF' }]}>{formatGrams(w)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* About */}
          <Text style={styles.sectionLabel}>About</Text>
          <Text style={styles.about}>{p.about}</Text>

          {/* Nutrition */}
          <Text style={styles.sectionLabel}>{t('nutrition')}</Text>
          <View style={styles.nutRow}>
            {Object.entries(p.nutrition).map(([k, v]) => (
              <View key={k} style={styles.nutChip}>
                <Text style={styles.nutV}>{String(v)}{k === 'calories' ? '' : 'g'}</Text>
                <Text style={styles.nutK}>{k}</Text>
              </View>
            ))}
          </View>

          {/* Butcher */}
          {p.butcher && (
            <>
              <Text style={styles.sectionLabel}>Butcher</Text>
              <View style={styles.butcher}>
                <View style={styles.butAvatar}><Text style={{ fontSize: 28 }}>{p.butcher.avatar_emoji}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.butName}>{p.butcher.name}</Text>
                  <Text style={styles.butArea}>{p.butcher.area} · {p.butcher.years}y experience</Text>
                  <Text style={styles.butAbout} numberOfLines={2}>{p.butcher.about}</Text>
                </View>
              </View>
            </>
          )}

          {/* Reviews */}
          {p.reviews?.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('reviews')}</Text>
              {p.reviews.map((r: any) => (
                <View key={r.id} style={styles.review}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontWeight: '800', color: colors.text }}>{r.user_name}</Text>
                    <View style={{ flexDirection: 'row', gap: 2 }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <MaterialCommunityIcons key={i} name={i <= r.rating ? 'star' : 'star-outline'} size={12} color={colors.accent} />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.reviewText}>{r.comment}</Text>
                </View>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>Total</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{formatINR(calcPrice)}</Text>
        </View>
        <TouchableOpacity
          testID="add-to-cart-btn"
          style={[styles.addBtn, added && { backgroundColor: colors.success }]}
          onPress={handleAdd}
        >
          <MaterialCommunityIcons name={added ? 'check' : 'basket-plus-outline'} size={18} color="#FFF" />
          <Text style={styles.addText}>{added ? 'Added!' : t('addToCart')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  hero: { alignItems: 'center', paddingVertical: 16 },
  heroCircle: { width: 220, height: 220, borderRadius: 110, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  heroImg: { width: '100%', height: '100%' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#FFF' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, padding: 14, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border },
  priceBig: { fontSize: 26, fontWeight: '800', color: colors.primary },
  discChip: { backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  discText: { fontWeight: '800', color: colors.onAccent, fontSize: 12 },
  sectionLabel: { fontWeight: '800', color: colors.text, marginTop: 18, marginBottom: 10, fontSize: 14 },
  wRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  wBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radii.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgPaper },
  wBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  wText: { fontWeight: '700', color: colors.text },
  about: { color: colors.textMuted, lineHeight: 20 },
  nutRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  nutChip: { minWidth: 74, padding: 10, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  nutV: { fontSize: 16, fontWeight: '800', color: colors.primary },
  nutK: { fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', marginTop: 2 },
  butcher: { flexDirection: 'row', gap: 12, padding: 12, backgroundColor: colors.bgPaper, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  butAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  butName: { fontWeight: '800', color: colors.text },
  butArea: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  butAbout: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  review: { padding: 12, backgroundColor: colors.bgPaper, borderRadius: radii.md, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  reviewText: { color: colors.textMuted, marginTop: 4 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 24, backgroundColor: colors.bgPaper, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', ...shadow.md },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: radii.xl },
  addText: { color: '#FFF', fontWeight: '800' },
});
