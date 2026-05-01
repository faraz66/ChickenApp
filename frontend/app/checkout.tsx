import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radii, shadow } from '../src/theme';
import { api } from '../src/api';
import { useAuth, useCart, useI18n, formatINR } from '../src/store';

export default function Checkout() {
  const params = useLocalSearchParams<{ subtotal: string; discount: string; deliveryFee: string; total: string; coupon?: string; slot: string }>();
  const router = useRouter();
  const { user, ready } = useAuth();
  const { items, clear } = useCart();
  const { t } = useI18n();

  const [form, setForm] = useState({
    full_name: user?.name || 'Mumbai User',
    mobile: user?.mobile || '',
    flat: '', building: '', locality: 'Bandra West', landmark: '', pincode: '400050',
  });
  const [pay, setPay] = useState<'UPI' | 'CARD' | 'COD'>('UPI');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Keep form in sync with user once AsyncStorage hydrates
  useEffect(() => {
    if (user) {
      setForm((p) => ({
        ...p,
        full_name: p.full_name || user.name || 'Mumbai User',
        mobile: p.mobile || user.mobile || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (ready && !user) router.replace('/auth/login');
  }, [ready, user, router]);

  const subtotal = Number(params.subtotal || 0);
  const discount = Number(params.discount || 0);
  const deliveryFee = Number(params.deliveryFee || 0);
  const total = Number(params.total || 0);

  async function place() {
    setError('');
    if (!form.flat.trim() || !form.building.trim() || !form.pincode.trim()) {
      setError('Please fill Flat, Building and Pincode to continue');
      return;
    }
    if (!user) {
      setError('Please log in again to place this order');
      router.replace('/auth/login');
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty');
      return;
    }
    setLoading(true);
    try {
      const order = await api.createOrder({
        user_id: user.id,
        items: items.map((i) => ({ product_id: i.product_id, weight_g: i.weight_g, quantity: i.quantity })),
        subtotal, discount, delivery_fee: deliveryFee, total,
        coupon_code: params.coupon || null,
        delivery_slot: params.slot,
        address: form,
        payment_method: pay,
      });
      clear();
      router.replace({ pathname: '/order/[id]', params: { id: order.id, fresh: '1' } } as any);
    } catch (e: any) {
      setError(e.message || 'Failed to place order. Please try again.');
    }
    setLoading(false);
  }

  const P = (k: keyof typeof form, label: string, placeholder: string) => (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        testID={`addr-${k}`}
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        value={form[k]}
        onChangeText={(v) => setForm((p) => ({ ...p, [k]: v }))}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionLabel}>{t('address')}</Text>
          {P('full_name', 'Full Name', 'Your name')}
          {P('mobile', 'Mobile', '+91...')}
          {P('flat', 'Flat / House No.', '302')}
          {P('building', 'Building', 'Sea View Apartments')}
          {P('locality', 'Street / Locality', 'Bandra West')}
          {P('landmark', 'Landmark (optional)', 'Near Linking Road')}
          {P('pincode', 'Pincode', '400050')}

          <Text style={styles.sectionLabel}>{t('payMethod')}</Text>
          {(['UPI', 'CARD', 'COD'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              testID={`pay-${m}`}
              style={[styles.payRow, pay === m && styles.payRowActive]}
              onPress={() => setPay(m)}
            >
              <MaterialCommunityIcons
                name={m === 'UPI' ? 'cellphone-wireless' : m === 'CARD' ? 'credit-card-outline' : 'cash'}
                size={22}
                color={pay === m ? colors.primary : colors.textMuted}
              />
              <Text style={[styles.payText, pay === m && { color: colors.primary }]}>
                {m === 'UPI' ? t('upi') : m === 'CARD' ? t('card') : t('cod')}
              </Text>
              <MaterialCommunityIcons
                name={pay === m ? 'radiobox-marked' : 'radiobox-blank'}
                size={22}
                color={pay === m ? colors.primary : colors.textSubtle}
              />
            </TouchableOpacity>
          ))}

          <View style={styles.summary}>
            <Row label={t('subtotal')} value={formatINR(subtotal)} />
            {discount > 0 && <Row label={t('discount')} value={`- ${formatINR(discount)}`} color={colors.success} />}
            <Row label={t('deliveryFee')} value={deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)} color={deliveryFee === 0 ? colors.success : undefined} />
            <Row label={t('deliverySlot')} value={params.slot || '-'} />
            <View style={styles.sep} />
            <Row label={t('total')} value={formatINR(total)} bold />
          </View>

          {!!error && (
            <View style={styles.errorBox} testID="checkout-error">
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <TouchableOpacity testID="place-order-btn" style={styles.cta} onPress={place} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : (
            <>
              <Text style={styles.ctaText}>{t('placeOrder')} · {formatINR(total)}</Text>
              <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
            </>
          )}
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
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bgPaper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  sectionLabel: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 12, marginBottom: 8 },
  inputLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 4 },
  input: { backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, paddingHorizontal: 14, paddingVertical: 12, color: colors.text },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: colors.bgPaper, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  payRowActive: { borderColor: colors.primary, backgroundColor: '#FFF5F0' },
  payText: { flex: 1, fontWeight: '700', color: colors.text },
  summary: { marginTop: 16, backgroundColor: colors.bgPaper, padding: 14, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  sep: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 24, backgroundColor: colors.bgPaper, borderTopWidth: 1, borderTopColor: colors.border, ...shadow.md },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: radii.xl },
  ctaText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, backgroundColor: '#FDECEC', borderRadius: radii.md, borderWidth: 1, borderColor: colors.error },
  errorText: { flex: 1, color: colors.error, fontSize: 13, fontWeight: '600' },
});
