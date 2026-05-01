import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, shadow } from '../../src/theme';
import { useCart, useI18n, formatINR, formatGrams, itemLinePrice } from '../../src/store';
import { api } from '../../src/api';

export default function Cart() {
  const router = useRouter();
  const { items, updateQty, remove, subtotal, itemCount } = useCart();
  const { t, lang } = useI18n();

  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [couponOk, setCouponOk] = useState(false);
  const [applying, setApplying] = useState(false);
  const [slot, setSlot] = useState<'morning' | 'evening'>('morning');

  const deliveryFee = items.length === 0 ? 0 : (subtotal >= 499 ? 0 : 29);
  const total = subtotal - discount + deliveryFee;
  const saved = items.length === 0 ? 0 : (discount + (subtotal >= 499 ? 29 : 0));

  // Fetch product images for items in cart (don't have them cached)
  useEffect(() => {
    const missing = items.filter((it) => !productImages[it.product_id]).map((it) => it.product_id);
    if (missing.length === 0) return;
    (async () => {
      const updates: Record<string, string> = {};
      for (const pid of missing) {
        try {
          const p = await api.getProduct(pid);
          if (p.image_url) updates[pid] = p.image_url;
        } catch {}
      }
      if (Object.keys(updates).length > 0) {
        setProductImages((prev) => ({ ...prev, ...updates }));
      }
    })();
  }, [items]);

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setApplying(true);
    try {
      const r = await api.validateCoupon(coupon.trim().toUpperCase(), subtotal);
      if (r.valid) {
        setDiscount(r.discount); setCouponMsg(`Coupon applied — ${r.message}`); setCouponOk(true);
      } else {
        setDiscount(0); setCouponMsg(r.message); setCouponOk(false);
      }
    } catch { setCouponMsg('Error applying coupon'); setCouponOk(false); }
    setApplying(false);
  }

  function removeCoupon() {
    setCoupon(''); setDiscount(0); setCouponMsg(''); setCouponOk(false);
  }

  function onCheckout() {
    const slotLabel = slot === 'morning' ? t('slotMorning') : t('slotEvening');
    router.push({
      pathname: '/checkout',
      params: {
        subtotal: String(subtotal), discount: String(discount),
        deliveryFee: String(deliveryFee), total: String(total),
        coupon: coupon.toUpperCase(), slot: slotLabel,
      },
    } as any);
  }

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.hdr}>
          <Text style={styles.hdrTitle}>{t('cart')}</Text>
        </View>
        <View style={styles.emptyWrap} testID="empty-cart">
          <View style={styles.emptyCircle}>
            <MaterialCommunityIcons name="basket-outline" size={72} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your basket is empty</Text>
          <Text style={styles.emptySub}>Add fresh chicken cuts from nearby butchers</Text>
          <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/products')} activeOpacity={0.9}>
            <MaterialCommunityIcons name="basket-plus-outline" size={18} color="#FFF" />
            <Text style={styles.shopBtnText}>Browse Shop</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.hdr}>
        <View>
          <Text style={styles.hdrTitle}>{t('cart')}</Text>
          <Text style={styles.hdrSub}>{itemCount} item{itemCount > 1 ? 's' : ''} · Delivering to Bandra West</Text>
        </View>
        {saved > 0 && (
          <View style={styles.savedChip}>
            <MaterialCommunityIcons name="sale" size={12} color={colors.success} />
            <Text style={styles.savedText}>Saved {formatINR(saved)}</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 180 }} showsVerticalScrollIndicator={false}>
        {/* Items */}
        {items.map((it) => {
          const img = productImages[it.product_id];
          return (
            <View key={`${it.product_id}-${it.weight_g}`} style={styles.itemCard} testID={`cart-item-${it.product_id}`}>
              <View style={styles.itemImgWrap}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.itemImg} />
                ) : (
                  <MaterialCommunityIcons name={it.icon as any} size={28} color={colors.primary} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.itemName} numberOfLines={1}>{lang === 'hi' ? it.name_hi : it.name_en}</Text>
                <Text style={styles.itemMeta}>{formatGrams(it.weight_g)} · {formatINR(it.price_per_kg)}/kg</Text>
                <View style={styles.itemBottom}>
                  <View style={styles.qtyPill}>
                    <TouchableOpacity
                      testID={`qty-dec-${it.product_id}`}
                      style={styles.qtyBtn}
                      onPress={() => updateQty(it.product_id, it.weight_g, it.quantity - 1)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons name="minus" size={16} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{it.quantity}</Text>
                    <TouchableOpacity
                      testID={`qty-inc-${it.product_id}`}
                      style={styles.qtyBtn}
                      onPress={() => updateQty(it.product_id, it.weight_g, it.quantity + 1)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons name="plus" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.itemPrice}>{formatINR(itemLinePrice(it))}</Text>
                </View>
              </View>
              <TouchableOpacity
                testID={`remove-${it.product_id}`}
                style={styles.removeBtn}
                onPress={() => remove(it.product_id, it.weight_g)}
              >
                <MaterialCommunityIcons name="close" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          );
        })}

        {/* Free delivery progress */}
        {subtotal < 499 && (
          <View style={styles.freeDelBox}>
            <MaterialCommunityIcons name="truck-fast-outline" size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.freeDelText}>
                Add <Text style={{ fontWeight: '800', color: colors.primary }}>{formatINR(499 - subtotal)}</Text> more for FREE delivery
              </Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.min(100, (subtotal / 499) * 100)}%` }]} />
              </View>
            </View>
          </View>
        )}

        {/* Coupon */}
        <Text style={styles.sectionLabel}>Apply coupon</Text>
        {couponOk ? (
          <View style={styles.couponApplied}>
            <MaterialCommunityIcons name="ticket-confirmation" size={20} color={colors.success} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.couponOkCode}>{coupon.toUpperCase()}</Text>
              <Text style={styles.couponOkMsg}>{couponMsg}</Text>
            </View>
            <TouchableOpacity onPress={removeCoupon}>
              <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.couponRow}>
              <MaterialCommunityIcons name="ticket-percent-outline" size={18} color={colors.textMuted} />
              <TextInput
                testID="coupon-input"
                style={styles.couponInput}
                placeholder="Enter code (FRESH20, NEW50, WEEKEND100)"
                placeholderTextColor={colors.textSubtle}
                value={coupon}
                onChangeText={setCoupon}
                autoCapitalize="characters"
              />
              <TouchableOpacity testID="apply-coupon-btn" style={styles.applyBtn} onPress={applyCoupon} disabled={applying}>
                {applying ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.applyText}>APPLY</Text>}
              </TouchableOpacity>
            </View>
            {!!couponMsg && !couponOk && <Text style={styles.couponError}>{couponMsg}</Text>}
            {/* Suggested coupons */}
            <View style={styles.couponSuggest}>
              {['FRESH20', 'NEW50', 'WEEKEND100'].map((c) => (
                <TouchableOpacity key={c} style={styles.couponSuggestChip} onPress={() => setCoupon(c)}>
                  <Text style={styles.couponSuggestText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Delivery slot */}
        <Text style={styles.sectionLabel}>Delivery slot</Text>
        <View style={styles.slotRow}>
          <TouchableOpacity testID="slot-morning" style={[styles.slotCard, slot === 'morning' && styles.slotCardActive]} onPress={() => setSlot('morning')}>
            <MaterialCommunityIcons name="weather-sunset-up" size={22} color={slot === 'morning' ? colors.primary : colors.textMuted} />
            <Text style={[styles.slotTitle, slot === 'morning' && { color: colors.primary }]}>Morning</Text>
            <Text style={[styles.slotTime, slot === 'morning' && { color: colors.primary, fontWeight: '800' }]}>7 – 9 AM</Text>
            {slot === 'morning' && <View style={styles.slotRadio}><MaterialCommunityIcons name="check" size={12} color="#FFF" /></View>}
          </TouchableOpacity>
          <TouchableOpacity testID="slot-evening" style={[styles.slotCard, slot === 'evening' && styles.slotCardActive]} onPress={() => setSlot('evening')}>
            <MaterialCommunityIcons name="weather-sunset-down" size={22} color={slot === 'evening' ? colors.primary : colors.textMuted} />
            <Text style={[styles.slotTitle, slot === 'evening' && { color: colors.primary }]}>Evening</Text>
            <Text style={[styles.slotTime, slot === 'evening' && { color: colors.primary, fontWeight: '800' }]}>5 – 7 PM</Text>
            {slot === 'evening' && <View style={styles.slotRadio}><MaterialCommunityIcons name="check" size={12} color="#FFF" /></View>}
          </TouchableOpacity>
        </View>

        {/* Bill details */}
        <Text style={styles.sectionLabel}>Bill details</Text>
        <View style={styles.bill}>
          <Row label="Item total" value={formatINR(subtotal)} />
          {discount > 0 && <Row label="Coupon discount" value={`- ${formatINR(discount)}`} color={colors.success} />}
          <Row
            label="Delivery fee"
            value={deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
            color={deliveryFee === 0 ? colors.success : undefined}
            strike={deliveryFee === 0 ? '₹29' : undefined}
          />
          <View style={styles.billSep} />
          <Row label="To Pay" value={formatINR(total)} bold />
          {saved > 0 && (
            <View style={styles.savedBanner}>
              <MaterialCommunityIcons name="celebration" size={14} color={colors.success} />
              <Text style={styles.savedBannerText}>Yay! You're saving {formatINR(saved)} on this order</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating checkout */}
      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerItems}>{itemCount} item{itemCount > 1 ? 's' : ''}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={styles.footerTotal}>{formatINR(total)}</Text>
            {saved > 0 && <Text style={styles.footerSaved}>You save {formatINR(saved)}</Text>}
          </View>
        </View>
        <TouchableOpacity testID="proceed-checkout-btn" style={styles.checkoutBtn} onPress={onCheckout} activeOpacity={0.9}>
          <Text style={styles.checkoutText}>Place Order</Text>
          <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value, color, bold, strike }: { label: string; value: string; color?: string; bold?: boolean; strike?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 5 }}>
      <Text style={{ color: colors.textMuted, fontSize: bold ? 15 : 13, fontWeight: bold ? '800' : '500' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        {strike && <Text style={{ color: colors.textSubtle, fontSize: 12, textDecorationLine: 'line-through' }}>{strike}</Text>}
        <Text style={{ color: color || colors.text, fontSize: bold ? 18 : 14, fontWeight: bold ? '800' : '700' }}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgSubtle },
  hdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: colors.bgPaper, borderBottomWidth: 1, borderBottomColor: colors.border },
  hdrTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  hdrSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  savedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: '#DCFCE7' },
  savedText: { color: colors.success, fontSize: 11, fontWeight: '800' },

  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyCircle: { width: 160, height: 160, borderRadius: 80, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  emptySub: { color: colors.textMuted, marginTop: 6, textAlign: 'center', fontSize: 14 },
  shopBtn: { marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: radii.full, ...shadow.md },
  shopBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },

  itemCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgPaper, padding: 12, borderRadius: radii.lg, marginBottom: 10, ...shadow.sm, position: 'relative' },
  itemImgWrap: { width: 64, height: 64, borderRadius: radii.md, backgroundColor: colors.bgMuted, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  itemImg: { width: '100%', height: '100%' },
  itemName: { fontWeight: '800', color: colors.text, fontSize: 14 },
  itemMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  qtyPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: radii.full, paddingHorizontal: 4 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontWeight: '800', minWidth: 20, textAlign: 'center', color: colors.primary, fontSize: 14 },
  itemPrice: { fontWeight: '800', color: colors.text, fontSize: 15 },
  removeBtn: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.bgMuted, alignItems: 'center', justifyContent: 'center' },

  freeDelBox: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: colors.primarySoft, borderRadius: radii.md, marginTop: 8 },
  freeDelText: { color: colors.text, fontSize: 13 },
  progressBar: { height: 4, backgroundColor: '#FFFFFF', borderRadius: 2, marginTop: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },

  sectionLabel: { fontSize: 13, fontWeight: '800', color: colors.text, marginTop: 24, marginBottom: 10, letterSpacing: 0.3 },

  couponRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.bgPaper, borderRadius: radii.md, paddingHorizontal: 12, paddingVertical: 4, ...shadow.sm },
  couponInput: { flex: 1, paddingVertical: 12, color: colors.text, fontSize: 14 },
  applyBtn: { backgroundColor: colors.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radii.sm },
  applyText: { color: '#FFF', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
  couponError: { color: colors.error, fontSize: 12, marginTop: 6, marginLeft: 4 },
  couponApplied: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#DCFCE7', borderRadius: radii.md, borderWidth: 1, borderColor: colors.success + '44' },
  couponOkCode: { fontWeight: '800', color: colors.success, fontSize: 14, letterSpacing: 0.5 },
  couponOkMsg: { color: colors.text, fontSize: 12, marginTop: 2 },
  couponSuggest: { flexDirection: 'row', gap: 8, marginTop: 10 },
  couponSuggestChip: { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.bgPaper, borderRadius: radii.full, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  couponSuggestText: { fontSize: 11, fontWeight: '700', color: colors.primary, letterSpacing: 0.5 },

  slotRow: { flexDirection: 'row', gap: 10 },
  slotCard: { flex: 1, padding: 16, borderRadius: radii.md, backgroundColor: colors.bgPaper, borderWidth: 2, borderColor: colors.border, alignItems: 'center', position: 'relative', ...shadow.sm },
  slotCardActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  slotTitle: { fontSize: 12, color: colors.textMuted, marginTop: 6, fontWeight: '600' },
  slotTime: { fontSize: 16, color: colors.text, fontWeight: '800', marginTop: 2 },
  slotRadio: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },

  bill: { backgroundColor: colors.bgPaper, padding: 14, borderRadius: radii.md, ...shadow.sm },
  billSep: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  savedBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, padding: 10, borderRadius: radii.sm, backgroundColor: '#DCFCE7' },
  savedBannerText: { color: colors.success, fontSize: 12, fontWeight: '700' },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 20, backgroundColor: colors.bgPaper, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12, ...shadow.lg },
  footerItems: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  footerTotal: { fontSize: 22, fontWeight: '800', color: colors.text },
  footerSaved: { fontSize: 11, color: colors.success, fontWeight: '700' },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 14, borderRadius: radii.full, ...shadow.md },
  checkoutText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
