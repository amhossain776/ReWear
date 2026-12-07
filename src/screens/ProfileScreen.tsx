import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { Complaint, Product } from '../types/models';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

export default function ProfileScreen({ navigation }: any) {
  const { profile, updateProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone_number || '');
  const [myListings, setMyListings] = useState<Product[]>([]);
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);

  // Complaint box state
  const [subject, setSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [evidenceUri, setEvidenceUri] = useState<string | undefined>(undefined);

  const loadPersonalData = async () => {
    if (!profile) return;
    setFullName(profile.full_name);
    setPhone(profile.phone_number || '');

    const [{ data: listings }, { data: complaints }] = await Promise.all([
      supabase.from('products').select('*').eq('seller_id', profile.user_id),
      supabase
        .from('complaints')
        .select('*')
        .eq('complainant_id', profile.user_id)
        .order('created_at', { ascending: false }),
    ]);
    if (listings) setMyListings(listings as Product[]);
    if (complaints) setMyComplaints(complaints as Complaint[]);
  };

  useFocusEffect(
    useCallback(() => {
      loadPersonalData();
    }, [profile])
  );

  const pickEvidence = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setEvidenceUri(res.assets[0].uri);
  };

  const handleSaveProfile = async () => {
    try {
      await updateProfile(fullName, phone);
      Alert.alert('Saved', 'Profile updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleSubmitComplaint = async () => {
    if (!subject.trim() || !complaintDesc.trim()) {
      Alert.alert('Missing Details', 'Enter a subject and description.');
      return;
    }
    try {
      await marketplaceFacade.fileComplaint(profile, {
        complainant_id: profile!.user_id,
        subject: subject.trim(),
        description: complaintDesc.trim(),
        evidence_url: evidenceUri,
      });
      setSubject('');
      setComplaintDesc('');
      setEvidenceUri(undefined);
      Alert.alert('Complaint Submitted', 'Status: Pending admin review.');
      loadPersonalData();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>You are browsing as a Guest.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Auth')}>
          <Text style={styles.btnText}>Sign In / Register</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {profile.role === 'admin' && (
        <TouchableOpacity
          style={styles.adminBanner}
          onPress={() => navigation.navigate('AdminDashboard')}
        >
          <Text style={styles.adminBannerText}>Open Admin Moderation Dashboard →</Text>
        </TouchableOpacity>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>My Profile ({profile.role.toUpperCase()})</Text>
        <Text style={styles.email}>{profile.email}</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Full Name" />
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Phone Number" />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveProfile}>
          <Text style={styles.btnText}>Update Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>My Listings ({myListings.length})</Text>
        {myListings.map((item) => (
          <TouchableOpacity
            key={item.product_id}
            style={styles.listRow}
            onPress={() => navigation.navigate('ProductDetail', { productId: item.product_id })}
          >
            <Text style={styles.listTitle}>{item.title}</Text>
            <Text style={styles.listMeta}>
              ৳{item.selling_price} • {item.availability_status.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Submit Complaint / Support Report</Text>
        <TextInput
          style={styles.input}
          placeholder="Complaint Subject"
          value={subject}
          onChangeText={setSubject}
        />
        <TextInput
          style={[styles.input, { height: 70 }]}
          placeholder="Describe your issue..."
          multiline
          value={complaintDesc}
          onChangeText={setComplaintDesc}
        />
        <TouchableOpacity style={styles.outlineBtn} onPress={pickEvidence}>
          <Text style={styles.outlineText}>
            {evidenceUri ? 'Evidence Photo Attached ✓' : 'Attach Screenshot / Photo (Optional)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.primaryBtn, { marginTop: 8 }]} onPress={handleSubmitComplaint}>
          <Text style={styles.btnText}>Submit Complaint</Text>
        </TouchableOpacity>

        {myComplaints.map((c) => (
          <View key={c.complaint_id} style={styles.complaintRow}>
            <Text style={styles.listTitle}>{c.subject}</Text>
            <Text style={styles.statusPill}>{c.status.toUpperCase()}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.btnText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  empty: { fontSize: 15, color: '#4B5563', marginBottom: 14 },
  adminBanner: { backgroundColor: '#1B4332', padding: 14, borderRadius: 10, marginBottom: 14 },
  adminBannerText: { color: '#D8F3DC', fontWeight: '800', textAlign: 'center', fontSize: 15 },
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1B4332', marginBottom: 8 },
  email: { fontSize: 13, color: '#6B7280', marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#D8E2DC',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    fontSize: 14,
  },
  primaryBtn: { backgroundColor: '#2D6A4F', padding: 12, borderRadius: 8, alignItems: 'center' },
  outlineBtn: { borderWidth: 1, borderColor: '#2D6A4F', padding: 10, borderRadius: 8, alignItems: 'center' },
  outlineText: { color: '#2D6A4F', fontWeight: '700', fontSize: 13 },
  logoutBtn: { backgroundColor: '#DC2626', padding: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  listRow: { paddingVertical: 8, borderBottomWidth: 1, borderColor: '#F3F4F6' },
  listTitle: { fontWeight: '700', color: '#111827' },
  listMeta: { fontSize: 12, color: '#6B7280' },
  complaintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: '#F3F4F6',
  },
  statusPill: { fontSize: 10, fontWeight: '700', color: '#1B4332', backgroundColor: '#D8F3DC', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4 },
});