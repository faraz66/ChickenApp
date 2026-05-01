import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, shadow } from '../src/theme';
import { api } from '../src/api';
import { formatINR } from '../src/store';

const STATUS_SEQ = ['PACKED', 'PICKED', 'ON_WAY', 'DELIVERED'];

export default function AdminPanel() {
  const router = useRouter();
  const [tab, setTab] = useState<'orders' | 'inventory' | 'stats'>('stats');
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [freshAll, setFreshAll] = useState(true);

  async function load() {
    setLoading(true);
    const [s, o, p] = await Promise.all([api.adminStats(), api.listOrders(), api.getProducts({})]);
    setStats(s); setOrders(o); setProducts(p);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function advance(id: string) { await api.advanceOrder(id); load(); }
  async function toggleStock(id: string, cur: boolean) {
    setProducts((prev) => prev.map((p) => p.id === id ? { ...p, in_stock: !cur } : p));
    await api.adminToggleStock(id, !cur);
  }
  async function updatePrice(id: string, price: number) {
    setProducts((prev) => prev.map((p) => p.id === id ? { ...p, price_per_kg: price } : p));
    await api.adminUpdatePrice(id, price);
  }
  async function toggleFreshAll(v: boolean) {
    setFreshAll(v);
    await api.adminFreshAll(v);
    load();
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <MaterialCommunityIcons name="chevron-left" size={22} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>Butcher Admin</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>ChickenBazaar · Operations</Text>
          </View>
        </View>
        <View style={styles.freshToggle}>
          <MaterialCommunityIcons name="leaf" size={14} color={colors.fresh} />
          <Text style={{ fontWeight: '700', fontSize: 11, color: colors.text }}>Fresh stock</Text>
          <Switch testID="admin-fresh-all" value={freshAll} onValueChange={toggleFreshAll} trackColor={{ true: colors.primary, false: colors.border }} />
        </View>
      </View>

      <View style={styles.tabs}>
        {(['stats', 'orders', 'inventory'] as const).map((x) => (
          <TouchableOpacity
            key={x}
            testID={`admin-tab-${x}`}
            style={[styles.tab, tab === x && styles.tabActive]}
            onPress={() => setTab(x)}
          >
            <Text style={[styles.tabText, tab === x && { color: '#FFF' }]}>{x.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : tab === 'stats' ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={styles.kpiGrid}>
            <Kpi label="Revenue" value={formatINR(stats?.revenue || 0)} icon="cash-multiple" color={colors.primary} />
            <Kpi label="Total Orders" value={String(stats?.total_orders || 0)} icon="receipt-text" color={colors.accentDark} />
            <Kpi label="Delivered" value={String(stats?.delivered || 0)} icon="truck-check-outline" color={colors.success} />
            <Kpi label="In Stock" value={`${stats?.in_stock || 0}/${stats?.products || 0}`} icon="package-variant" color={colors.primaryDark} />
          </View>
          <Text style={styles.sectionLabel}>Live Order Queue</Text>
          {orders.slice(0, 5).map((o) => (
            <View key={o.id} style={styles.orderCard}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>#{o.short_id} · {formatINR(o.total)}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{o.items.length} items · {o.delivery_slot}</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: colors.primary + '20' }]}>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>{o.status}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : tab === 'orders' ? (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item: o }) => (
            <View style={styles.orderRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>#{o.short_id}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{o.items.length} items · {o.payment_method} · {formatINR(o.total)}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>{o.address.flat}, {o.address.building} · {o.address.pincode}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <View style={[styles.statusPill, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>{o.status}</Text>
                </View>
                {o.status !== 'DELIVERED' && (
                  <TouchableOpacity testID={`adv-${o.short_id}`} style={styles.advanceSmall} onPress={() => advance(o.id)}>
                    <Text style={styles.advanceSmallText}>Advance →</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.textMuted, marginTop: 40 }}>No orders yet</Text>}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item: p }) => (
            <View style={styles.invRow}>
              <MaterialCommunityIcons name={p.icon as any} size={28} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text, fontSize: 13 }}>{p.name_en}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{p.butcher_id} · ★{p.rating}</Text>
              </View>
              <TextInput
                testID={`price-${p.id}`}
                style={styles.priceInput}
                value={String(p.price_per_kg)}
                onChangeText={(v) => { const n = parseInt(v || '0'); if (!isNaN(n)) updatePrice(p.id, n); }}
                keyboardType="number-pad"
              />
              <Switch
                testID={`stock-${p.id}`}
                value={p.in_stock}
                onValueChange={() => toggleStock(p.id, p.in_stock)}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function Kpi({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <View style={[styles.kpi, { borderLeftColor: color }]}>
      <MaterialCommunityIcons name={icon as any} size={22} color={color} />
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, backgroundColor: colors.bgPaper, borderBottomWidth: 1, borderBottomColor: colors.border },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  freshToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.bgSubtle },
  tabs: { flexDirection: 'row', padding: 12, gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontWeight: '800', fontSize: 12, color: colors.text, letterSpacing: 0.5 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { width: '48%', padding: 14, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, ...shadow.sm },
  kpiLabel: { color: colors.textMuted, marginTop: 8, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  kpiValue: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  sectionLabel: { fontWeight: '800', color: colors.text, marginTop: 20, marginBottom: 10 },
  orderCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.bgPaper, borderRadius: radii.md, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  orderRow: { flexDirection: 'row', gap: 12, padding: 14, backgroundColor: colors.bgPaper, borderRadius: radii.md, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  advanceSmall: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  advanceSmallText: { color: '#FFF', fontWeight: '700', fontSize: 11 },
  invRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: colors.bgPaper, borderRadius: radii.md, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  priceInput: { width: 60, paddingHorizontal: 8, paddingVertical: 6, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border, textAlign: 'center', fontWeight: '700', color: colors.primary },
});
