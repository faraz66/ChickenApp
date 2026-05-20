import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Image, TextInput, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import { colors, radii, shadow } from '../src/theme';
import { api } from '../src/api';
import { useI18n, formatINR } from '../src/store';

type SortKey = 'rating' | 'price_asc' | 'price_desc' | undefined;

const SORT_LABELS: Record<string, string> = {
  rating: 'Top Rated',
  price_asc: 'Price ↑',
  price_desc: 'Price ↓',
};

export default function Products() {
  const params = useLocalSearchParams<{ category_id?: string; search?: string }>();
  const router = useRouter();
  const { t, lang } = useI18n();
  const [categoryId, setCategoryId] = useState<string | undefined>(params.category_id);
  const [freshOnly, setFreshOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>();
  const [cats, setCats] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.search || '');
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation;
    let soundObj: Audio.Sound | null = null;

    async function playSound() {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require('../assets/audio/stefan_grace-rooster-233738.mp3')
        );
        soundObj = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            sound.unloadAsync();
          }
        });
        await sound.playAsync();
      } catch (e) {
        console.log('Sound error', e);
      }
    }

    if (loading) {
      playSound();
      anim = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.2, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) })
        ])
      );
      anim.start();
    } else {
      scaleAnim.setValue(1);
    }

    return () => {
      anim?.stop();
    };
  }, [loading]);

  useEffect(() => { api.getCategories().then(setCats).catch(() => { }); }, []);

  useEffect(() => {
    setLoading(true);
    api.getProducts({
      category_id: categoryId,
      fresh_today: freshOnly || undefined,
      sort,
      search: search.trim() || undefined,
    })
      .then(setProducts)
      .finally(() => setLoading(false));
  }, [categoryId, freshOnly, sort, search]);

  function clearFilters() {
    setCategoryId(undefined);
    setFreshOnly(false);
    setSort(undefined);
    setSearch('');
  }

  const activeFilterCount = (categoryId ? 1 : 0) + (freshOnly ? 1 : 0) + (sort ? 1 : 0) + (search ? 1 : 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shop</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={18} color={colors.textMuted} />
        <TextInput
          testID="search-input"
          style={styles.searchInput}
          placeholder="Search chicken cuts, keema, curry..."
          placeholderTextColor={colors.textSubtle}
          value={search}
          onChangeText={setSearch}
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.creativeLoader}>
          <View style={styles.loaderWrapper}>
            <View style={styles.chickenInner}>
              <Animated.Image 
                source={require('../assets/images/real-white-chicken.png')}
                style={{ width: 60, height: 60, transform: [{ scale: scaleAnim }] }}
                resizeMode="contain"
              />
            </View>
          </View>
          <Text style={styles.loaderText}>Fetching fresh cuts...</Text>
        </View>
      ) : (
        <>
          {/* Category strip (horizontal scroll, fixed small height) */}
          <View style={styles.catBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 12, gap: 8, alignItems: 'center' }}
            >
              <TouchableOpacity
                testID="filter-cat-all"
                style={[styles.catPill, !categoryId && styles.catPillActive]}
                onPress={() => setCategoryId(undefined)}
              >
                <MaterialCommunityIcons name="apps" size={14} color={!categoryId ? '#FFF' : colors.text} />
                <Text style={[styles.catText, !categoryId && { color: '#FFF' }]}>All</Text>
              </TouchableOpacity>
              {cats.map((item) => {
                const active = categoryId === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    testID={`filter-cat-${item.id}`}
                    style={[styles.catPill, active && styles.catPillActive]}
                    onPress={() => setCategoryId(item.id)}
                  >
                    <MaterialCommunityIcons name={item.icon as any} size={14} color={active ? '#FFF' : colors.primary} />
                    <Text style={[styles.catText, active && { color: '#FFF' }]}>
                      {lang === 'hi' ? item.name_hi : item.name_en}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Sort / filter row */}
          <View style={styles.filterBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16, alignItems: 'center' }}
            >
              <TouchableOpacity
                testID="fresh-toggle"
                style={[styles.chip, freshOnly && styles.chipActive]}
                onPress={() => setFreshOnly((v) => !v)}
              >
                <MaterialCommunityIcons name="leaf" size={13} color={freshOnly ? '#FFF' : colors.fresh} />
                <Text style={[styles.chipText, freshOnly && { color: '#FFF' }]}>Fresh Today</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="sort-rating"
                style={[styles.chip, sort === 'rating' && styles.chipActive]}
                onPress={() => setSort(sort === 'rating' ? undefined : 'rating')}
              >
                <MaterialCommunityIcons name="star" size={13} color={sort === 'rating' ? '#FFF' : colors.accent} />
                <Text style={[styles.chipText, sort === 'rating' && { color: '#FFF' }]}>Top Rated</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="sort-price-asc"
                style={[styles.chip, sort === 'price_asc' && styles.chipActive]}
                onPress={() => setSort(sort === 'price_asc' ? undefined : 'price_asc')}
              >
                <MaterialCommunityIcons name="arrow-up" size={13} color={sort === 'price_asc' ? '#FFF' : colors.primary} />
                <Text style={[styles.chipText, sort === 'price_asc' && { color: '#FFF' }]}>Price ↑</Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="sort-price-desc"
                style={[styles.chip, sort === 'price_desc' && styles.chipActive]}
                onPress={() => setSort(sort === 'price_desc' ? undefined : 'price_desc')}
              >
                <MaterialCommunityIcons name="arrow-down" size={13} color={sort === 'price_desc' ? '#FFF' : colors.primary} />
                <Text style={[styles.chipText, sort === 'price_desc' && { color: '#FFF' }]}>Price ↓</Text>
              </TouchableOpacity>

              {activeFilterCount > 0 && (
                <TouchableOpacity testID="clear-filters" style={styles.clearBtn} onPress={clearFilters}>
                  <MaterialCommunityIcons name="close" size={12} color={colors.error} />
                  <Text style={styles.clearText}>Clear ({activeFilterCount})</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          {/* Results count */}
          <View style={styles.resultsRow}>
            <Text style={styles.resultsText}>
              {loading ? 'Loading...' : `${products.length} product${products.length !== 1 ? 's' : ''}`}
              {categoryId && cats.find((c) => c.id === categoryId) && ` · ${cats.find((c) => c.id === categoryId).name_en}`}
            </Text>
          </View>

          {/* Grid */}
          <FlatList
            data={products}
            keyExtractor={(p) => p.id}
            numColumns={2}
            contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 24 }}
            columnWrapperStyle={{ gap: 8 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: p }) => (
              <TouchableOpacity
                testID={`list-product-${p.id}`}
                style={styles.prodCard}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } } as any)}
                activeOpacity={0.85}
              >
                <View style={styles.prodImgWrap}>
                  {p.image_url ? (
                    <Image source={{ uri: p.image_url }} style={styles.prodImg} />
                  ) : (
                    <View style={styles.prodFallback}>
                      <MaterialCommunityIcons name={p.icon as any} size={44} color={colors.primary} />
                    </View>
                  )}
                  {p.fresh_today && (
                    <View style={styles.freshPill}>
                      <MaterialCommunityIcons name="leaf" size={10} color="#FFF" />
                      <Text style={styles.freshPillText}>FRESH</Text>
                    </View>
                  )}
                  {p.mrp_per_kg > p.price_per_kg && (
                    <View style={styles.discChip}>
                      <Text style={styles.discText}>
                        {Math.round((1 - p.price_per_kg / p.mrp_per_kg) * 100)}% OFF
                      </Text>
                    </View>
                  )}
                </View>
                <View style={{ padding: 10 }}>
                  <Text style={styles.prodName} numberOfLines={2}>{lang === 'hi' ? p.name_hi : p.name_en}</Text>
                  <View style={styles.metaRow}>
                    <MaterialCommunityIcons name="star" size={12} color={colors.accent} />
                    <Text style={styles.rating}>{p.rating.toFixed(1)}</Text>
                    <Text style={styles.sold}>· {p.sold_today} sold</Text>
                  </View>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>{formatINR(p.price_per_kg)}<Text style={styles.perKg}>/kg</Text></Text>
                    {p.mrp_per_kg > p.price_per_kg && (
                      <Text style={styles.mrp}>{formatINR(p.mrp_per_kg)}</Text>
                    )}
                  </View>
                  <View style={styles.fssaiRow}>
                    <MaterialCommunityIcons name="shield-check-outline" size={10} color={colors.success} />
                    <Text style={styles.fssaiText}>FSSAI Certified</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={styles.emptyCircle}>
                  <MaterialCommunityIcons name="basket-off-outline" size={56} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No products found</Text>
                <Text style={styles.emptySub}>Try adjusting your filters or search</Text>
                {activeFilterCount > 0 && (
                  <TouchableOpacity style={styles.emptyBtn} onPress={clearFilters}>
                    <Text style={styles.emptyBtnText}>Clear filters</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },

  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 4, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.bgPaper, borderRadius: radii.full, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },

  catBar: { height: 44, marginBottom: 8 },
  catPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 32, borderRadius: 16, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border },
  catPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontSize: 12, fontWeight: '700', color: colors.text },

  filterBar: { height: 40, marginBottom: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.text },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.error, backgroundColor: '#FDECEC' },
  clearText: { fontSize: 11, fontWeight: '700', color: colors.error },

  resultsRow: { paddingHorizontal: 16, paddingVertical: 8 },
  resultsText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },

  prodCard: { flex: 1, backgroundColor: colors.bgPaper, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  prodImgWrap: { height: 130, backgroundColor: colors.bgSubtle, position: 'relative' },
  prodImg: { width: '100%', height: '100%' },
  prodFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  freshPill: { position: 'absolute', top: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.fresh, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  freshPillText: { color: '#FFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  discChip: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.accent, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  discText: { color: colors.onAccent, fontSize: 9, fontWeight: '800' },
  prodName: { fontSize: 13, fontWeight: '700', color: colors.text, minHeight: 34, lineHeight: 17 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  rating: { fontSize: 11, fontWeight: '700', color: colors.text },
  sold: { fontSize: 11, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 },
  price: { fontSize: 16, fontWeight: '800', color: colors.primary },
  perKg: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  mrp: { fontSize: 12, textDecorationLine: 'line-through', color: colors.textSubtle },
  fssaiRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  fssaiText: { fontSize: 10, fontWeight: '700', color: colors.success },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  emptySub: { color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  emptyBtn: { marginTop: 18, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: colors.primary, borderRadius: radii.full },
  emptyBtnText: { color: '#FFF', fontWeight: '700' },
  creativeLoader: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  loaderWrapper: { position: 'relative', alignItems: 'center', justifyContent: 'center', width: 90, height: 90 },
  chickenInner: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  loaderText: { marginTop: 20, fontSize: 16, fontWeight: '800', color: colors.primary },
});
