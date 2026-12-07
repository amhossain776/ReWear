import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import { Category, ProductCondition } from '../types/models';
import { useAuth } from '../context/AuthContext';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';

const CONDITIONS: ProductCondition[] = [
  'Brand new',
  'Like new',
  'Gently used',
  'Moderately used',
  'Heavily used',
];

export default function SellProductScreen({ navigation }: any) {
  const { profile } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [material, setMaterial] = useState('');
  const [description, setDescription] = useState('');
  const [originalPurchaseDate, setOriginalPurchaseDate] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [usageDuration, setUsageDuration] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Gently used');
  const [damageDisclosure, setDamageDisclosure] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .order('category_id')
      .then(({ data }) => {
        if (data && data.length > 0) {
          setCategories(data as Category[]);
          setCategoryId(data[0].category_id);
        }
      });
  }, []);

  const pickPhotos = async () => {
    if (photoUris.length >= 5) {
      Alert.alert('Limit Reached', 'You can upload up to 5 photos per listing.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow photo library access.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 5 - photoUris.length,
      quality: 0.7,
    });

    if (!result.canceled) {
      const picked = result.assets.map((a) => a.uri);
      setPhotoUris((prev) => [...prev, ...picked].slice(0, 5));
    }
  };

  const handlePublish = async () => {
    setSubmitting(true);
    try {
      await marketplaceFacade.publishProduct(profile, {
        sellerId: profile?.user_id || '',
        categoryId,
        title,
        brand,
        size,
        color,
        material,
        description,
        condition,
        originalPrice: Number(originalPrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        usageDuration,
        originalPurchaseDate,
        damageDisclosure,
        photoUris,
      });

      Alert.alert('Published!', 'Your pre-loved item is now live on ReWear.');
      setTitle('');
      setBrand('');
      setDescription('');
      setOriginalPrice('');
      setSellingPrice('');
      setDamageDisclosure('');
      setPhotoUris([]);
      navigation.navigate('Browse');
    } catch (err: any) {
      // Displays exact System Rule #1 (Builder) or System Rule #3 (Proxy) message
      Alert.alert('Cannot Publish Listing', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>List a Pre-Loved Item</Text>

      {/* Photos (Rule #1) */}
      <Text style={styles.label}>Product Photos (Required: 1 to 5)</Text>
      <View style={styles.photoRow}>
        {photoUris.map((uri, idx) => (
          <TouchableOpacity
            key={uri + idx}
            onPress={() => setPhotoUris((prev) => prev.filter((_, i) => i !== idx))}
          >
            <Image source={{ uri }} style={styles.thumb} />
          </TouchableOpacity>
        ))}
        {photoUris.length < 5 && (
          <TouchableOpacity style={styles.addPhotoBtn} onPress={pickPhotos}>
            <Text style={styles.addPhotoText}>+ Photo</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.category_id}
            style={[styles.chip, categoryId === cat.category_id && styles.chipActive]}
            onPress={() => setCategoryId(cat.category_id)}
          >
            <Text style={[styles.chipText, categoryId === cat.category_id && styles.chipTextActive]}>
              {cat.category_name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput style={styles.input} placeholder="Product Title *" value={title} onChangeText={setTitle} />
      <TextInput style={styles.input} placeholder="Brand (e.g., Zara, Nike)" value={brand} onChangeText={setBrand} />

      <View style={styles.row}>
        <TextInput style={[styles.input, styles.half]} placeholder="Size (M, 42)" value={size} onChangeText={setSize} />
        <TextInput style={[styles.input, styles.half]} placeholder="Color" value={color} onChangeText={setColor} />
      </View>

      <TextInput style={styles.input} placeholder="Material (Cotton, Leather)" value={material} onChangeText={setMaterial} />
      <TextInput
        style={[styles.input, { height: 80 }]}
        placeholder="Detailed Description *"
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <Text style={styles.label}>Product Condition *</Text>
      <View style={styles.wrapRow}>
        {CONDITIONS.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, condition === c && styles.chipActive]}
            onPress={() => setCondition(c)}
          >
            <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Original Price (৳)"
          keyboardType="numeric"
          value={originalPrice}
          onChangeText={setOriginalPrice}
        />
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Selling Price (৳) *"
          keyboardType="numeric"
          value={sellingPrice}
          onChangeText={setSellingPrice}
        />
      </View>

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Purchased Date (e.g. Jan 2025)"
          value={originalPurchaseDate}
          onChangeText={setOriginalPurchaseDate}
        />
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Usage (e.g. 6 months)"
          value={usageDuration}
          onChangeText={setUsageDuration}
        />
      </View>

      <TextInput
        style={styles.input}
        placeholder="Existing Damage Disclosure (stains, tears, or 'None')"
        value={damageDisclosure}
        onChangeText={setDamageDisclosure}
      />

      <TouchableOpacity style={styles.submitBtn} onPress={handlePublish} disabled={submitting}>
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>Publish Listing</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 20, fontWeight: '800', color: '#1B4332', marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 6, marginTop: 4 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  thumb: { width: 68, height: 68, borderRadius: 8 },
  addPhotoBtn: {
    width: 68,
    height: 68,
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#2D6A4F',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
  },
  addPhotoText: { color: '#1B4332', fontWeight: '700', fontSize: 12 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D8E2DC',
    borderRadius: 10,
    padding: 11,
    marginBottom: 10,
    fontSize: 14,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16, backgroundColor: '#E5E7EB', marginRight: 6 },
  chipActive: { backgroundColor: '#2D6A4F' },
  chipText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  submitBtn: { backgroundColor: '#1B4332', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});