import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../config/supabase';
import { Product } from '../types/models';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

export default function ProductDetailScreen({ route, navigation }: any) {
  const { productId } = route.params;
  const { profile } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [myAvailableItems, setMyAvailableItems] = useState<Product[]>([]);
  const [exchangeModalOpen, setExchangeModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchProduct = async () => {
    const { data } = await supabase
      .from('products')
      .select(
        '*, product_images(*), category:categories(*), seller:users!products_seller_id_fkey(user_id, full_name, phone_number)'
      )
      .eq('product_id', productId)
      .single();

    if (data) setProduct(data as Product);
    setLoading(false);
  };

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const openExchangePicker = async () => {
    if (!profile) {
      Alert.alert('Login Required', 'Please sign in to propose a product exchange.');
      navigation.navigate('Auth');
      return;
    }
    const { data } = await supabase
      .from('products')
      .select('*, product_images(*)')
      .eq('seller_id', profile.user_id)
      .eq('availability_status', 'available');

    setMyAvailableItems((data as Product[]) || []);
    setExchangeModalOpen(true);
  };

  const handleSendExchange = async (offeredProduct: Product) => {
    try {
      await marketplaceFacade.requestExchange(profile, product!, offeredProduct);
      setExchangeModalOpen(false);
      Alert.alert('Exchange Sent', `Offered "${offeredProduct.title}" for "${product!.title}".`);
    } catch (err: any) {
      Alert.alert('Exchange Blocked', err.message);
    }
  };

  const handleMarkSold = async () => {
    try {
      await marketplaceFacade.updateProduct(profile, product!.product_id!, {
        availability_status: 'sold',
      });
      Alert.alert('Updated', 'Product marked as sold.');
      fetchProduct();
    } catch (err: any) {
      Alert.alert('Access Denied', err.message);
    }
  };

  const handleDeleteListing = async () => {
    try {
      await marketplaceFacade.deleteProduct(profile, product!.product_id!);
      Alert.alert('Deleted', 'Listing removed.');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Access Denied', err.message);
    }
  };

  const handleReportProduct = async () => {
    try {
      await marketplaceFacade.fileComplaint(profile, {
        complainant_id: profile?.user_id || '',
        reported_product_id: product!.product_id,
        reported_user_id: product!.seller_id,
        subject: `Reported Listing: ${product!.title}`,
        description: 'User flagged this product listing as suspicious or misleading.',
      });
      Alert.alert('Report Submitted', 'Our admin team will review this listing.');
    } catch (err: any) {
      Alert.alert('Cannot Report', err.message);
    }
  };

  if (loading || !product) {
    return <ActivityIndicator size="large" color="#2D6A4F" style={{ marginTop: 40 }} />;
  }

  const isOwner = profile?.user_id === product.seller_id;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Photo Gallery */}
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
        {product.product_images?.map((img, i) => (
          <Image key={img.image_id || i} source={{ uri: img.image_url }} style={styles.heroImage} />
        ))}
      </ScrollView>

      <View style={styles.body}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>{product.title}</Text>
          <Text style={styles.statusTag}>{product.availability_status.toUpperCase()}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.sellingPrice}>৳{Number(product.selling_price).toFixed(0)}</Text>
          <Text style={styles.originalPrice}>
            Original: ৳{Number(product.original_price).toFixed(0)}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Condition & Transparency Disclosures</Text>
        <View style={styles.infoGrid}>
          <Text style={styles.infoLine}>• Condition: {product.product_condition}</Text>
          <Text style={styles.infoLine}>• Category: {product.category?.category_name || 'N/A'}</Text>
          <Text style={styles.infoLine}>• Brand: {product.brand || 'Unbranded'}</Text>
          <Text style={styles.infoLine}>
            • Size / Color / Material: {product.size || '-'} / {product.color || '-'} /{' '}
            {product.material || '-'}
          </Text>
          <Text style={styles.infoLine}>
            • Purchased On: {product.original_purchase_date || 'Not specified'}
          </Text>
          <Text style={styles.infoLine}>
            • Duration of Usage: {product.usage_duration || 'Not specified'}
          </Text>
          <Text style={styles.damageLine}>
            • Damage Disclosure: {product.damage_disclosure || 'None'}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{product.description}</Text>

        <Text style={styles.sectionTitle}>Seller</Text>
        <Text style={styles.description}>{product.seller?.full_name || 'ReWear Seller'}</Text>

        {/* Action Buttons */}
        {!isOwner ? (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                product.availability_status !== 'available' && styles.disabledBtn,
              ]}
              disabled={product.availability_status !== 'available'}
              onPress={() => {
                if (!profile) {
                  Alert.alert('Login Required', 'Sign in to add items to your cart.');
                  navigation.navigate('Auth');
                  return;
                }
                addToCart(product);
              }}
            >
              <Text style={styles.btnText}>
                {product.availability_status === 'available' ? 'Add to Cart (COD)' : 'Unavailable'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={openExchangePicker}>
              <Text style={styles.secondaryBtnText}>Propose Product Exchange</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => {
                if (!profile) {
                  navigation.navigate('Auth');
                  return;
                }
                navigation.navigate('Chat', {
                  otherUserId: product.seller_id,
                  otherUserName: product.seller?.full_name || 'Seller',
                  productId: product.product_id,
                  productTitle: product.title,
                });
              }}
            >
              <Text style={styles.outlineBtnText}>Message Seller / Negotiate Price</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dangerLink} onPress={handleReportProduct}>
              <Text style={styles.dangerText}>Report Fake or Misleading Listing</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleMarkSold}>
              <Text style={styles.secondaryBtnText}>Mark Product as Sold</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteListing}>
              <Text style={styles.btnText}>Delete My Listing</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Exchange Picker Modal */}
      <Modal visible={exchangeModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Your Item to Offer</Text>
            {myAvailableItems.length === 0 ? (
              <Text style={styles.description}>
                You have no available listings with photos to offer. Publish an item first!
              </Text>
            ) : (
              myAvailableItems.map((mine) => (
                <TouchableOpacity
                  key={mine.product_id}
                  style={styles.offerRow}
                  onPress={() => handleSendExchange(mine)}
                >
                  <Text style={styles.offerTitle}>{mine.title}</Text>
                  <Text style={styles.offerPrice}>৳{mine.selling_price}</Text>
                </TouchableOpacity>
              ))
            )}
            <TouchableOpacity
              style={[styles.outlineBtn, { marginTop: 12 }]}
              onPress={() => setExchangeModalOpen(false)}
            >
              <Text style={styles.outlineBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  heroImage: { width: 380, height: 300, backgroundColor: '#E5E7EB' },
  body: { padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: '#111827', flex: 1 },
  statusTag: {
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: '#D8F3DC',
    color: '#1B4332',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginVertical: 10 },
  sellingPrice: { fontSize: 24, fontWeight: '800', color: '#1B4332' },
  originalPrice: { fontSize: 14, color: '#6B7280', textDecorationLine: 'line-through' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1B4332', marginTop: 14, marginBottom: 6 },
  infoGrid: { backgroundColor: '#F6F7F4', padding: 12, borderRadius: 10, gap: 4 },
  infoLine: { fontSize: 13, color: '#374151' },
  damageLine: { fontSize: 13, color: '#991B1B', fontWeight: '600', marginTop: 4 },
  description: { fontSize: 14, color: '#374151', lineHeight: 20 },
  actions: { marginTop: 20, gap: 10 },
  primaryBtn: { backgroundColor: '#2D6A4F', padding: 14, borderRadius: 10, alignItems: 'center' },
  disabledBtn: { backgroundColor: '#9CA3AF' },
  secondaryBtn: { backgroundColor: '#1B4332', padding: 14, borderRadius: 10, alignItems: 'center' },
  deleteBtn: { backgroundColor: '#DC2626', padding: 14, borderRadius: 10, alignItems: 'center' },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: '#2D6A4F',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  outlineBtnText: { color: '#2D6A4F', fontWeight: '700', fontSize: 14 },
  dangerLink: { alignItems: 'center', marginTop: 6 },
  dangerText: { color: '#DC2626', fontSize: 13, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#1B4332', marginBottom: 12 },
  offerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F6F7F4',
    borderRadius: 8,
    marginBottom: 8,
  },
  offerTitle: { fontWeight: '700', color: '#111827' },
  offerPrice: { fontWeight: '700', color: '#2D6A4F' },
});