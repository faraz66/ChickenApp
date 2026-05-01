import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, radii, shadow } from '../../src/theme';
import { useAuth, useCart, useI18n, formatINR } from '../../src/store';
import { api } from '../../src/api';

export default function Orders() {
  const router = useRouter();
  const { user } = useAuth();
  const { add } = useCart();
  const { t, lang } = useI18n();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const data = await api.listOrders(user.id);
      setOrders(data);
    } finally { setLoading(false); }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const statusColor: Record<string, string> = {
    PACKED: colors.accentDark, PICKED: colors.accent, ON_WAY: colors.primary, DELIVERED: colors.success,
  };
  const statusLabel: Record<string, string> = {
    PACKED: t('packed'), PICKED: t('picked'), ON_WAY: t('onWay'), DELIVERED: t('delivered'),
  };

  async function reorder(o: any) {
    for (const it of o.items) {
      const p = await api.getProduct(it.product_id).catch(() => null);
      if (!p) continue;
      add({
        product_id: p.id, name_en: p.name_en, name_hi: p.name_hi, icon: p.icon,
        price_per_kg: p.price_per_kg, weight_g: it.weight_g, quantity: it.quantity, butcher_id: p.butcher_id,
      });
    }
    router.push('/(tabs)/cart');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>{t('orders')}</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : orders.length === 0 ? (
        <View style={styles.empty} testID="empty-orders">
          <View style={styles.emptyCircle}>
            <MaterialCommunityIcons name="receipt-text-outline" size={60} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{t('noOrders')}</Text>
          <Text style={styles.emptySub}>{t('noOrdersSub')}</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`order-${item.short_id}`}
              style={styles.card}
              onPress={() => router.push({ pathname: '/order/[id]', params: { id: item.id } } as any)}
            >
              <View style={styles.cardRow}>
                <Text style={styles.orderId}>#{item.short_id}</Text>
                <View style={[styles.statusPill, { backgroundColor: statusColor[item.status] + '20' }]}>
                  <Text style={[styles.statusText, { color: statusColor[item.status] }]}>{statusLabel[item.status]}</Text>
                </View>
              </View>
              <View style={styles.iconsRow}>
                {item.items.slice(0, 4).map((it: any, idx: number) => (
                  <View key={idx} style={styles.itemBubble}>
                    <MaterialCommunityIcons name={it.icon as any} size={22} color={colors.primary} />
                  </View>
                ))}
                {item.items.length > 4 && (
                  <View style={[styles.itemBubble, { backgroundColor: colors.border }]}>
                    <Text style={{ fontWeight: '800', color: colors.text }}>+{item.items.length - 4}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.itemsText} numberOfLines={2}>
                {item.items.map((x: any) => x.name_en).join(', ')}
              </Text>
              <View style={styles.footerRow}>
                <View>
                  <Text style={styles.metaLabel}>{t('total')}</Text>
                  <Text style={styles.total}>{formatINR(item.total)}</Text>
                </View>
                <TouchableOpacity testID={`reorder-${item.short_id}`} style={styles.reorderBtn} onPress={() => reorder(item)}>
                  <MaterialCommunityIcons name="refresh" size={14} color="#FFF" />
                  <Text style={styles.reorderText}>{t('reorder')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { fontSize: 24, fontWeight: '800', color: colors.text, padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyCircle: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  emptySub: { color: colors.textMuted, marginTop: 6, textAlign: 'center' },
  card: { backgroundColor: colors.bgPaper, padding: 14, borderRadius: radii.md, marginBottom: 12, borderWidth: 1, borderColor: colors.border, ...shadow.sm },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '800', color: colors.text, fontSize: 14 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 },
  statusText: { fontWeight: '800', fontSize: 11, letterSpacing: 0.5 },
  iconsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  itemBubble: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  itemsText: { color: colors.textMuted, marginTop: 8, fontSize: 12 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  metaLabel: { color: colors.textMuted, fontSize: 11 },
  total: { fontSize: 18, fontWeight: '800', color: colors.primary },
  reorderBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.full },
  reorderText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
});
