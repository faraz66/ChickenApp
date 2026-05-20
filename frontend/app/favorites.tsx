import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii } from '../src/theme';
import { api } from '../src/api';
import { useAuth } from '../src/store';

export default function Favorites() {
  const router = useRouter();
  const { user } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      load();
    } else {
      setLoading(false);
    }
  }, [user]);

  const load = async () => {
    try {
      const favIds = await api.getFavorites(user!.id);
      if (favIds.length > 0) {
        const allProds = await api.getProducts();
        setProducts(allProds.filter((p: any) => favIds.includes(p.id)));
      } else {
        setProducts([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await api.removeFavorite(user!.id, id);
      setProducts(products.filter(p => p.id !== id));
    } catch (e) {}
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Favorites</Text>
        <View style={{ width: 40 }} />
      </View>
      
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } } as any)}>
              <Image source={{ uri: item.image_url }} style={styles.image} />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name_en}</Text>
                <Text style={styles.price}>₹{item.price_per_kg}/kg</Text>
              </View>
              <TouchableOpacity onPress={() => handleRemove(item.id)} style={styles.removeBtn}>
                <MaterialCommunityIcons name="heart" size={24} color={colors.error} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="heart-outline" size={48} color={colors.textSubtle} />
              <Text style={styles.emptyText}>No favorites yet. Go find some tasty chicken!</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#FFF' },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  card: { flexDirection: 'row', backgroundColor: '#FFF', padding: 12, borderRadius: radii.md, marginBottom: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  image: { width: 60, height: 60, borderRadius: radii.sm, backgroundColor: '#EEE' },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
  price: { fontSize: 14, fontWeight: '800', color: colors.primary },
  removeBtn: { padding: 8 },
  empty: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: colors.textMuted, marginTop: 12, fontWeight: '600' }
});
