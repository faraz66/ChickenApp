import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Image, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
      if (Object.keys(updates).length > 0) setProductImages((prev) => ({ ...prev, ...updates }));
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

  function removeCoupon() { setCoupon(''); setDiscount(0); setCouponMsg(''); setCouponOk(false); }

  function onCheckout() {
    const slotLabel = slot === 'morning' ? t('slotMorning') : t('slotEvening');
    router.push({
      pathname: '/checkout',
      params: { subtotal: String(subtotal), discount: String(discount), deliveryFee: String(deliveryFee), total: String(total), coupon: coupon.toUpperCase(), slot: slotLabel },
    } as any);
  }

  /* ── Empty State ── */
  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <LinearGradient colors={['#EF4444', '#B91C1C']} style={styles.hdrGrad}>
          <View style={{ width: 44 }} />
          <View style={styles.hdrCenter}>
            <Text style={styles.hdrTitle}>{lang === 'hi' ? 'चेकआउट' : 'Checkout'}</Text>
          </View>
          <View style={{ width: 44 }} />
        </LinearGradient>
        <View style={styles.emptyWrap} testID="empty-cart">
          <View style={styles.emptyCircle}>
            <Text style={{ fontSize: 64 }}>🛒</Text>
          </View>
          <Text style={styles.emptyTitle}>{t('emptyCart')}</Text>
          <Text style={styles.emptySub}>{t('emptyCartSub')}</Text>
          <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/products')} activeOpacity={0.9}>
            <MaterialCommunityIcons name="basket-plus-outline" size={18} color="#FFF" />
            <Text style={styles.shopBtnText}>{t('shopNow')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Header ── */}
      <LinearGradient colors={['#EF4444', '#B91C1C']} style={styles.hdrGrad}>
        <View style={{ width: 44 }} />
        <View style={styles.hdrCenter}>
          <Text style={styles.hdrTitle}>{lang === 'hi' ? 'चेकआउट' : 'Checkout'}</Text>
          <Text style={styles.hdrSub}>{itemCount} {lang === 'hi' ? 'आइटम' : `item${itemCount > 1 ? 's' : ''}`}</Text>
        </View>
        {saved > 0 ? (
          <View style={styles.savedChip}>
            <MaterialCommunityIcons name="sale" size={11} color="#EF4444" />
            <Text style={styles.savedText}>₹{saved} {lang === 'hi' ? 'बचत' : 'off'}</Text>
          </View>
        ) : <View style={{ width: 44 }} />}
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 190 }} showsVerticalScrollIndicator={false}>

        {/* ── Cart Items ── */}
        {items.map((it) => {
          const img = productImages[it.product_id];
          return (
            <View key={`${it.product_id}-${it.weight_g}`} style={styles.itemCard} testID={`cart-item-${it.product_id}`}>
              {/* Image */}
              <View style={styles.itemImgWrap}>
                {img
                  ? <Image source={{ uri: img }} style={styles.itemImg} />
                  : <MaterialCommunityIcons name={it.icon as any} size={44} color={colors.primary} />}
              </View>

              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.itemName} numberOfLines={2}>{lang === 'hi' ? it.name_hi : it.name_en}</Text>
                <Text style={styles.itemMeta}>{formatGrams(it.weight_g)} · {formatINR(it.price_per_kg)}/kg</Text>

                <View style={styles.itemBottom}>
                  {/* Qty stepper */}
                  <View style={styles.qtyPill}>
                    <TouchableOpacity
                      testID={`qty-dec-${it.product_id}`}
                      style={styles.qtyBtn}
                      onPress={() => updateQty(it.product_id, it.weight_g, it.quantity - 1)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons name="minus" size={16} color="#FFF" />
                    </TouchableOpacity>
                    <Text style={styles.qtyNum}>{it.quantity}</Text>
                    <TouchableOpacity
                      testID={`qty-inc-${it.product_id}`}
                      style={styles.qtyBtn}
                      onPress={() => updateQty(it.product_id, it.weight_g, it.quantity + 1)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons name="plus" size={16} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.itemPrice}>{formatINR(itemLinePrice(it))}</Text>
                </View>
              </View>

              {/* Remove */}
              <TouchableOpacity
                testID={`remove-${it.product_id}`}
                style={styles.removeBtn}
                onPress={() => remove(it.product_id, it.weight_g)}
              >
                <MaterialCommunityIcons name="delete-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          );
        })}

        {/* ── Free Delivery Progress ── */}
        {subtotal < 499 && (
          <View style={styles.freeDelBox}>
            <MaterialCommunityIcons name="truck-fast-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.freeDelText}>
                {lang === 'hi' ? 'मुफ़्त डिलीवरी के लिए ' : 'Add '}
                <Text style={{ fontWeight: '900', color: colors.primary }}>{formatINR(499 - subtotal)}</Text>
                {lang === 'hi' ? ' और जोड़ें' : ' more for FREE delivery'}
              </Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.min(100, (subtotal / 499) * 100)}%` }]} />
              </View>
            </View>
          </View>
        )}

        {/* ── Coupon ── */}
        <Text style={styles.sectionLabel}>{t('applyCoupon')}</Text>
        {couponOk ? (
          <View style={styles.couponApplied}>
            <MaterialCommunityIcons name="ticket-confirmation" size={22} color={colors.success} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.couponOkCode}>{coupon.toUpperCase()}</Text>
              <Text style={styles.couponOkMsg}>{couponMsg}</Text>
            </View>
            <TouchableOpacity onPress={removeCoupon}>
              <MaterialCommunityIcons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.couponRow}>
              <MaterialCommunityIcons name="ticket-percent-outline" size={20} color={colors.primary} />
              <TextInput
                testID="coupon-input"
                style={styles.couponInput}
                placeholder={lang === 'hi' ? 'कोड डालें (FRESH20, NEW50...)' : 'Enter promo code'}
                placeholderTextColor={colors.textSubtle}
                value={coupon}
                onChangeText={setCoupon}
                autoCapitalize="characters"
              />
              <TouchableOpacity testID="apply-coupon-btn" style={styles.applyBtn} onPress={applyCoupon} disabled={applying} activeOpacity={0.85}>
                {applying
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.applyText}>{t('apply')}</Text>}
              </TouchableOpacity>
            </View>
            {!!couponMsg && !couponOk && <Text style={styles.couponError}>{couponMsg}</Text>}
            <View style={styles.couponSuggest}>
              {['FRESH20', 'NEW50', 'WEEKEND100'].map((c) => (
                <TouchableOpacity key={c} style={styles.couponSuggestChip} onPress={() => setCoupon(c)}>
                  <Text style={styles.couponSuggestText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Delivery Slot ── */}
        <Text style={styles.sectionLabel}>{t('deliverySlot')}</Text>
        <View style={styles.slotRow}>
          {([  
            { key: 'morning', icon: '🌅', label: lang === 'hi' ? 'सुबह' : 'Morning', time: t('slotMorning'), sub: lang === 'hi' ? 'ताज़ा सुबह की डिलीवरी' : 'Fresh morning delivery' },
            { key: 'evening', icon: '🌆', label: lang === 'hi' ? 'शाम' : 'Evening', time: t('slotEvening'), sub: lang === 'hi' ? 'शाम को आपके दरवाज़े पर' : 'At your doorstep by evening' },
          ] as const).map((s) => {
            const active = slot === s.key;
            return (
              <TouchableOpacity
                key={s.key}
                testID={`slot-${s.key}`}
                style={[styles.slotCard, active && styles.slotCardActive]}
                onPress={() => setSlot(s.key)}
                activeOpacity={0.88}
              >
                {active && (
                  <LinearGradient colors={['#EF4444', '#B91C1C']} style={StyleSheet.absoluteFill} borderRadius={16} />
                )}
                {/* Check badge */}
                {active && (
                  <View style={styles.slotCheck}>
                    <MaterialCommunityIcons name="check" size={12} color="#EF4444" />
                  </View>
                )}
                <Text style={styles.slotEmoji}>{s.icon}</Text>
                <Text style={[styles.slotLabel, active && { color: '#FFF' }]}>{s.label}</Text>
                <View style={[styles.slotTimePill, active && styles.slotTimePillActive]}>
                  <Text style={[styles.slotTimeText, active && styles.slotTimeTextActive]}>{s.time}</Text>
                </View>
                <Text style={[styles.slotSub, active && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={2}>{s.sub}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Bill Details ── */}
        <Text style={styles.sectionLabel}>{lang === 'hi' ? 'बिल का विवरण' : 'Bill details'}</Text>
        <View style={styles.bill}>
          <BillRow label={lang === 'hi' ? 'आइटम कुल' : 'Item total'} value={formatINR(subtotal)} />
          {discount > 0 && <BillRow label={lang === 'hi' ? 'कूपन छूट' : 'Coupon discount'} value={`- ${formatINR(discount)}`} green />}
          <BillRow
            label={t('deliveryFee')}
            value={deliveryFee === 0 ? (lang === 'hi' ? 'मुफ़्त' : 'FREE') : formatINR(deliveryFee)}
            strike={deliveryFee === 0 ? '₹29' : undefined}
            green={deliveryFee === 0}
          />
          <BillRow label={lang === 'hi' ? 'पैकेजिंग शुल्क' : 'Packaging charges'} value={lang === 'hi' ? 'मुफ़्त' : 'FREE'} strike="₹10" green />
          <BillRow label={lang === 'hi' ? 'हैंडलिंग शुल्क' : 'Handling fee'} value="₹0" green />
          <BillRow label={lang === 'hi' ? 'GST और कर' : 'GST & taxes'} value="₹0" green />
          <BillRow label={lang === 'hi' ? 'प्लेटफ़ॉर्म शुल्क' : 'Platform fee'} value={lang === 'hi' ? 'माफ़' : 'WAIVED'} strike="₹5" green />
          <View style={styles.billSep} />
          {/* Total row */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{lang === 'hi' ? 'कुल भुगतान' : 'Total payable'}</Text>
            <Text style={styles.totalValue}>{formatINR(total)}</Text>
          </View>
          {saved > 0 && (
            <LinearGradient colors={['#DCFCE7', '#BBF7D0']} style={styles.savedBanner}>
              <Text style={{ fontSize: 16 }}>🎉</Text>
              <Text style={styles.savedBannerText}>
                {lang === 'hi'
                  ? `वाह! आप इस ऑर्डर पर ${formatINR(saved)} बचा रहे हैं`
                  : `Yay! You're saving ${formatINR(saved)} on this order`}
              </Text>
            </LinearGradient>
          )}
        </View>

      </ScrollView>

      {/* ── Floating Checkout Bar ── */}
      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerItems}>{itemCount} {lang === 'hi' ? 'आइटम' : `item${itemCount > 1 ? 's' : ''}`}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={styles.footerTotal}>{formatINR(total)}</Text>
            {saved > 0 && <Text style={styles.footerSaved}>{lang === 'hi' ? `₹${saved} बचत` : `Save ${formatINR(saved)}`}</Text>}
          </View>
        </View>
        <TouchableOpacity testID="proceed-checkout-btn" onPress={onCheckout} activeOpacity={0.9}>
          <LinearGradient colors={['#EF4444', '#B91C1C']} style={styles.checkoutBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={styles.checkoutText}>{t('placeOrder')}</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function BillRow({ label, value, green, strike }: { label: string; value: string; green?: boolean; bold?: boolean; strike?: string }) {
  return (
    <View style={billRowStyle.row}>
      <Text style={billRowStyle.label}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {strike && <Text style={billRowStyle.strike}>{strike}</Text>}
        <Text style={[billRowStyle.value, green && billRowStyle.green]}>{value}</Text>
      </View>
    </View>
  );
}

const billRowStyle = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 },
  label: { fontSize: 13, color: colors.textMuted, fontWeight: '500', flex: 1 },
  value: { fontSize: 13, color: colors.text, fontWeight: '700' },
  green: { color: '#16A34A', fontWeight: '800' },
  strike: { fontSize: 11, color: colors.textSubtle, textDecorationLine: 'line-through' },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F4F6' },

  /* Header */
  hdrGrad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  hdrCenter: { flex: 1, alignItems: 'center' },
  hdrTitle: { fontSize: 20, fontWeight: '900', color: '#FFF', letterSpacing: 0.8, textAlign: 'center' },
  hdrSub: { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2, fontWeight: '600', textAlign: 'center', letterSpacing: 0.3 },
  savedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#FFF' },
  savedText: { color: '#EF4444', fontSize: 11, fontWeight: '900' },

  /* Empty */
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyCircle: { width: 160, height: 160, borderRadius: 80, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  emptyTitle: { fontSize: 22, fontWeight: '900', color: colors.text },
  emptySub: { color: colors.textMuted, marginTop: 8, textAlign: 'center', fontSize: 14, lineHeight: 22 },
  shopBtn: { marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: radii.full, ...shadow.md },
  shopBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },

  /* Items */
  itemCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFF', padding: 16,
    borderRadius: 20, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 12, elevation: 4,
  },
  itemImgWrap: { width: 96, height: 96, borderRadius: 16, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  itemImg: { width: '100%', height: '100%' },
  itemName: { fontWeight: '800', color: colors.text, fontSize: 15, letterSpacing: 0.1, lineHeight: 22 },
  itemMeta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  qtyPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EF4444', borderRadius: 24, overflow: 'hidden' },
  qtyBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  qtyNum: { fontWeight: '900', minWidth: 30, textAlign: 'center', color: '#FFF', fontSize: 15 },
  itemPrice: { fontWeight: '900', color: colors.text, fontSize: 17 },
  removeBtn: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },

  /* Free delivery */
  freeDelBox: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#FFF', borderRadius: 14, marginBottom: 4, borderLeftWidth: 3, borderLeftColor: colors.primary, ...shadow.sm },
  freeDelText: { color: colors.text, fontSize: 13, lineHeight: 20 },
  progressBar: { height: 5, backgroundColor: '#F3F4F6', borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },

  /* Section */
  sectionLabel: { fontSize: 14, fontWeight: '900', color: colors.text, marginTop: 22, marginBottom: 10, letterSpacing: 0.4 },

  /* Coupon */
  couponRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, ...shadow.sm, borderWidth: 1.5, borderColor: '#EEE', borderStyle: 'dashed' },
  couponInput: { flex: 1, paddingVertical: 12, color: colors.text, fontSize: 14, fontWeight: '600' },
  applyBtn: { backgroundColor: colors.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  applyText: { color: '#FFF', fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },
  couponError: { color: colors.error, fontSize: 12, marginTop: 6, marginLeft: 4 },
  couponApplied: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#F0FDF4', borderRadius: 14, borderWidth: 1.5, borderColor: '#4ADE80' },
  couponOkCode: { fontWeight: '900', color: '#16A34A', fontSize: 14, letterSpacing: 0.5 },
  couponOkMsg: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  couponSuggest: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  couponSuggestChip: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#FEE2E2', borderRadius: 20 },
  couponSuggestText: { fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 },

  /* Slot */
  slotRow: { flexDirection: 'row', gap: 12 },
  slotCard: {
    flex: 1, paddingVertical: 20, paddingHorizontal: 12,
    borderRadius: 16, backgroundColor: '#FFF',
    borderWidth: 2, borderColor: '#F0F0F0',
    alignItems: 'center', overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  slotCardActive: { borderColor: 'transparent' },
  slotCheck: { position: 'absolute', top: 10, right: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  slotEmoji: { fontSize: 34, marginBottom: 6 },
  slotLabel: { fontSize: 14, color: colors.text, fontWeight: '800', marginBottom: 8 },
  slotTimePill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, backgroundColor: '#F3F4F6', marginBottom: 8 },
  slotTimePillActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  slotTimeText: { fontSize: 13, fontWeight: '900', color: colors.text },
  slotTimeTextActive: { color: '#FFF' },
  slotSub: { fontSize: 10, color: colors.textMuted, textAlign: 'center', lineHeight: 14, fontWeight: '500' },
  // keep old names to avoid reference errors
  slotTitle: { fontSize: 12, color: colors.textMuted, marginTop: 6, fontWeight: '700' },
  slotTime: { fontSize: 15, color: colors.text, fontWeight: '900', marginTop: 2 },

  /* Bill */
  bill: { backgroundColor: '#FFF', padding: 16, borderRadius: 16, ...shadow.sm },
  billSep: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: colors.text },
  totalValue: { fontSize: 20, fontWeight: '900', color: colors.primary },
  savedBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 10 },
  savedBannerText: { color: '#16A34A', fontSize: 12, fontWeight: '700', flex: 1 },

  /* Footer */
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 16, paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
    flexDirection: 'row', alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 8,
  },
  footerItems: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  footerTotal: { fontSize: 22, fontWeight: '900', color: colors.text },
  footerSaved: { fontSize: 11, color: '#16A34A', fontWeight: '800' },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 16, borderRadius: 50 },
  checkoutText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
});
