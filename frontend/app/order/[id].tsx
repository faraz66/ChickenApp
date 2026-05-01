import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Animated, Easing, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radii, shadow } from '../../src/theme';
import { api } from '../../src/api';
import { useI18n, formatINR } from '../../src/store';

const STEPS = ['PACKED', 'PICKED', 'ON_WAY', 'DELIVERED'];

export default function OrderTracking() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const [order, setOrder] = useState<any>(null);
  const [eta, setEta] = useState(0);
  const pinY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pinY, { toValue: -10, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(pinY, { toValue: 0, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start();
  }, [pinY]);

  useEffect(() => {
    api.getOrder(id).then((o) => { setOrder(o); setEta(o.eta_minutes); });
  }, [id]);

  useEffect(() => {
    const i = setInterval(() => setEta((e) => Math.max(0, e - 1)), 60000);
    return () => clearInterval(i);
  }, []);

  async function advance() {
    const r = await api.advanceOrder(id);
    setOrder((o: any) => ({ ...o, status: r.status }));
  }

  if (!order) return <SafeAreaView style={styles.safe}><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></SafeAreaView>;

  const stepIdx = STEPS.indexOf(order.status);
  const labels: Record<string, string> = { PACKED: t('packed'), PICKED: t('picked'), ON_WAY: t('onWay'), DELIVERED: t('delivered') };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/orders')} style={styles.iconBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('tracking')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {fresh === '1' && (
        <View style={styles.successBanner}>
          <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} />
          <Text style={styles.successText}>{t('orderPlaced')} · #{order.short_id}</Text>
        </View>
      )}

      {/* Map */}
      <View style={styles.map}>
        {/* Grid */}
        {[...Array(8)].map((_, i) => (
          <View key={`h${i}`} style={[styles.gridLine, { top: (i + 1) * 24, left: 0, right: 0, height: 1 }]} />
        ))}
        {[...Array(12)].map((_, i) => (
          <View key={`v${i}`} style={[styles.gridLine, { left: (i + 1) * 32, top: 0, bottom: 0, width: 1 }]} />
        ))}
        {/* Path */}
        <View style={styles.pathA} />
        <View style={styles.pathB} />
        <View style={styles.destDot}>
          <MaterialCommunityIcons name="home" size={14} color="#FFF" />
        </View>
        <Animated.View style={[styles.pin, { transform: [{ translateY: pinY }] }]}>
          <Text style={{ fontSize: 22 }}>{order.agent_emoji}</Text>
        </Animated.View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* ETA */}
        <View style={styles.etaCard}>
          <View>
            <Text style={{ color: '#FFE8DE', fontSize: 12, fontWeight: '700' }}>{t('eta')}</Text>
            <Text style={styles.etaBig}>{eta} <Text style={{ fontSize: 18 }}>{t('mins')}</Text></Text>
            <Text style={{ color: '#FFE8DE', fontSize: 12 }}>Slot: {order.delivery_slot}</Text>
          </View>
          <MaterialCommunityIcons name="truck-delivery-outline" size={56} color="#FFFFFF88" />
        </View>

        {/* Steps */}
        <View style={styles.steps}>
          {STEPS.map((s, i) => {
            const done = i <= stepIdx;
            return (
              <View key={s} style={styles.stepRow}>
                <View style={{ alignItems: 'center' }}>
                  <View style={[styles.stepDot, done && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                    {done && <MaterialCommunityIcons name="check" size={14} color="#FFF" />}
                  </View>
                  {i < STEPS.length - 1 && <View style={[styles.stepLine, done && i < stepIdx && { backgroundColor: colors.primary }]} />}
                </View>
                <View style={{ flex: 1, paddingBottom: 20, marginLeft: 12 }}>
                  <Text style={[styles.stepLabel, done && { color: colors.primary, fontWeight: '800' }]}>{labels[s]}</Text>
                  {i === stepIdx && <Text style={styles.stepActive}>In progress...</Text>}
                </View>
              </View>
            );
          })}
        </View>

        {/* Agent */}
        <View style={styles.agent}>
          <View style={styles.agentAvatar}><Text style={{ fontSize: 26 }}>{order.agent_emoji}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.agentLabel}>Delivery Partner</Text>
            <Text style={styles.agentName}>{order.agent_name}</Text>
          </View>
          <TouchableOpacity
            testID="call-agent-btn"
            style={styles.callBtn}
            onPress={() => Linking.openURL(`tel:${order.agent_phone.replace(/\s/g, '')}`)}
          >
            <MaterialCommunityIcons name="phone" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Items summary */}
        <Text style={styles.sectionLabel}>Order summary</Text>
        <View style={styles.card}>
          {order.items.map((it: any, idx: number) => (
            <View key={idx} style={styles.orderItemRow}>
              <MaterialCommunityIcons name={it.icon as any} size={22} color={colors.primary} />
              <Text style={styles.orderItemName}>{it.name_en} · {it.weight_g}g × {it.quantity}</Text>
              <Text style={styles.orderItemPrice}>{formatINR(it.price)}</Text>
            </View>
          ))}
          <View style={styles.sep} />
          <View style={styles.orderItemRow}>
            <Text style={[styles.orderItemName, { fontWeight: '800' }]}>Total</Text>
            <Text style={[styles.orderItemPrice, { color: colors.primary, fontSize: 16 }]}>{formatINR(order.total)}</Text>
          </View>
          <Text style={styles.payMeta}>Paid via {order.payment_method} · {order.payment_status}</Text>
        </View>

        {order.status !== 'DELIVERED' && (
          <TouchableOpacity testID="advance-btn" style={styles.advanceBtn} onPress={advance}>
            <MaterialCommunityIcons name="fast-forward" size={16} color={colors.primary} />
            <Text style={styles.advanceText}>{t('advance')}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  successBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E9F5EE', marginHorizontal: 16, padding: 10, borderRadius: radii.md },
  successText: { color: colors.success, fontWeight: '700' },
  map: { height: 220, backgroundColor: '#D9E6D4', marginHorizontal: 16, marginTop: 12, borderRadius: radii.lg, position: 'relative', overflow: 'hidden' },
  gridLine: { position: 'absolute', backgroundColor: '#C5D7BF' },
  pathA: { position: 'absolute', top: 90, left: 30, width: 180, height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  pathB: { position: 'absolute', top: 90, left: 206, width: 4, height: 60, backgroundColor: colors.primary, borderRadius: 2 },
  destDot: { position: 'absolute', top: 144, left: 196, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pin: { position: 'absolute', top: 74, left: 18, width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', ...shadow.md },
  etaCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primary, padding: 18, borderRadius: radii.lg, marginTop: 14 },
  etaBig: { color: '#FFF', fontSize: 40, fontWeight: '800', marginTop: 2 },
  steps: { marginTop: 20 },
  stepRow: { flexDirection: 'row' },
  stepDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center' },
  stepLine: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2 },
  stepLabel: { fontWeight: '700', color: colors.textMuted },
  stepActive: { color: colors.primary, fontSize: 12, marginTop: 2, fontStyle: 'italic' },
  agent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: colors.bgPaper, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, marginTop: 4 },
  agentAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  agentLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '700' },
  agentName: { fontSize: 16, fontWeight: '800', color: colors.text },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontWeight: '800', color: colors.text, marginTop: 16, marginBottom: 8 },
  card: { backgroundColor: colors.bgPaper, padding: 14, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  orderItemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  orderItemName: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 13 },
  orderItemPrice: { fontWeight: '700', color: colors.text },
  sep: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  payMeta: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  advanceBtn: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: radii.md, borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed' },
  advanceText: { color: colors.primary, fontWeight: '700' },
});
