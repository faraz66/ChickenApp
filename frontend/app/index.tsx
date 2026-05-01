import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../src/store';
import { colors } from '../src/theme';

export default function Index() {
  const router = useRouter();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      if (user && user.locality) router.replace('/(tabs)');
      else if (user) router.replace('/auth/locality');
      else router.replace('/auth/login');
    }, 500);
    return () => clearTimeout(t);
  }, [ready, user, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <View style={styles.logoBox}>
        <MaterialCommunityIcons name="food-turkey" size={72} color={colors.primary} />
      </View>
      <Text style={styles.brand}>ChickenBazaar</Text>
      <Text style={styles.tag}>Fresh chicken, delivered in hours</Text>
      <ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  logoBox: {
    width: 120, height: 120, borderRadius: 60, backgroundColor: colors.bgSubtle,
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  brand: { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 },
  tag: { fontSize: 14, color: colors.textMuted, marginTop: 6 },
});
