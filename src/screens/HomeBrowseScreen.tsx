import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';
import { Category, Product } from '../types/models';
import { useCart } from '../context/CartContext';
import {
  BestConditionStrategy,
  IProductSortStrategy,
  NewestArrivalsStrategy,
  PriceHighToLowStrategy,
  PriceLowToHighStrategy,
  ProductFeedContext,
} from '../patterns/strategy/ProductSortStrategy';

const SORT_STRATEGIES: IProductSortStrategy[] = [
  new NewestArrivalsStrategy(),
  new PriceLowToHighStrategy(),
  new PriceHighToLowStrategy(),
  new BestConditionStrategy(),
];

export default function HomeBrowseScreen({ navigation }: any) {
  const { lastBanner, dismissBanner } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [strategyIndex, setStrategyIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Strategy Pattern Context
  const feedContextRef = useRef(new ProductFeedContext(SORT_STRATEGIES[0]));

  const loadMarketplace = async () => {
    const [{ data: catData }, { data: prodData }] = await Promise.all([
      supabase.from('categories').select('*').order('category_id'),
      supabase
        .from('products')
        .select(
          '*, product_images(*), category:categories(*), seller:users!products_seller_id_fkey(user_id, full_name, phone_number)'
        )
        .order('created_at', { ascending: false }),
    ]);

    if (catData) setCategories(catData as Category[]);
    if (prodData) setProducts(prodData as Product[]);
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadMarketplace();
    }, [])
  );

  const selectStrategy = (index: number) => {
    setStrategyIndex(index);
    feedContextRef.current.setStrategy(SORT_STRATEGIES[index]);
  };

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Number.MAX_SAFE_INTEGER;

    const filtered = products.filter((p) => {
      if (selectedCategory && p.category_id !== selectedCategory) return false;
      if (p.selling_price < min || p.selling_price > max) return false;
      if (q) {
        const hay = `${p.title} ${p.brand || ''} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Execute active Strategy algorithm
    return feedContextRef.current.executeSort(filtered);
  }, [products, selectedCategory, searchQuery, minPrice, maxPrice, strategyIndex]);

  const renderProductCard = ({ item }: { item: Product }) => {
    const primaryImg =
      item.product_images?.find((img) => img.is_primary)?.image_url ||
      item.product_images?.[0]?.image_url;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ProductDetail', { productId: item.product_id })}
      >
        {primaryImg ? (
          <Image source={{ uri: primaryImg }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.placeholder]}>
            <Text style={styles.placeholderText}>No Photo</Text>
          </View>
        )}
        <View style={styles.cardBody}>
          <Text numberOfLines={1} style={styles.title}>
            {item.title}
          </Text>
          <Text style={styles.brand}>{item.brand || item.category?.category_name || 'Apparel'}</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.price}>৳{Number(item.selling_price).toFixed(0)}</Text>
            <Text
              style={[
                styles.badge,
                item.availability_status !== 'available' && styles.soldBadge,
              ]}
            >
              {item.availability_status.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.condition}>{item.product_condition}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {lastBanner && (
        <TouchableOpacity style={styles.banner} onPress={dismissBanner}>
          <Text style={styles.bannerText}>{lastBanner} (Tap to dismiss)</Text>
        </TouchableOpacity>
      )}

      {/* Search & Price Filter */}
      <View style={styles.filterBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by item name or brand..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <View style={styles.priceRow}>
          <TextInput
            style={styles.priceInput}
            placeholder="Min ৳"
            keyboardType="numeric"
            value={minPrice}
            onChangeText={setMinPrice}
          />
          <TextInput
            style={styles.priceInput}
            placeholder="Max ৳"
            keyboardType="numeric"
            value={maxPrice}
            onChangeText={setMaxPrice}
          />
        </View>

        {/* Category Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          <TouchableOpacity
            style={[styles.chip, selectedCategory === null && styles.chipActive]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[styles.chipText, selectedCategory === null && styles.chipTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.category_id}
              style={[styles.chip, selectedCategory === cat.category_id && styles.chipActive]}
              onPress={() => setSelectedCategory(cat.category_id)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === cat.category_id && styles.chipTextActive,
                ]}
              >
                {cat.category_name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Strategy Pattern Sort Switcher */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {SORT_STRATEGIES.map((strat, idx) => (
            <TouchableOpacity
              key={strat.label}
              style={[styles.sortChip, strategyIndex === idx && styles.sortChipActive]}
              onPress={() => selectStrategy(idx)}
            >
              <Text style={[styles.sortText, strategyIndex === idx && styles.sortTextActive]}>
                {strat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2D6A4F" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={displayedProducts}
          keyExtractor={(item) => item.product_id!}
          renderItem={renderProductCard}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={{ padding: 12, paddingBottom: 30 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadMarketplace();
              }}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matching pre-loved items found.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  banner: { backgroundColor: '#1B4332', padding: 10 },
  bannerText: { color: '#D8F3DC', fontSize: 12, textAlign: 'center' },
  filterBox: { backgroundColor: '#fff', padding: 12, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  priceRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  priceInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  chipRow: { marginTop: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EDF2F4',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#2D6A4F' },
  chipText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 8,
  },
  sortChipActive: { borderColor: '#1B4332', backgroundColor: '#D8F3DC' },
  sortText: { fontSize: 11, color: '#475569' },
  sortTextActive: { color: '#1B4332', fontWeight: '700' },
  gridRow: { justifyContent: 'space-between' },
  card: {
    width: '48.5%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 2,
  },
  cardImage: { width: '100%', height: 145, backgroundColor: '#E5E7EB' },
  placeholder: { justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#6B7280', fontSize: 12 },
  cardBody: { padding: 10 },
  title: { fontSize: 14, fontWeight: '700', color: '#111827' },
  brand: { fontSize: 11, color: '#6B7280', marginBottom: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 15, fontWeight: '800', color: '#1B4332' },
  badge: { fontSize: 9, fontWeight: '700', color: '#1B4332', backgroundColor: '#D8F3DC', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  soldBadge: { color: '#991B1B', backgroundColor: '#FEE2E2' },
  condition: { fontSize: 11, color: '#4B5563', marginTop: 4 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#6B7280' },
});