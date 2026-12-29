import { useState } from 'react';
import { View, Image, TouchableOpacity, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../lib/auth';
import { useTheme } from '../../lib/ThemeContext';
import { Field, Isi, Judul, Kartu, Screen, Text, Tombol } from '../../lib/ui';

const REGISTER_URL = 'https://mitra.mikalaglobalmedika.com/auth/register';

export default function LoginScreen() {
  const { colors } = useTheme();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleLogin = async () => {
    if (!email || !password) { setError('Email dan password wajib diisi'); return; }
    setLoading(true); setError('');
    try {
      await authService.login(email.trim().toLowerCase(), password);
      router.replace('/(app)');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Email atau password salah');
    } finally { setLoading(false); }
  };

  const handleRegister = () => {
    // Buka halaman register di browser
    Linking.openURL(REGISTER_URL);
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Isi menu={false}>
          <Image source={require('../../assets/images/icon.png')} style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: 'white', marginTop: 24, marginBottom: 24 }} />
          <Judul sub="Masuk ke akun Anda">{'Selamat datang\ndi Mikala Mitra'}</Judul>

          <Kartu>
            {!!error && (
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.error}1a`, borderRadius: 16, padding: 12, marginBottom: 14 }}>
                <Ionicons name="alert-circle" size={16} color={colors.error} />
                <Text style={{ color: colors.error, fontSize: 13, flex: 1 }}>{error}</Text>
              </View>
            )}
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
            <View>
              <Field label="Password" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry={!showPass} autoCapitalize="none" style={{ paddingRight: 52 }} />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} accessibilityRole="button" accessibilityLabel={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                style={{ position: 'absolute', right: 4, bottom: 16, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={19} color={colors.text3} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center', marginBottom: 10 }}>
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '500' }}>Lupa password?</Text>
            </TouchableOpacity>
            <Tombol label="Masuk" loading={loading} onPress={handleLogin} />
          </Kartu>

          <Tombol garis label="Daftar sebagai Mitra" onPress={handleRegister} />
          <Text style={{ color: colors.text3, fontSize: 12, textAlign: 'center', marginTop: 12 }}>Pendaftaran dilakukan melalui website resmi Mikala Global Medika</Text>
          <Text style={{ color: colors.text3, fontSize: 12, textAlign: 'center', marginTop: 20 }}>© 2026 Mikala Global Medika</Text>
        </Isi>
      </KeyboardAvoidingView>
    </Screen>
  );
}
