import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, shadow } from '../../src/theme';
import { useAuth, useI18n } from '../../src/store';

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();

  const items = [
    { icon: 'receipt-text-outline', label: t('pastOrders'), to: '/(tabs)/orders' },
    { icon: 'map-marker-outline', label: 'My Addresses', action: () => router.push('/addresses' as any) },
    { icon: 'heart-outline', label: 'Favorites', action: () => router.push('/favorites' as any) },
    { icon: 'bell-outline', label: 'Notifications', action: () => router.push('/notifications' as any) },
    { icon: 'calendar-refresh-outline', label: t('subscription'), action: () => Alert.alert('Subscription', 'Weekly subscription: save 15% on chicken delivered every Saturday. Coming soon!') },
    { icon: 'whatsapp', label: t('support'), action: () => Linking.openURL('https://wa.me/919999999999?text=Hi%20ChickenBazaar%20Support') },
    { icon: 'share-variant', label: t('shareWa'), action: () => Linking.openURL('whatsapp://send?text=Get fresh chicken delivered in hours! Try ChickenBazaar — use my code FRESH20 for 20% off 🍗 https://chickenbazaar.example') },
    { icon: 'shield-outline', label: 'Admin Panel (web)', action: () => router.push('/admin' as any) },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 80 }}>
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons name="account" size={34} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>
            <Text style={styles.userMobile}>{user?.mobile}</Text>
          </View>
          <TouchableOpacity
            testID="lang-toggle-profile"
            style={styles.langBtn}
            onPress={() => setLang(lang === 'en' ? 'hi' : 'en')}
          >
            <Text style={styles.langBtnText}>{lang === 'en' ? 'हिं' : 'EN'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.loyaltyCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.loyaltyLabel}>{t('loyalty')}</Text>
            <Text style={styles.loyaltyVal}>🪙 {user?.loyalty_coins || 0}</Text>
            <Text style={styles.loyaltyHint}>Redeem on orders above ₹499</Text>
          </View>
          <MaterialCommunityIcons name="trophy-outline" size={44} color="#FFF" />
        </View>

        <View style={styles.menu}>
          {items.map((it, idx) => (
            <TouchableOpacity
              key={it.label}
              testID={`profile-menu-${idx}`}
              style={[styles.menuRow, idx < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
              onPress={() => { if ((it as any).to) router.push((it as any).to); else (it as any).action?.(); }}
            >
              <View style={styles.menuIcon}>
                <MaterialCommunityIcons name={it.icon as any} size={22} color={colors.primary} />
              </View>
              <Text style={styles.menuLabel}>{it.label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSubtle} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          testID="logout-btn"
          style={styles.logoutBtn}
          onPress={async () => { await logout(); router.replace('/auth/login'); }}
        >
          <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>

        <Text style={styles.footerBrand}>ChickenBazaar · Mumbai · FSSAI Certified</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: colors.bgPaper, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, ...shadow.sm },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 17, fontWeight: '800', color: colors.text },
  userMobile: { color: colors.textMuted, marginTop: 2 },
  langBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.bgSubtle },
  langBtnText: { fontWeight: '800', color: colors.primary },
  loyaltyCard: { marginTop: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, padding: 18, borderRadius: radii.lg, overflow: 'hidden' },
  loyaltyLabel: { color: '#FFE8DE', fontWeight: '700', fontSize: 12 },
  loyaltyVal: { color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 4 },
  loyaltyHint: { color: '#FFE8DE', marginTop: 4, fontSize: 12 },
  menu: { marginTop: 16, backgroundColor: colors.bgPaper, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontWeight: '700', color: colors.text },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20, paddingVertical: 14, borderRadius: radii.md, borderWidth: 1, borderColor: colors.error },
  logoutText: { color: colors.error, fontWeight: '700' },
  footerBrand: { textAlign: 'center', color: colors.textSubtle, marginTop: 24, fontSize: 11 },
});
