import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, FlatList,
  RefreshControl, Animated, Easing, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, spacing, shadow } from '../../src/theme';
import { api } from '../../src/api';
import { useAuth, useI18n, formatINR } from '../../src/store';

type Banner = { id: string; title: string; subtitle: string; discount: string; bg_color: string; icon: string };
type Category = { id: string; name_en: string; name_hi: string; icon: string };
type Butcher = { id: string; name: string; area: string; rating: number; reviews_count: number; avatar_emoji: string; years: number; image_url?: string };
type Product = { id: string; name_en: string; name_hi: string; icon: string; image_url?: string; price_per_kg: number; mrp_per_kg: number; rating: number; fresh_today: boolean; sold_today: number; butcher_id: string };

function FreshBadge() {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.06, duration: 1000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 1, duration: 1000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start();
  }, [scale]);
  return (
    <Animated.View style={[styles.freshBadge, { transform: [{ scale }] }]}>
      <MaterialCommunityIcons name="leaf" size={10} color="#FFF" />
      <Text style={styles.freshBadgeText}>FRESH</Text>
    </Animated.View>
  );
}

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const { t, lang, setLang } = useI18n();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [butchers, setButchers] = useState<Butcher[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [locality, setLocality] = useState<string>('Mumbai');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [b, c, bu, p, ls] = await Promise.all([
        api.getBanners(), api.getCategories(), api.getButchers(),
        api.getProducts({ sort: 'rating' }), api.getLocalities(),
      ]);
      setBanners(b); setCats(c); setButchers(bu); setProducts(p);
      const loc = ls.find((x: any) => x.id === user?.locality);
      if (loc) setLocality(`${loc.name}, ${loc.city}`);
    } catch (e) { console.log(e); }
  };

  useEffect(() => { load(); }, [user?.locality]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.locPill} testID="location-pill">
          <MaterialCommunityIcons name="map-marker" size={16} color={colors.primary} />
          <Text style={styles.locText} numberOfLines={1}>{locality}</Text>
          <MaterialCommunityIcons name="chevron-down" size={16} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="lang-toggle"
          style={styles.langBtn}
          onPress={() => setLang(lang === 'en' ? 'hi' : 'en')}
        >
          <Text style={styles.langText}>{lang === 'en' ? 'हिं' : 'EN'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="account-btn"
          style={styles.accountBtn}
          onPress={() => router.push('/(tabs)/profile' as any)}
        >
          <MaterialCommunityIcons name="account" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* Banners */}
        <FlatList
          data={banners}
          horizontal
          keyExtractor={(i) => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => (
            <View style={[styles.banner, { backgroundColor: item.bg_color }]}>
              <View style={{ flex: 1 }}>
                <View style={styles.dealChip}><Text style={styles.dealChipText}>{item.discount}</Text></View>
                <Text style={styles.bannerTitle}>{item.title}</Text>
                <Text style={styles.bannerSub}>{item.subtitle}</Text>
              </View>
              <MaterialCommunityIcons name={item.icon as any} size={56} color="#FFFFFF88" />
            </View>
          )}
        />

        {/* Categories */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>{t('categories')}</Text>
          <TouchableOpacity onPress={() => router.push('/products')}>
            <Text style={styles.viewAll}>{t('viewAll')}</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={cats}
          horizontal
          keyExtractor={(i) => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`cat-${item.id}`}
              style={styles.catPill}
              onPress={() => router.push({ pathname: '/products', params: { category_id: item.id } } as any)}
            >
              <View style={styles.catIcon}>
                <MaterialCommunityIcons name={item.icon as any} size={22} color={colors.primary} />
              </View>
              <Text style={styles.catText}>{lang === 'hi' ? item.name_hi : item.name_en}</Text>
            </TouchableOpacity>
          )}
        />

        {/* Featured Shops */}
        <Text style={[styles.sectionTitle, { paddingHorizontal: 16, marginTop: 24 }]}>{t('featuredShops')}</Text>
        <FlatList
          data={butchers}
          horizontal
          keyExtractor={(i) => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 12 }}
          renderItem={({ item }) => (
            <View style={styles.shopCard}>
              {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.shopImg} />
              ) : (
                <View style={styles.shopAvatar}><Text style={{ fontSize: 28 }}>{item.avatar_emoji}</Text></View>
              )}
              <Text style={styles.shopName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.shopArea}>{item.area}</Text>
              <View style={styles.shopRatingRow}>
                <MaterialCommunityIcons name="star" size={12} color={colors.accent} />
                <Text style={styles.shopRating}>{item.rating.toFixed(1)} · {item.years}y</Text>
              </View>
            </View>
          )}
        />

        {/* Top selling */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>{t('topSelling')}</Text>
          <TouchableOpacity onPress={() => router.push('/products')}>
            <Text style={styles.viewAll}>{t('viewAll')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.grid}>
          {products.slice(0, 6).map((p) => (
            <TouchableOpacity
              key={p.id}
              testID={`product-${p.id}`}
              style={styles.prodCard}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } } as any)}
            >
              <View style={styles.prodIconWrap}>
                {p.image_url ? (
                  <Image source={{ uri: p.image_url }} style={styles.prodImg} />
                ) : (
                  <MaterialCommunityIcons name={p.icon as any} size={44} color={colors.primary} />
                )}
                {p.fresh_today && (
                  <View style={{ position: 'absolute', top: 6, left: 6 }}><FreshBadge /></View>
                )}
                <View style={styles.fssaiChip}>
                  <MaterialCommunityIcons name="shield-check-outline" size={10} color={colors.success} />
                  <Text style={styles.fssaiText}>FSSAI</Text>
                </View>
              </View>
              <Text style={styles.prodName} numberOfLines={2}>{lang === 'hi' ? p.name_hi : p.name_en}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <MaterialCommunityIcons name="star" size={12} color={colors.accent} />
                <Text style={styles.rating}>{p.rating.toFixed(1)}</Text>
                <Text style={styles.sold}>· {p.sold_today} sold</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatINR(p.price_per_kg)}<Text style={styles.perKg}>{t('perKg')}</Text></Text>
                {p.mrp_per_kg > p.price_per_kg && (
                  <Text style={styles.mrp}>{formatINR(p.mrp_per_kg)}</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  locPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgPaper, paddingHorizontal: 12, paddingVertical: 10, borderRadius: radii.full, borderWidth: 1, borderColor: colors.border },
  locText: { color: colors.text, fontWeight: '700', flex: 1 },
  langBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  langText: { fontWeight: '800', color: colors.primary },
  accountBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  banner: { width: 300, padding: 18, borderRadius: radii.lg, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  dealChip: { backgroundColor: '#FFFFFF33', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 8 },
  dealChipText: { color: '#FFF', fontWeight: '800', fontSize: 11, letterSpacing: 0.5 },
  bannerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  bannerSub: { color: '#FFFFFFDD', fontSize: 12, marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 24, marginBottom: 12, alignItems: 'flex-end' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  viewAll: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  catPill: { alignItems: 'center', width: 84 },
  catIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, ...shadow.sm },
  catText: { marginTop: 6, fontSize: 12, color: colors.text, fontWeight: '600', textAlign: 'center' },
  shopCard: { width: 140, backgroundColor: colors.bgPaper, padding: 12, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  shopAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  shopImg: { width: '100%', height: 80, borderRadius: radii.sm, marginBottom: 8, backgroundColor: colors.bgSubtle },
  shopName: { fontWeight: '700', color: colors.text, fontSize: 13 },
  shopArea: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  shopRatingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  shopRating: { fontSize: 11, fontWeight: '700', color: colors.text },
  grid: { paddingHorizontal: 12, flexDirection: 'row', flexWrap: 'wrap' },
  prodCard: { width: '50%', padding: 4 },
  prodIconWrap: { backgroundColor: colors.bgPaper, borderRadius: radii.md, padding: 14, alignItems: 'center', justifyContent: 'center', height: 120, borderWidth: 1, borderColor: colors.border, position: 'relative', overflow: 'hidden' },
  prodImg: { width: '100%', height: '100%', borderRadius: radii.sm, position: 'absolute' },
  freshBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.fresh, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  freshBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  fssaiChip: { position: 'absolute', bottom: 6, right: 6, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#E9F5EE', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  fssaiText: { fontSize: 9, fontWeight: '800', color: colors.success },
  prodName: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 8, minHeight: 36 },
  rating: { fontSize: 11, fontWeight: '700', color: colors.text },
  sold: { fontSize: 11, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  price: { fontSize: 15, fontWeight: '800', color: colors.primary },
  perKg: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  mrp: { fontSize: 12, color: colors.textSubtle, textDecorationLine: 'line-through' },
});
