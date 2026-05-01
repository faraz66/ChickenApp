import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radii, shadow } from '../src/theme';
import { api } from '../src/api';
import { useI18n, formatINR } from '../src/store';

export default function Products() {
  const params = useLocalSearchParams<{ category_id?: string }>();
  const router = useRouter();
  const { t, lang } = useI18n();
  const [categoryId, setCategoryId] = useState<string | undefined>(params.category_id);
  const [freshOnly, setFreshOnly] = useState(false);
  const [sort, setSort] = useState<string | undefined>();
  const [cats, setCats] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.getCategories().then(setCats).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    api.getProducts({ category_id: categoryId, fresh_today: freshOnly || undefined, sort })
      .then(setProducts)
      .finally(() => setLoading(false));
  }, [categoryId, freshOnly, sort]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shop</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Category pills */}
      <FlatList
        data={[{ id: undefined as any, name_en: 'All', name_hi: 'सभी', icon: 'apps' }, ...cats]}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}
        keyExtractor={(i: any) => i.id || 'all'}
        renderItem={({ item }) => {
          const active = categoryId === item.id;
          return (
            <TouchableOpacity
              testID={`filter-cat-${item.id || 'all'}`}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => setCategoryId(item.id)}
            >
              <MaterialCommunityIcons name={item.icon as any} size={14} color={active ? '#FFF' : colors.text} />
              <Text style={[styles.pillText, active && { color: '#FFF' }]}>{lang === 'hi' ? item.name_hi : item.name_en}</Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* Filters */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          testID="fresh-toggle"
          style={[styles.filterChip, freshOnly && styles.filterChipActive]}
          onPress={() => setFreshOnly((v) => !v)}
        >
          <MaterialCommunityIcons name="leaf" size={14} color={freshOnly ? '#FFF' : colors.fresh} />
          <Text style={[styles.filterText, freshOnly && { color: '#FFF' }]}>{t('freshToday')}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="sort-rating" style={[styles.filterChip, sort === 'rating' && styles.filterChipActive]} onPress={() => setSort(sort === 'rating' ? undefined : 'rating')}>
          <MaterialCommunityIcons name="star-outline" size={14} color={sort === 'rating' ? '#FFF' : colors.accent} />
          <Text style={[styles.filterText, sort === 'rating' && { color: '#FFF' }]}>{t('rating')}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="sort-price-asc" style={[styles.filterChip, sort === 'price_asc' && styles.filterChipActive]} onPress={() => setSort(sort === 'price_asc' ? undefined : 'price_asc')}>
          <MaterialCommunityIcons name="arrow-up" size={14} color={sort === 'price_asc' ? '#FFF' : colors.primary} />
          <Text style={[styles.filterText, sort === 'price_asc' && { color: '#FFF' }]}>{t('priceAsc')}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="sort-price-desc" style={[styles.filterChip, sort === 'price_desc' && styles.filterChipActive]} onPress={() => setSort(sort === 'price_desc' ? undefined : 'price_desc')}>
          <MaterialCommunityIcons name="arrow-down" size={14} color={sort === 'price_desc' ? '#FFF' : colors.primary} />
          <Text style={[styles.filterText, sort === 'price_desc' && { color: '#FFF' }]}>{t('priceDesc')}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
          renderItem={({ item: p }) => (
            <TouchableOpacity
              testID={`list-product-${p.id}`}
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
                  <View style={styles.freshPill}>
                    <MaterialCommunityIcons name="leaf" size={10} color="#FFF" />
                    <Text style={styles.freshPillText}>FRESH</Text>
                  </View>
                )}
              </View>
              <Text style={styles.prodName} numberOfLines={2}>{lang === 'hi' ? p.name_hi : p.name_en}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MaterialCommunityIcons name="star" size={12} color={colors.accent} />
                <Text style={styles.rating}>{p.rating.toFixed(1)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatINR(p.price_per_kg)}<Text style={styles.perKg}>/kg</Text></Text>
                {p.mrp_per_kg > p.price_per_kg && <Text style={styles.mrp}>{formatINR(p.mrp_per_kg)}</Text>}
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40, color: colors.textMuted }}>No products match your filters</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgPaper, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontWeight: '700', fontSize: 12, color: colors.text },
  filterBar: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingBottom: 8, flexWrap: 'wrap' },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 11, fontWeight: '700', color: colors.text },
  prodCard: { flex: 1, margin: 4, backgroundColor: colors.bgPaper, borderRadius: radii.md, padding: 10, borderWidth: 1, borderColor: colors.border },
  prodIconWrap: { backgroundColor: colors.bgSubtle, borderRadius: radii.md, padding: 18, alignItems: 'center', justifyContent: 'center', height: 110, marginBottom: 8, position: 'relative', overflow: 'hidden' },
  prodImg: { width: '100%', height: '100%', position: 'absolute', borderRadius: radii.sm },
  freshPill: { position: 'absolute', top: 6, left: 6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.fresh, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  freshPillText: { color: '#FFF', fontSize: 9, fontWeight: '800' },
  prodName: { fontSize: 13, fontWeight: '700', color: colors.text, minHeight: 34 },
  rating: { fontSize: 11, fontWeight: '700', color: colors.text },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  price: { fontSize: 15, fontWeight: '800', color: colors.primary },
  perKg: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  mrp: { fontSize: 12, textDecorationLine: 'line-through', color: colors.textSubtle },
});
