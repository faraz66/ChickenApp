import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii } from '../src/theme';
import { api } from '../src/api';
import { useAuth } from '../src/store';

export default function Addresses() {
  const router = useRouter();
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<any[]>([]);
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
      const data = await api.getAddresses(user!.id);
      setAddresses(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAddress(user!.id, id);
      setAddresses(addresses.filter(a => a.id !== id));
    } catch (e) {
      Alert.alert('Error', 'Failed to delete address');
    }
  };

  const handleAddDemoAddress = async () => {
    try {
      const newAddr = {
        full_name: user?.name || 'My Name',
        mobile: user?.mobile || '9999999999',
        flat: 'Flat 101',
        building: 'Sunshine Apts',
        locality: 'loc-bandra',
        pincode: '400050'
      };
      const res = await api.addAddress(user!.id, newAddr);
      setAddresses([...addresses, res]);
    } catch (e) {
      Alert.alert('Error', 'Failed to add address');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>My Addresses</Text>
        <View style={{ width: 40 }} />
      </View>
      
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.full_name}</Text>
                <Text style={styles.addressText}>{item.flat}, {item.building}, {item.locality}</Text>
                <Text style={styles.mobile}>{item.mobile}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="map-marker-off-outline" size={48} color={colors.textSubtle} />
              <Text style={styles.emptyText}>No addresses saved yet.</Text>
            </View>
          }
        />
      )}
      
      <View style={styles.footer}>
        <TouchableOpacity style={styles.addBtn} onPress={handleAddDemoAddress}>
          <Text style={styles.addBtnText}>+ Add Demo Address</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#FFF' },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  card: { flexDirection: 'row', backgroundColor: '#FFF', padding: 16, borderRadius: radii.md, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
  addressText: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  mobile: { fontSize: 13, color: colors.textSubtle, fontWeight: '600' },
  deleteBtn: { padding: 8, justifyContent: 'center' },
  empty: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: colors.textMuted, marginTop: 12, fontWeight: '600' },
  footer: { padding: 16, backgroundColor: '#FFF', borderTopWidth: 1, borderColor: colors.border },
  addBtn: { backgroundColor: colors.primary, padding: 16, borderRadius: radii.md, alignItems: 'center' },
  addBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 }
});
