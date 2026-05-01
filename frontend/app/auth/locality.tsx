import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../src/theme';
import { api } from '../../src/api';
import { useAuth, useI18n } from '../../src/store';

type Loc = { id: string; name: string; city: string; pincode: string };

export default function LocalityScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const { t } = useI18n();
  const [localities, setLocalities] = useState<Loc[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getLocalities().then((l) => { setLocalities(l); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  async function handleContinue() {
    if (!selected || !user) return;
    setSaving(true);
    try {
      await api.updateUser(user.id, { locality: selected });
      await updateUser({ locality: selected });
      router.replace('/(tabs)');
    } catch {}
    setSaving(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.pinCircle}>
          <MaterialCommunityIcons name="map-marker-radius" size={32} color={colors.primary} />
        </View>
        <Text style={styles.title}>{t('selectLocality')}</Text>
        <Text style={styles.sub}>Mumbai</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={localities}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg }}
          renderItem={({ item }) => {
            const active = selected === item.id;
            return (
              <TouchableOpacity
                testID={`locality-${item.id}`}
                style={[styles.row, active && styles.rowActive]}
                onPress={() => setSelected(item.id)}
              >
                <MaterialCommunityIcons
                  name={active ? 'map-marker-check' : 'map-marker-outline'}
                  size={24}
                  color={active ? colors.primary : colors.textMuted}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.rowTitle}>{item.name}</Text>
                  <Text style={styles.rowSub}>{item.city} · {item.pincode}</Text>
                </View>
                {active && <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />}
              </TouchableOpacity>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          testID="continue-locality-btn"
          style={[styles.cta, (!selected || saving) && { opacity: 0.5 }]}
          onPress={handleContinue}
          disabled={!selected || saving}
        >
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>{t('continue')}</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { alignItems: 'center', paddingTop: 24, paddingBottom: 16 },
  pinCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgPaper, borderRadius: radii.md, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  rowActive: { borderColor: colors.primary, backgroundColor: '#FFF5F0' },
  rowTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  footer: { padding: spacing.lg, backgroundColor: colors.bg },
  cta: { backgroundColor: colors.primary, borderRadius: radii.xl, paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});
