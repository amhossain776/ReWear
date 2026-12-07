import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { AppNotification, ExchangeRequest, Order } from '../types/models';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

type TabKey = 'orders' | 'exchanges' | 'notifications';

export default function OrdersExchangesScreen({ navigation }: any) {
  const { profile } = useAuth();
  const [tab, setTab] = useState<TabKey>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadData = async () => {
    if (!profile) return;
    const [ordRes, exRes, notifRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*, order_items(*, product:products(title, selling_price))')
        .eq('buyer_id', profile.user_id)
        .order('created_at', { ascending: false }),
      supabase
        .from('exchange_requests')
        .select(
          '*, requested_product:products!exchange_requests_requested_product_id_fkey(title), offered_product:products!exchange_requests_offered_product_id_fkey(title)'
        )
        .or(`requester_id.eq.${profile.user_id},receiver_id.eq.${profile.user_id}`)
        .order('created_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', profile.user_id)
        .order('created_at', { ascending: false }),
    ]);

    if (ordRes.data) setOrders(ordRes.data as Order[]);
    if (exRes.data) setExchanges(exRes.data as ExchangeRequest[]);
    if (notifRes.data) setNotifications(notifRes.data as AppNotification[]);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [profile])
  );

  const handleExchangeDecision = async (
    exchange: ExchangeRequest,
    status: 'accepted' | 'rejected' | 'completed'
  ) => {
    try {
      await marketplaceFacade.respondToExchange(profile, exchange, status);
      Alert.alert('Exchange Updated', `Status changed to ${status.toUpperCase()}.`);
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Sign in to view your orders, exchanges, and alerts.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Auth')}>
          <Text style={styles.btnText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {(['orders', 'exchanges', 'notifications'] as TabKey[]).map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
            onPress={() => setTab(key)}
          >
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>
              {key.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'orders' && (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.order_id!}
          contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={<Text style={styles.empty}>No orders placed yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>Order #{item.order_id?.slice(0, 8)}</Text>
                <Text style={styles.badge}>{item.order_status.toUpperCase()}</Text>
              </View>
              <Text style={styles.sub}>Total: ৳{Number(item.total_amount).toFixed(0)} ({item.payment_method})</Text>
              <Text style={styles.sub}>Delivery: {item.delivery_address}</Text>
              {item.cost_breakdown ? <Text style={styles.muted}>{item.cost_breakdown}</Text> : null}
            </View>
          )}
        />
      )}

      {tab === 'exchanges' && (
        <FlatList
          data={exchanges}
          keyExtractor={(item) => item.exchange_id!}
          contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={<Text style={styles.empty}>No exchange requests yet.</Text>}
          renderItem={({ item }) => {
            const isReceiver = item.receiver_id === profile.user_id;
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{isReceiver ? 'Incoming Offer' : 'Sent Offer'}</Text>
                  <Text style={styles.badge}>{item.status.toUpperCase()}</Text>
                </View>
                <Text style={styles.sub}>
                  Offered: {item.offered_product?.title || 'Item'} ⇄ Target:{' '}
                  {item.requested_product?.title || 'Item'}
                </Text>
                {isReceiver && item.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => handleExchangeDecision(item, 'accepted')}
                    >
                      <Text style={styles.btnText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleExchangeDecision(item, 'rejected')}
                    >
                      <Text style={styles.btnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {item.status === 'accepted' && (
                  <TouchableOpacity
                    style={[styles.acceptBtn, { marginTop: 8 }]}
                    onPress={() => handleExchangeDecision(item, 'completed')}
                  >
                    <Text style={styles.btnText}>Mark Exchange Completed</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      {tab === 'notifications' && (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.notification_id!}
          contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.badge}>{item.type}</Text>
              <Text style={[styles.title, { marginTop: 4 }]}>{item.title}</Text>
              <Text style={styles.sub}>{item.body}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E5E7EB' },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 3, borderColor: '#1B4332' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#6B7280' },
  tabTextActive: { color: '#1B4332' },
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 10, marginBottom: 10, elevation: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 13, color: '#374151', marginTop: 4 },
  muted: { fontSize: 11, color: '#6B7280', marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#D8F3DC',
    color: '#1B4332',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  acceptBtn: { flex: 1, backgroundColor: '#2D6A4F', padding: 10, borderRadius: 8, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: '#DC2626', padding: 10, borderRadius: 8, alignItems: 'center' },
  btn: { backgroundColor: '#2D6A4F', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8, marginTop: 12 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: '#6B7280', marginTop: 30 },
});