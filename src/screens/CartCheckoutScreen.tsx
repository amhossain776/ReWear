import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

export default function CartCheckoutScreen({ navigation }: any) {
  const { profile } = useAuth();
  const { cartItems, removeFromCart, clearCart } = useCart();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [insideDhaka, setInsideDhaka] = useState(true);
  const [addEcoPackaging, setAddEcoPackaging] = useState(false);
  const [applySlowFashionPromo, setApplySlowFashionPromo] = useState(false);
  const [placing, setPlacing] = useState(false);

  // Live Decorator Pattern calculation
  const decoratedSummary = useMemo(() => {
    return marketplaceFacade.calculateCheckoutSummary(cartItems, {
      deliveryAddress,
      insideDhaka,
      addEcoPackaging,
      applySlowFashionPromo,
    });
  }, [cartItems, insideDhaka, addEcoPackaging, applySlowFashionPromo, deliveryAddress]);

  const handlePlaceOrder = async () => {
    if (!deliveryAddress.trim()) {
      Alert.alert('Delivery Address Required', 'Please enter your delivery address.');
      return;
    }
    setPlacing(true);
    try {
      await marketplaceFacade.placeCODOrder(profile, cartItems, {
        deliveryAddress: deliveryAddress.trim(),
        insideDhaka,
        addEcoPackaging,
        applySlowFashionPromo,
      });
      clearCart();
      Alert.alert('Order Confirmed!', 'Your Cash on Delivery order has been placed.');
      navigation.navigate('Activity');
    } catch (err: any) {
      Alert.alert('Checkout Failed', err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyTitle}>Your Shopping Cart is Empty</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Browse')}>
          <Text style={styles.btnText}>Explore Pre-Loved Fashion</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Shopping Cart ({cartItems.length})</Text>

      {cartItems.map((item) => (
        <View key={item.product_id} style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemSub}>{item.product_condition} • ৳{item.selling_price}</Text>
          </View>
          <TouchableOpacity onPress={() => removeFromCart(item.product_id!)}>
            <Text style={styles.removeText}>Remove</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.label}>Delivery Address (Cash on Delivery)</Text>
      <TextInput
        style={styles.input}
        placeholder="House, Road, Area, City"
        multiline
        value={deliveryAddress}
        onChangeText={setDeliveryAddress}
      />

      {/* Decorator Pattern Interactive Add-Ons */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Checkout Add-Ons (Decorator Pattern)</Text>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Inside Dhaka Delivery (৳70 vs ৳130)</Text>
          <Switch value={insideDhaka} onValueChange={setInsideDhaka} />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Recycled Eco-Packaging (+৳40)</Text>
          <Switch value={addEcoPackaging} onValueChange={setAddEcoPackaging} />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Slow Fashion Promo (-৳50)</Text>
          <Switch value={applySlowFashionPromo} onValueChange={setApplySlowFashionPromo} />
        </View>

        <View style={styles.divider} />
        <Text style={styles.breakdown}>{decoratedSummary.getBreakdown()}</Text>
        <Text style={styles.total}>Total Payable (COD): ৳{decoratedSummary.getCost().toFixed(0)}</Text>
      </View>

      <TouchableOpacity style={styles.checkoutBtn} onPress={handlePlaceOrder} disabled={placing}>
        {placing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Place Cash on Delivery Order</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 14 },
  heading: { fontSize: 20, fontWeight: '800', color: '#1B4332', marginBottom: 12 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  itemTitle: { fontWeight: '700', fontSize: 15, color: '#111827' },
  itemSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  removeText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  label: { fontWeight: '700', color: '#374151', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D8E2DC',
    borderRadius: 10,
    padding: 12,
    minHeight: 65,
  },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginTop: 14 },
  cardTitle: { fontWeight: '800', color: '#1B4332', marginBottom: 10 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  toggleLabel: { fontSize: 13, color: '#374151', flex: 1 },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 10 },
  breakdown: { fontSize: 12, color: '#4B5563', lineHeight: 18 },
  total: { fontSize: 18, fontWeight: '800', color: '#1B4332', marginTop: 8 },
  checkoutBtn: {
    backgroundColor: '#1B4332',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  btn: { backgroundColor: '#2D6A4F', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});