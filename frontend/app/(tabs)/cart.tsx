import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, spacing, shadow } from '../../src/theme';
import { useCart, useI18n, formatINR, formatGrams, itemLinePrice } from '../../src/store';
import { api } from '../../src/api';

export default function Cart() {
  const router = useRouter();
  const { items, updateQty, remove, subtotal } = useCart();
  const { t, lang } = useI18n();
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [applying, setApplying] = useState(false);
  const [slot, setSlot] = useState<'morning' | 'evening'>('morning');

  const deliveryFee = items.length === 0 ? 0 : (subtotal >= 499 ? 0 : 29);
  const total = subtotal - discount + deliveryFee;

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setApplying(true);
    try {
      const r = await api.validateCoupon(coupon.trim().toUpperCase(), subtotal);
      if (r.valid) { setDiscount(r.discount); setCouponMsg(`Applied: ${r.message}`); }
      else { setDiscount(0); setCouponMsg(r.message); }
    } catch { setCouponMsg('Error applying coupon'); }
    setApplying(false);
  }

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Text style={styles.header}>{t('cart')}</Text>
        <View style={styles.emptyWrap} testID="empty-cart">
          <View style={styles.emptyCircle}>
            <MaterialCommunityIcons name="basket-outline" size={64} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{t('emptyCart')}</Text>
          <Text style={styles.emptySub}>{t('emptyCartSub')}</Text>
          <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/products')}>
            <Text style={styles.shopBtnText}>{t('shopNow')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  function onCheckout() {
    const slotLabel = slot === 'morning' ? t('slotMorning') : t('slotEvening');
    router.push({
      pathname: '/checkout',
      params: {
        subtotal: String(subtotal),
        discount: String(discount),
        deliveryFee: String(deliveryFee),
        total: String(total),
        coupon: coupon.toUpperCase(),
        slot: slotLabel,
      },
    } as any);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>{t('cart')}</Text>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 180 }}>
        {items.map((it) => (
          <View key={`${it.product_id}-${it.weight_g}`} style={styles.itemRow} testID={`cart-item-${it.product_id}`}>
            <View style={styles.itemIcon}>
              <MaterialCommunityIcons name={it.icon as any} size={30} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.itemName}>{lang === 'hi' ? it.name_hi : it.name_en}</Text>
              <Text style={styles.itemMeta}>{formatGrams(it.weight_g)} · {formatINR(it.price_per_kg)}/kg</Text>
              <View style={styles.qtyRow}>
                <TouchableOpacity testID={`qty-dec-${it.product_id}`} style={styles.qtyBtn} onPress={() => updateQty(it.product_id, it.weight_g, it.quantity - 1)}>
                  <MaterialCommunityIcons name="minus" size={16} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{it.quantity}</Text>
                <TouchableOpacity testID={`qty-inc-${it.product_id}`} style={styles.qtyBtn} onPress={() => updateQty(it.product_id, it.weight_g, it.quantity + 1)}>
                  <MaterialCommunityIcons name="plus" size={16} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity testID={`remove-${it.product_id}`} style={{ marginLeft: 10 }} onPress={() => remove(it.product_id, it.weight_g)}>
                  <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.itemPrice}>{formatINR(itemLinePrice(it))}</Text>
          </View>
        ))}

        {/* Coupon */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t('applyCoupon')}</Text>
          <View style={styles.couponRow}>
            <TextInput
              testID="coupon-input"
              style={styles.couponInput}
              placeholder="FRESH20 / NEW50 / WEEKEND100"
              placeholderTextColor={colors.textSubtle}
              value={coupon}
              onChangeText={setCoupon}
              autoCapitalize="characters"
            />
            <TouchableOpacity testID="apply-coupon-btn" style={styles.applyBtn} onPress={applyCoupon} disabled={applying}>
              {applying ? <ActivityIndicator color="#fff" /> : <Text style={styles.applyText}>{t('apply')}</Text>}
            </TouchableOpacity>
          </View>
          {!!couponMsg && <Text style={[styles.couponMsg, { color: discount > 0 ? colors.success : colors.error }]}>{couponMsg}</Text>}
        </View>

        {/* Slot */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t('deliverySlot')}</Text>
          <View style={styles.slotRow}>
            <TouchableOpacity testID="slot-morning" style={[styles.slotBtn, slot === 'morning' && styles.slotBtnActive]} onPress={() => setSlot('morning')}>
              <MaterialCommunityIcons name="weather-sunset-up" size={18} color={slot === 'morning' ? '#FFF' : colors.text} />
              <Text style={[styles.slotText, slot === 'morning' && { color: '#FFF' }]}>{t('slotMorning')}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="slot-evening" style={[styles.slotBtn, slot === 'evening' && styles.slotBtnActive]} onPress={() => setSlot('evening')}>
              <MaterialCommunityIcons name="weather-sunset-down" size={18} color={slot === 'evening' ? '#FFF' : colors.text} />
              <Text style={[styles.slotText, slot === 'evening' && { color: '#FFF' }]}>{t('slotEvening')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summary}>
          <Row label={t('subtotal')} value={formatINR(subtotal)} />
          {discount > 0 && <Row label={t('discount')} value={`- ${formatINR(discount)}`} color={colors.success} />}
          <Row label={t('deliveryFee')} value={deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)} color={deliveryFee === 0 ? colors.success : undefined} />
          <View style={styles.sep} />
          <Row label={t('total')} value={formatINR(total)} bold />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>{t('total')}</Text>
          <Text style={styles.footerTotal}>{formatINR(total)}</Text>
        </View>
        <TouchableOpacity testID="proceed-checkout-btn" style={styles.checkoutBtn} onPress={onCheckout}>
          <Text style={styles.checkoutText}>{t('placeOrder')}</Text>
          <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 }}>
      <Text style={{ color: colors.textMuted, fontSize: bold ? 16 : 14, fontWeight: bold ? '800' : '500' }}>{label}</Text>
      <Text style={{ color: color || colors.text, fontSize: bold ? 18 : 14, fontWeight: bold ? '800' : '700' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { fontSize: 24, fontWeight: '800', color: colors.text, padding: 16 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyCircle: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  emptySub: { color: colors.textMuted, marginTop: 6, textAlign: 'center' },
  shopBtn: { marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: radii.xl },
  shopBtnText: { color: '#FFF', fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgPaper, padding: 12, borderRadius: radii.md, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  itemIcon: { width: 56, height: 56, borderRadius: radii.md, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  itemName: { fontWeight: '700', color: colors.text, fontSize: 14 },
  itemMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF5F0', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.primary },
  qtyText: { fontWeight: '700', minWidth: 20, textAlign: 'center', color: colors.text },
  itemPrice: { fontWeight: '800', color: colors.primary, marginLeft: 8 },
  section: { marginTop: 16 },
  sectionLabel: { fontWeight: '700', color: colors.text, marginBottom: 8, fontSize: 14 },
  couponRow: { flexDirection: 'row', gap: 8 },
  couponInput: { flex: 1, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, paddingHorizontal: 14, paddingVertical: 12, color: colors.text },
  applyBtn: { backgroundColor: colors.primary, paddingHorizontal: 20, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: '#FFF', fontWeight: '700' },
  couponMsg: { fontSize: 12, marginTop: 6, fontWeight: '600' },
  slotRow: { flexDirection: 'row', gap: 10 },
  slotBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border },
  slotBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { color: colors.text, fontWeight: '700' },
  summary: { marginTop: 16, backgroundColor: colors.bgPaper, padding: 16, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  sep: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, backgroundColor: colors.bgPaper, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...shadow.md },
  footerLabel: { color: colors.textMuted, fontSize: 11 },
  footerTotal: { fontSize: 20, fontWeight: '800', color: colors.text },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: radii.xl },
  checkoutText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
