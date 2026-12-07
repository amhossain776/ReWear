import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { Category, Complaint, Order, Product, UserProfile } from '../types/models';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

type AdminTab = 'users' | 'products' | 'orders' | 'complaints' | 'categories';

export default function AdminDashboardScreen() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState('');

  const loadAll = async () => {
    const [u, p, o, c, cat] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('complaints').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('category_id'),
    ]);
    if (u.data) setUsers(u.data as UserProfile[]);
    if (p.data) setProducts(p.data as Product[]);
    if (o.data) setOrders(o.data as Order[]);
    if (c.data) setComplaints(c.data as Complaint[]);
    if (cat.data) setCategories(cat.data as Category[]);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleSuspend = async (target: UserProfile) => {
    await supabase
      .from('users')
      .update({ is_suspended: !target.is_suspended })
      .eq('user_id', target.user_id);
    loadAll();
  };

  const removeProduct = async (productId: string) => {
    try {
      await marketplaceFacade.deleteProduct(profile, productId);
      loadAll();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const advanceOrderStatus = async (order: Order) => {
    const nextMap: Record<string, string> = {
      pending: 'confirmed',
      confirmed: 'shipped',
      shipped: 'delivered',
    };
    const next = nextMap[order.order_status];
    if (!next) return;
    await supabase.from('orders').update({ order_status: next }).eq('order_id', order.order_id);
    loadAll();
  };

  const resolveComplaint = async (complaint: Complaint) => {
    const nextStatus = complaint.status === 'pending' ? 'under_review' : 'resolved';
    await supabase
      .from('complaints')
      .update({ status: nextStatus })
      .eq('complaint_id', complaint.complaint_id);
    loadAll();
  };

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    const { error } = await supabase
      .from('categories')
      .insert({ category_name: newCategory.trim() });
    if (error) Alert.alert('Error', error.message);
    setNewCategory('');
    loadAll();
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabRow}>
        {(['users', 'products', 'orders', 'complaints', 'categories'] as AdminTab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.slice(0, 4).toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'users' && (
        <FlatList
          data={users}
          keyExtractor={(i) => i.user_id}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.full_name} ({item.role})</Text>
              <Text style={styles.sub}>{item.email}</Text>
              <TouchableOpacity style={styles.actionBtn} onPress={() => toggleSuspend(item)}>
                <Text style={styles.btnText}>
                  {item.is_suspended ? 'Unsuspend User' : 'Suspend User'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {tab === 'products' && (
        <FlatList
          data={products}
          keyExtractor={(i) => i.product_id!}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.sub}>৳{item.selling_price} • {item.availability_status}</Text>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#DC2626' }]}
                onPress={() => removeProduct(item.product_id!)}
              >
                <Text style={styles.btnText}>Remove Flagged Listing</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {tab === 'orders' && (
        <FlatList
          data={orders}
          keyExtractor={(i) => i.order_id!}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>Order #{item.order_id?.slice(0, 8)} • ৳{item.total_amount}</Text>
              <Text style={styles.sub}>Status: {item.order_status.toUpperCase()}</Text>
              {item.order_status !== 'delivered' && item.order_status !== 'cancelled' && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => advanceOrderStatus(item)}>
                  <Text style={styles.btnText}>Advance Order Status</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}

      {tab === 'complaints' && (
        <FlatList
          data={complaints}
          keyExtractor={(i) => i.complaint_id!}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.subject}</Text>
              <Text style={styles.sub}>{item.description}</Text>
              <Text style={styles.sub}>Status: {item.status.toUpperCase()}</Text>
              {item.status !== 'resolved' && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => resolveComplaint(item)}>
                  <Text style={styles.btnText}>
                    {item.status === 'pending' ? 'Mark Under Review' : 'Mark Resolved'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}

      {tab === 'categories' && (
        <View style={{ padding: 12, flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <TextInput
              style={styles.input}
              placeholder="New Category Name"
              value={newCategory}
              onChangeText={setNewCategory}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addCategory}>
              <Text style={styles.btnText}>Add</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={categories}
            keyExtractor={(i) => String(i.category_id)}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.title}>{item.category_name}</Text>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E5E7EB' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderColor: '#1B4332' },
  tabText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  tabTextActive: { color: '#1B4332' },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 10, marginBottom: 10 },
  title: { fontWeight: '700', fontSize: 15, color: '#111827' },
  sub: { fontSize: 12, color: '#4B5563', marginTop: 3 },
  actionBtn: {
    marginTop: 8,
    backgroundColor: '#2D6A4F',
    padding: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: '#D8E2DC' },
  addBtn: { backgroundColor: '#1B4332', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 8 },
});