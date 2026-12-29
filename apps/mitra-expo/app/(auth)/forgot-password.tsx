import { useState } from 'react';
import { View, Linking, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Field, Isi, Kartu, Kepala, Screen, Text, Tombol } from '../../lib/ui';
import api from '../../lib/api';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email) { setError('Masukkan email Anda'); return; }
    setLoading(true); setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Terjadi kesalahan, coba lagi');
    } finally { setLoading(false); }
  };

  return (
    <Screen>
      <Kepala judul="Lupa password" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Isi atas={false} menu={false}>
          {!result ? (
            <Kartu>
              <Text style={{ color: colors.text2, fontSize: 14, lineHeight: 21, marginBottom: 16 }}>Masukkan email untuk menerima instruksi reset password</Text>
              {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.error, fontSize: 13, marginBottom: 14 }}>{error}</Text>}
              <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
              <Tombol label="Kirim instruksi reset" loading={loading} onPress={handleSubmit} style={{ marginTop: 6 }} />
            </Kartu>
          ) : (
            <Kartu style={{ alignItems: 'center', paddingVertical: 28 }}>
              <Ionicons name="checkmark-circle" size={48} color={colors.success} />
              <Text style={{ color: colors.text, fontSize: 19, fontWeight: '600', marginVertical: 8, textAlign: 'center' }}>{result.email_sent ? 'Email terkirim!' : 'Permintaan diterima'}</Text>
              <Text style={{ color: colors.text2, fontSize: 13.5, textAlign: 'center', lineHeight: 21, marginBottom: 20 }}>
                {result.email_sent
                  ? 'Silakan cek inbox email Anda untuk instruksi reset password. Cek juga folder spam.'
                  : 'Link reset tidak bisa dikirim ke email. Hubungi admin via WhatsApp di bawah, admin akan me-reset password dan mengirim password baru ke WhatsApp Anda.'}
              </Text>
              <View style={{ alignSelf: 'stretch', gap: 10 }}>
                {!!result.wa_url && <Tombol icon="logo-whatsapp" label="Hubungi CS via WhatsApp" onPress={() => Linking.openURL(result.wa_url)} />}
                <Tombol garis label="Kembali ke login" onPress={() => router.replace('/(auth)/login')} />
              </View>
            </Kartu>
          )}
        </Isi>
      </KeyboardAvoidingView>
    </Screen>
  );
}
