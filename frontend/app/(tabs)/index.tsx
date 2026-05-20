import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, FlatList,
  RefreshControl, Image, TextInput, Dimensions, Animated, Easing
} from 'react-native';
import { Audio } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii } from '../../src/theme';
import { api } from '../../src/api';
import { useAuth, useCart, useI18n } from '../../src/store';

const { width } = Dimensions.get('window');

type Product = { id: string; name_en: string; name_hi?: string; image_url?: string; price_per_kg: number; mrp_per_kg: number; };
type Banner = { id: string; title: string; subtitle: string; discount: string; bg_color: string; icon: string; image_url?: string };
type Category = { id: string; name_en: string; name_hi?: string; icon: string };

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const { add } = useCart();
  const { t, lang } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [locality, setLocality] = useState<string>('Santacruz East, Mumbai');
  const [refreshing, setRefreshing] = useState(false);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [dealAdded, setDealAdded] = useState(false);
  const [dealQty, setDealQty] = useState(1);
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation;
    let soundObj: Audio.Sound | null = null;

    async function playSound() {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require('../../assets/audio/stefan_grace-rooster-233738.mp3')
        );
        soundObj = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            sound.unloadAsync();
          }
        });
        await sound.playAsync();
      } catch (e) {
        console.log('Sound error', e);
      }
    }

    if (refreshing) {
      playSound();
      anim = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.2, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) })
        ])
      );
      anim.start();
    } else {
      scaleAnim.setValue(1);
    }

    return () => {
      anim?.stop();
    };
  }, [refreshing]);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      router.push({ pathname: '/products', params: { search: searchQuery.trim() } } as any);
      setSearchQuery('');
    }
  };

  const addDealToCart = async () => {
    try {
      const dealProduct = products[0];
      if (!dealProduct || !user?.id) return;
      // Fetch full product details to get price_per_kg etc.
      const fullProduct = await api.getProduct(dealProduct.id);
      add({
        product_id: fullProduct.id,
        name_en: fullProduct.name_en,
        name_hi: fullProduct.name_hi,
        icon: fullProduct.icon,
        price_per_kg: fullProduct.price_per_kg,
        weight_g: 500,
        quantity: dealQty,
        butcher_id: fullProduct.butcher_id,
      });
      setDealAdded(true);
      setTimeout(() => {
        setDealAdded(false);
        router.push('/(tabs)/cart' as any);
      }, 1000);
    } catch (e) {
      console.log('Add to cart error', e);
    }
  };

  const addTrendingToCart = async (productId: string) => {
    try {
      if (!user?.id) return;
      const fullProduct = await api.getProduct(productId);
      add({
        product_id: fullProduct.id,
        name_en: fullProduct.name_en,
        name_hi: fullProduct.name_hi,
        icon: fullProduct.icon,
        price_per_kg: fullProduct.price_per_kg,
        weight_g: 500,
        quantity: 1,
        butcher_id: fullProduct.butcher_id,
      });
      setAddedItems(prev => ({ ...prev, [productId]: true }));
      setTimeout(() => {
        setAddedItems(prev => ({ ...prev, [productId]: false }));
        router.push('/(tabs)/cart' as any);
      }, 1000);
    } catch (e) {
      console.log('Add to cart error', e);
    }
  };

  const load = async () => {
    try {
      const [b, c, p, ls] = await Promise.all([
        api.getBanners(),
        api.getCategories(),
        api.getProducts({ sort: 'rating' }), 
        api.getLocalities(),
      ]);
      
      // Inject some real images for banners to make the carousel vibrant
      const bannerImages = [
        "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=800&q=80",
        "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800&q=80",
        "https://images.unsplash.com/photo-1626082927389-6cd097cee6a6?w=800&q=80",
      ];
      setBanners(b.map((item: any, i: number) => ({ ...item, image_url: bannerImages[i % bannerImages.length] })));
      
      setCats(c);
      setProducts(p);
      const loc = ls.find((x: any) => x.id === user?.locality);
      if (loc) setLocality(`${loc.name}, ${loc.city}`);
    } catch (e) { console.log(e); }
  };

  useEffect(() => { load(); }, [user?.locality]);

  const handleScroll = (event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = Math.round(event.nativeEvent.contentOffset.x / slideSize);
    setCurrentBannerIndex(index);
  };

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (banners.length === 0) return;
    const interval = setInterval(() => {
      let nextIndex = currentBannerIndex + 1;
      if (nextIndex >= banners.length) nextIndex = 0;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentBannerIndex(nextIndex);
    }, 3500);
    return () => clearInterval(interval);
  }, [currentBannerIndex, banners.length]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* 1. Header / Top Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialCommunityIcons name="map-marker" size={26} color={colors.primary} />
          <View style={styles.headerLocTextWrap}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.locTitle}>Delivery to</Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color={colors.text} />
            </View>
            <Text style={styles.locText} numberOfLines={1}>{locality}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profile' as any)}>
            <Image source={{ uri: "https://i.pravatar.cc/100?img=12" }} style={styles.avatar} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Search Bar - Moved above ScrollView */}
      <View style={[styles.searchContainer, { marginVertical: 8 }]}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={22} color={colors.textMuted} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search for fresh chicken, meat..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={async () => { setRefreshing(true); await Promise.all([load(), new Promise(r => setTimeout(r, 1500))]); setRefreshing(false); }} 
            tintColor="rgba(255,255,255,0)" 
            colors={['rgba(255,255,255,0)']} 
            progressBackgroundColor="rgba(255,255,255,0)"
            progressViewOffset={-1000}
          />
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {refreshing && (
          <View style={styles.creativeLoader}>
            <View style={styles.loaderWrapper}>
              <View style={styles.chickenInner}>
                <Animated.Image 
                  source={require('../../assets/images/real-white-chicken.png')}
                  style={{ width: 44, height: 44, transform: [{ scale: scaleAnim }] }}
                  resizeMode="contain"
                />
              </View>
            </View>
          </View>
        )}

        {/* 3. Hero Banner (Carousel) */}
        <View style={styles.heroContainer}>
          <FlatList
            ref={flatListRef}
            data={banners}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            getItemLayout={(data, index) => ({ length: width, offset: width * index, index })}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => (
              <View style={styles.heroBanner}>
                <Image source={{ uri: item.image_url }} style={styles.heroBg} />
                <View style={[styles.heroOverlay, { backgroundColor: `${item.bg_color}99` }]} />
                <View style={styles.heroContent}>
                  <View>
                    <View style={styles.discountPill}>
                      <Text style={[styles.discountPillText, { color: item.bg_color }]}>{item.discount}</Text>
                    </View>
                    <Text style={styles.heroHeadline}>{item.title}</Text>
                    <Text style={styles.heroSubtext}>{item.subtitle}</Text>
                  </View>
                  <TouchableOpacity style={styles.heroCta}>
                    <Text style={[styles.heroCtaText, { color: item.bg_color }]}>Order Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
          <View style={styles.dotContainer}>
            {banners.map((_, i) => (
              <View key={i} style={[styles.dot, i === currentBannerIndex ? styles.dotActive : null]} />
            ))}
          </View>
        </View>
        
        {/* Value Props / Guarantees Strip */}
        <View style={styles.guaranteeRow}>
          <View style={styles.guaranteeItem}>
            <MaterialCommunityIcons name="clock-fast" size={24} color={colors.primary} />
            <Text style={styles.guaranteeText}>30-Min{'\n'}Delivery</Text>
          </View>
          <View style={styles.guaranteeItem}>
            <MaterialCommunityIcons name="shield-check" size={24} color={colors.primary} />
            <Text style={styles.guaranteeText}>FSSAI{'\n'}Certified</Text>
          </View>
          <View style={styles.guaranteeItem}>
            <MaterialCommunityIcons name="snowflake" size={24} color={colors.primary} />
            <Text style={styles.guaranteeText}>Freshness{'\n'}Guaranteed</Text>
          </View>
          <View style={styles.guaranteeItem}>
            <MaterialCommunityIcons name="knife" size={24} color={colors.primary} />
            <Text style={styles.guaranteeText}>Custom{'\n'}Cuts</Text>
          </View>
        </View>

        {/* Categories section header */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>{t('categories')}</Text>
        </View>
        <FlatList
          data={cats}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 16, marginBottom: 28 }}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.catCard} onPress={() => router.push({ pathname: '/products', params: { category_id: item.id } } as any)}>
              <View style={styles.catIconWrap}>
                <MaterialCommunityIcons name={item.icon as any} size={32} color={colors.primary} />
              </View>
              <Text style={styles.catText}>{lang === 'hi' ? item.name_hi : item.name_en}</Text>
            </TouchableOpacity>
          )}
        />

        {/* 4. Deal of the Day Card */}
        <View style={styles.dealContainer}>
          <View style={styles.dealHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MaterialCommunityIcons name="lightning-bolt" size={20} color="#FFD700" />
              <Text style={styles.dealTitle}>Deal of the Day</Text>
            </View>
            <View style={styles.timer}>
              <MaterialCommunityIcons name="clock-outline" size={14} color="#FFF" />
              <Text style={styles.timerText}>02:14:59</Text>
            </View>
          </View>
          
          <View style={styles.dealContent}>
            <View style={styles.dealImageContainer}>
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>40% OFF</Text>
              </View>
              <Image source={{ uri: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800&q=80" }} style={styles.dealImage} />
            </View>
            <View style={styles.dealInfo}>
              <Text style={styles.dealName} numberOfLines={2}>
                {lang === 'hi' ? 'प्रीमियम चिकन ब्रेस्ट बोनलेस' : 'Premium Chicken Breast Boneless'}
              </Text>
              <Text style={styles.qtyText}>500g × {dealQty} • Fresh cut</Text>
              {/* Qty stepper */}
              <View style={styles.dealQtyRow}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => setDealQty(q => Math.max(1, q - 1))}
                  activeOpacity={0.7}
                >
                  <Text style={styles.qtyBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.qtyCount}>{dealQty}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => setDealQty(q => Math.min(10, q + 1))}
                  activeOpacity={0.7}
                >
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.dealBottomRow}>
                <View style={styles.dealPriceRow}>
                  <Text style={styles.dealPrice}>₹{199 * dealQty}</Text>
                  <Text style={styles.dealMrp}>₹{350 * dealQty}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.addBtn, dealAdded && styles.addBtnAdded]}
                  onPress={addDealToCart}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addBtnText}>{dealAdded ? `✓ ${lang === 'hi' ? 'जोड़ा' : 'ADDED'}` : (lang === 'hi' ? 'कार्ट में डालें' : 'ADD TO CART')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Trending Now Section */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>{lang === 'hi' ? 'ट्रेंडिंग' : 'Trending Now'}</Text>
          <TouchableOpacity onPress={() => router.push('/products')}>
            <Text style={styles.viewAll}>{t('viewAll')} <MaterialCommunityIcons name="chevron-right" size={16} /></Text>
          </TouchableOpacity>
        </View>
        
        <FlatList
          horizontal
          data={products.slice(0, 5)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <View style={styles.trendCard}>
              <Image source={{ uri: item.image_url || "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800&q=80" }} style={styles.trendImg} />
              <View style={styles.trendInfo}>
                <Text style={styles.trendName} numberOfLines={2}>{lang === 'hi' ? item.name_hi ?? item.name_en : item.name_en}</Text>
                <View style={styles.trendPriceRow}>
                  <Text style={styles.trendPrice}>₹{item.price_per_kg}</Text>
                  <TouchableOpacity
                    style={[styles.trendAdd, addedItems[item.id] && styles.trendAddAdded]}
                    onPress={() => addTrendingToCart(item.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.trendAddText}>{addedItems[item.id] ? '✓' : (lang === 'hi' ? 'डालें' : 'ADD')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8F9FB" },
  
  /* Header */
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, backgroundColor: "#FFF" },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  headerLocTextWrap: { flex: 1, justifyContent: 'center' },
  locTitle: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  locText: { fontSize: 16, fontWeight: '800', color: colors.text },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.primary },

  /* Search Bar */
  searchContainer: { paddingHorizontal: 16, marginVertical: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: radii.md, paddingHorizontal: 14, height: 50, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: '#EEE' },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, fontWeight: '500', color: colors.text },

  /* Hero Banner */
  heroContainer: { marginBottom: 24 },
  heroBanner: { width: width - 32, marginHorizontal: 16, height: 210, borderRadius: radii.lg, overflow: 'hidden', position: 'relative', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 },
  heroBg: { width: '100%', height: '100%', position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject },
  heroContent: { flex: 1, padding: 20, justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center' },
  heroHeadline: { color: '#FFF', fontSize: 22, fontWeight: '900', letterSpacing: 0.5 },
  heroSubtext: { color: '#FFF', fontSize: 13, fontWeight: '600', marginTop: 4, opacity: 0.95 },
  discountPill: { backgroundColor: '#FFF', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginBottom: 8 },
  discountPillText: { fontWeight: '900', fontSize: 10, letterSpacing: 0.5 },
  heroCta: { backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: radii.full, flexDirection: 'row', alignItems: 'center' },
  heroCtaText: { fontWeight: '900', fontSize: 13 },
  dotContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D1D5DB' },
  dotActive: { width: 18, backgroundColor: colors.primary },

  /* Guarantee Strip */
  guaranteeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 28, backgroundColor: '#FFF', paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F0F0F0' },
  guaranteeItem: { alignItems: 'center', flex: 1 },
  guaranteeText: { fontSize: 10, fontWeight: '700', color: colors.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 14 },

  /* Categories */
  catCard: { alignItems: 'center', width: 72 },
  catIconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2, borderWidth: 1, borderColor: '#F3F4F6', marginBottom: 8 },
  catText: { fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center' },

  /* Deal of the Day */
  dealContainer: { marginHorizontal: 16, marginBottom: 28, backgroundColor: '#FFF', borderRadius: radii.lg, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4, overflow: 'hidden', borderWidth: 1, borderColor: '#EEE' },
  dealHeader: { backgroundColor: '#059669', paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dealTitle: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  timer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  timerText: { color: '#FFF', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  dealContent: { flexDirection: 'row', padding: 16, gap: 16 },
  dealImageContainer: { width: 100, height: 100, borderRadius: radii.md, backgroundColor: '#F3F4F6' },
  dealImage: { width: '100%', height: '100%', borderRadius: radii.md },
  discountBadge: { position: 'absolute', top: -6, left: -6, backgroundColor: '#EF4444', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, zIndex: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  discountText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  dealInfo: { flex: 1, justifyContent: 'space-between' },
  dealName: { fontSize: 15, fontWeight: '700', color: colors.text, lineHeight: 20 },
  qtyText: { fontSize: 13, color: colors.textMuted, marginTop: 4, fontWeight: '600' },
  dealQtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 0 },
  qtyBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 18, fontWeight: '900', color: colors.primary, lineHeight: 22 },
  qtyCount: { minWidth: 32, textAlign: 'center', fontSize: 16, fontWeight: '900', color: colors.text },
  dealBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  dealPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  dealPrice: { fontSize: 18, fontWeight: '900', color: '#059669' },
  dealMrp: { fontSize: 13, color: colors.textMuted, textDecorationLine: 'line-through', fontWeight: '600' },
  addBtn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 8, borderRadius: radii.md, shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  addBtnAdded: { backgroundColor: '#059669' },
  addBtnText: { color: '#FFF', fontWeight: '900', fontSize: 13 },

  /* Trending Now */
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.text },
  viewAll: { color: colors.primary, fontWeight: '800', fontSize: 14, flexDirection: 'row', alignItems: 'center' },
  trendCard: { width: width * 0.4, backgroundColor: '#FFF', borderRadius: radii.md, padding: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: '#EEE' },
  trendImg: { width: '100%', height: 110, borderRadius: radii.sm, backgroundColor: '#F3F4F6' },
  trendInfo: { marginTop: 12 },
  trendName: { fontSize: 14, fontWeight: '700', color: colors.text, height: 40, lineHeight: 20 },
  trendPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  trendPrice: { fontSize: 16, fontWeight: '900', color: colors.text },
  trendAdd: { backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.sm },
  trendAddAdded: { backgroundColor: '#D1FAE5' },
  trendAddText: { color: colors.primary, fontWeight: '900', fontSize: 12 },
  creativeLoader: { alignItems: 'center', justifyContent: 'center', height: 60, marginTop: 10, marginBottom: 10 },
  loaderWrapper: { position: 'relative', alignItems: 'center', justifyContent: 'center', width: 64, height: 64 },
  chickenInner: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  loaderText: { marginTop: 12, fontSize: 14, fontWeight: '800', color: colors.primary },
});
