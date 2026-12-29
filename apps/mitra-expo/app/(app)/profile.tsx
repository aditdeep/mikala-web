import { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, Alert, Image, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Angka, Chips, Field, Info, Inisial, Isi, Kartu, Memuat, Screen, SubJudul, Text, Tombol } from '../../lib/ui';
import api from '../../lib/api';
import { authService } from '../../lib/auth';


export default function ProfileScreen() {
  const { colors } = useTheme();

  const [user, setUser]       = useState<any>(null);
  const [mitra, setMitra]     = useState<any>(null);
  const [stats, setStats]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'info'|'bank'|'password'>('info');
  const [editing, setEditing] = useState(false);
  const [fotoUrl, setFotoUrl] = useState('');

  const form = useRef({
    name:         { current: '' },
    phone:        { current: '' },
    alamat:       { current: '' },
    kelurahan:    { current: '' },
    kecamatan:    { current: '' },
    kota:         { current: '' },
    vaksin:       { current: '' },
    provinsi:     { current: '' },
    tglLahir:     { current: '' },
    jenisKelamin: { current: '' },
    pendidikan:   { current: '' },
    pengalaman:   { current: '' },
    bankName:     { current: '' },
    bankAcc:      { current: '' },
    bankAccName:  { current: '' },
    currentPass:  { current: '' },
    newPass:      { current: '' },
    confirmPass:  { current: '' },
  }).current;

  const [jenisKelamin, setJenisKelamin] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [initialValues, setInitialValues] = useState<any>({});

  useEffect(() => { loadProfile(); }, []);

  // isi form = nilai tersimpan; password selalu dikosongkan
  const resetForm = (vals: any) => {
    Object.entries(form).forEach(([k, f]) => { f.current = vals[k] || ''; });
    setJenisKelamin(vals.jenisKelamin || '');
    setFormKey(k => k + 1);
  };

  const loadProfile = async () => {
    try {
      const res = await api.get('/mitra/profile');
      const { user: u, mitra: m, stats: st } = res.data.data;
      setUser(u); setMitra(m); setStats(st);
      setFotoUrl(m?.foto_url || '');
      const vals = {
        name:         u?.name || '',
        phone:        u?.phone || '',
        // alamat di server = gabungan "jalan, kelurahan, kecamatan, kota, provinsi" (format admin);
        // server mengirim pecahannya di alamat_parts supaya bisa diedit per bagian
        alamat:       m?.alamat_parts ? (m.alamat_parts.alamat_jalan || '') : (m?.alamat || ''),
        kelurahan:    m?.alamat_parts?.kelurahan || '',
        kecamatan:    m?.alamat_parts?.kecamatan || '',
        kota:         m?.kota || '',
        vaksin:       m?.vaksin || '',
        provinsi:     m?.provinsi || '',
        tglLahir:     m?.tanggal_lahir?.split('T')[0] || '',
        pendidikan:   m?.pendidikan_terakhir || '',
        pengalaman:   m?.pengalaman || '',
        bankName:     m?.bank_name || '',
        bankAcc:      m?.bank_account || '',
        bankAccName:  m?.bank_account_name || '',
        jenisKelamin: m?.jenis_kelamin || '',
      };
      setInitialValues(vals);
      resetForm(vals);
    } catch (e) { console.log('Profile error:', e); }
    setLoading(false); setRefreshing(false);
  };

  // Foto profil sengaja TIDAK bisa diubah dari apps: foto dipakai di CV & ID card mitra,
  // jadi hanya admin (menu Rekrutmen) yg boleh mengganti.

  const handleSave = async () => {
    setSaving(true);
    try {
      let payload: any = {};

      if (activeTab === 'password') {
        if (!form.currentPass.current) { Alert.alert('Error', 'Masukkan password saat ini'); setSaving(false); return; }
        if (form.newPass.current.length < 8) { Alert.alert('Error', 'Password baru minimal 8 karakter'); setSaving(false); return; }
        if (form.newPass.current !== form.confirmPass.current) { Alert.alert('Error', 'Konfirmasi password tidak cocok'); setSaving(false); return; }
        payload = {
          current_password:          form.currentPass.current,
          new_password:              form.newPass.current,
          new_password_confirmation: form.confirmPass.current,
        };
      } else {
        const tgl = form.tglLahir.current || initialValues.tglLahir || '';
        payload = {
          name:              form.name.current || initialValues.name || '',
          phone:             form.phone.current || initialValues.phone || '',
          // dikirim per bagian; server menyusun ulang alamat gabungan (sinkron dgn admin)
          alamat_jalan:      form.alamat.current !== '' ? form.alamat.current : (initialValues.alamat || ''),
          kelurahan:         form.kelurahan.current !== '' ? form.kelurahan.current : (initialValues.kelurahan || ''),
          kecamatan:         form.kecamatan.current !== '' ? form.kecamatan.current : (initialValues.kecamatan || ''),
          kota:              form.kota.current !== '' ? form.kota.current : (initialValues.kota || ''),
          vaksin:            form.vaksin.current !== '' ? form.vaksin.current : (initialValues.vaksin || ''),
          provinsi:          form.provinsi.current !== '' ? form.provinsi.current : (initialValues.provinsi || ''),
          tanggal_lahir:     tgl || undefined,
          jenis_kelamin:     jenisKelamin || initialValues.jenisKelamin || undefined,
          pendidikan_terakhir: form.pendidikan.current !== '' ? form.pendidikan.current : (initialValues.pendidikan || ''),
          pengalaman:        form.pengalaman.current !== '' ? form.pengalaman.current : (initialValues.pengalaman || ''),
          bank_name:         form.bankName.current !== '' ? form.bankName.current : (initialValues.bankName || ''),
          bank_account:      form.bankAcc.current !== '' ? form.bankAcc.current : (initialValues.bankAcc || ''),
          bank_account_name: form.bankAccName.current !== '' ? form.bankAccName.current : (initialValues.bankAccName || ''),
        };
        Object.keys(payload).forEach(k => {
          if (payload[k] === undefined || payload[k] === null) delete payload[k];
        });
      }

      const res = await api.patch('/mitra/profile', payload);
      if (res.data.success !== false) {
        setEditing(false);
        Alert.alert('✅ Berhasil', 'Profil berhasil disimpan', [{ text: 'OK', onPress: loadProfile }]);
      } else {
        Alert.alert('Error', res.data.message || 'Gagal menyimpan');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Gagal menyimpan profil');
    }
    setSaving(false);
  };

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar dari akun?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: async () => {
        await authService.logout();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  if (loading) return <Memuat />;

  return (
    <Screen>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Isi refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProfile(); }}>
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          {fotoUrl
            ? <Image source={{ uri: fotoUrl }} accessibilityLabel="Foto profil" style={{ width: 96, height: 96, borderRadius: 48 }} />
            : <Inisial nama={user?.name} size={96} />}
          <Text style={{ color: colors.text, fontSize: 21, fontWeight: '600', marginTop: 12, textAlign: 'center' }}>{user?.name || '-'}</Text>
          <Text style={{ color: colors.text3, fontSize: 13 }}>{user?.email}</Text>
        </View>

        <Angka items={[
          { label: 'Total tugas', val: stats?.total_orders || 0 },
          { label: 'Selesai', val: stats?.completed_orders || 0 },
          { label: 'Berjalan', val: stats?.active_orders || 0 },
        ]} />

        <Chips value={activeTab} onChange={setActiveTab} items={[['info', 'Info'], ['bank', 'Bank'], ['password', 'Password']]} />

        <Kartu key={`${activeTab}-${formKey}`}>
            {activeTab === 'info' && <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <SubJudul style={{ marginBottom: 0 }}>Informasi pribadi</SubJudul>
                {editing
                  ? <Tombol kecil garis label="Batal" onPress={() => { setEditing(false); resetForm(initialValues); }} />
                  : <Tombol kecil label="Edit" onPress={() => setEditing(true)} />}
              </View>
              <Field label="Nama Lengkap" value={form.name.current} onChangeText={(v:string)=>form.name.current=v} placeholder="Nama lengkap" editable={editing}/>
              <Field label="Nomor HP" value={form.phone.current} onChangeText={(v:string)=>form.phone.current=v} placeholder="08xx" keyboardType="phone-pad" editable={editing}/>
              <Field label="Tanggal Lahir" value={form.tglLahir.current} onChangeText={(v:string)=>form.tglLahir.current=v} placeholder="YYYY-MM-DD" editable={editing}/>
              <Text style={{ color: colors.text3, fontSize: 13, marginBottom: 6 }}>Jenis Kelamin</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                {[['L', 'Laki-laki'], ['P', 'Perempuan']].map(([val, lbl]) => {
                  const on = jenisKelamin === val;
                  return (
                    <TouchableOpacity key={val} disabled={!editing} onPress={() => setJenisKelamin(val)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !editing }}
                      style={{ flex: 1, minHeight: 46, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.pill : colors.input, borderWidth: 1, borderColor: on ? colors.pill : colors.inputBorder }}>
                      <Text style={{ color: on ? colors.onPill : colors.text3, fontWeight: '500', fontSize: 13.5 }}>{lbl}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Field label="Alamat (jalan, nomor, RT/RW)" value={form.alamat.current} onChangeText={(v:string)=>form.alamat.current=v} placeholder="Jl. ... No. ..., RT/RW" editable={editing}/>
              <Field label="Kelurahan / Desa" value={form.kelurahan.current} onChangeText={(v:string)=>form.kelurahan.current=v} placeholder="Kelurahan / Desa" editable={editing}/>
              <Field label="Kecamatan" value={form.kecamatan.current} onChangeText={(v:string)=>form.kecamatan.current=v} placeholder="Kecamatan" editable={editing}/>
              <Field label="Kota" value={form.kota.current} onChangeText={(v:string)=>form.kota.current=v} placeholder="Kota" editable={editing}/>
              <Field label="Provinsi" value={form.provinsi.current} onChangeText={(v:string)=>form.provinsi.current=v} placeholder="Provinsi" editable={editing}/>
              <Field label="Vaksin" value={form.vaksin.current} onChangeText={(v:string)=>form.vaksin.current=v} placeholder="Covid, Hepatitis B" editable={editing}/>
              <Field label="Pendidikan" value={form.pendidikan.current} onChangeText={(v:string)=>form.pendidikan.current=v} placeholder="D3/S1 Keperawatan..." editable={editing}/>
              <Field label="Pengalaman" value={form.pengalaman.current} onChangeText={(v:string)=>form.pengalaman.current=v} placeholder="Pengalaman kerja..." multiline editable={editing}/>
            </>}

            {activeTab === 'bank' && <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <SubJudul style={{ marginBottom: 0 }}>Informasi bank</SubJudul>
                {editing
                  ? <Tombol kecil garis label="Batal" onPress={() => { setEditing(false); resetForm(initialValues); }} />
                  : <Tombol kecil label="Edit" onPress={() => setEditing(true)} />}
              </View>
              <Info>Data rekening untuk pembayaran gaji dan kredit</Info>
              <Field label="Nama Bank" value={form.bankName.current} onChangeText={(v:string)=>form.bankName.current=v} placeholder="BCA / BRI / Mandiri..." editable={editing}/>
              <Field label="Nomor Rekening" value={form.bankAcc.current} onChangeText={(v:string)=>form.bankAcc.current=v} placeholder="Nomor rekening" keyboardType="number-pad" editable={editing}/>
              <Field label="Nama Pemilik Rekening" value={form.bankAccName.current} onChangeText={(v:string)=>form.bankAccName.current=v} placeholder="Sesuai buku tabungan" editable={editing}/>
            </>}

            {activeTab === 'password' && <>
              <SubJudul>Ganti password</SubJudul>
              <Field label="Password Saat Ini" value={form.currentPass.current} onChangeText={(v:string)=>form.currentPass.current=v} placeholder="••••••••" secureTextEntry autoCapitalize="none"/>
              <Field label="Password Baru" value={form.newPass.current} onChangeText={(v:string)=>form.newPass.current=v} placeholder="Min. 8 karakter" secureTextEntry autoCapitalize="none"/>
              <Field label="Konfirmasi Password Baru" value={form.confirmPass.current} onChangeText={(v:string)=>form.confirmPass.current=v} placeholder="Ulangi password baru" secureTextEntry autoCapitalize="none"/>
            </>}

            {(activeTab === 'password' || editing) && <Tombol label="Simpan perubahan" loading={saving} onPress={handleSave} style={{ marginTop: 6 }} />}
        </Kartu>

        <Kartu style={{ paddingVertical: 4 }}>
          {([
            ['Syarat & Ketentuan', 'document-text-outline', () => router.push('/(app)/syarat-ketentuan')],
            ['Kebijakan Privasi', 'shield-checkmark-outline', () => router.push('/(app)/privacy-policy')],
            ['Hapus Akun', 'trash-outline', () => Linking.openURL('https://mikalaglobalmedika.com/hapus-akun')],
          ] as [string, any, () => void][]).map(([label, icon, buka], i) => (
            <TouchableOpacity key={label} onPress={buka} accessibilityRole="button" activeOpacity={0.7}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderTopWidth: i ? 1 : 0, borderColor: colors.glassBorder }}>
              <Ionicons name={icon} size={19} color={colors.text2} />
              <Text style={{ flex: 1, color: colors.text, fontSize: 14, fontWeight: '500' }}>{label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.text3} />
            </TouchableOpacity>
          ))}
        </Kartu>

        <TouchableOpacity onPress={handleLogout} accessibilityRole="button" activeOpacity={0.8}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 54, borderRadius: 99, backgroundColor: `${colors.error}1a` }}>
          <Ionicons name="log-out-outline" size={18} color={colors.error} />
          <Text style={{ color: colors.error, fontSize: 14, fontWeight: '600' }}>Keluar dari akun</Text>
        </TouchableOpacity>
      </Isi>
    </KeyboardAvoidingView>
    </Screen>
  );
}
