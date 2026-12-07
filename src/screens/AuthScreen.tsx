import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen({ navigation }: any) {
  const { signIn, signUp } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password || (isRegister && !fullName)) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      if (isRegister) {
        await signUp(fullName, email, phone, password);
        Alert.alert('Account Created', 'Welcome to ReWear! You are now signed in.');
      } else {
        await signIn(email, password);
      }
      if (navigation.canGoBack()) navigation.goBack();
    } catch (err: any) {
      Alert.alert('Authentication Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>ReWear</Text>
        <Text style={styles.subtitle}>Sustainable Pre-Loved Fashion Marketplace</Text>

        <View style={styles.card}>
          <Text style={styles.heading}>{isRegister ? 'Create Account' : 'Sign In (User / Admin)'}</Text>

          {isRegister && (
            <>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                value={fullName}
                onChangeText={setFullName}
              />
              <TextInput
                style={styles.input}
                placeholder="Phone Number (e.g., 017XXXXXXXX)"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Email Address"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password (min 6 characters)"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>{isRegister ? 'Register' : 'Login'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsRegister((v) => !v)} style={styles.switchBtn}>
            <Text style={styles.switchText}>
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F4' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brand: { fontSize: 34, fontWeight: '800', color: '#1B4332', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#52796F', textAlign: 'center', marginBottom: 28 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 14, elevation: 2 },
  heading: { fontSize: 18, fontWeight: '700', color: '#1B4332', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#D8E2DC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  primaryBtn: {
    backgroundColor: '#2D6A4F',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  switchBtn: { marginTop: 16, alignItems: 'center' },
  switchText: { color: '#2D6A4F', fontWeight: '600' },
});
