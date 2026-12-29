import { useEffect, useState, useCallback } from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Angka, IkonBtn, Isi, KartuWarna, Memuat, PINK, BIRU, HIJAU, Screen, SubJudul, Text, TINTA } from '../../lib/ui';
import api from '../../lib/api';
import { authService } from '../../lib/auth';

const STATUS: any = { pending: 'Menunggu\nverifikasi', verified: 'Kamu sudah\nterverifikasi', rejected: 'Pendaftaran\nditolak' };
const MENU: [string, any, string, [string, string]][] = [
  ['Tugas', 'briefcase', '/(app)/jobs', PINK],
  ['Pelatihan', 'book', '/(app)/pelatihan', BIRU],
  ['Gaji', 'wallet', '/(app)/gaji', HIJAU],
  ['Cuti', 'calendar', '/(app)/cuti', ['#ffd39b', '#ff9a78']],
];

export default function HomeScreen() {
  const { isDark, colors, toggleTheme } = useTheme();
  const [user, setUser]       = useState<any>(null);
  const [rekrutmen, setRekrutmen] = useState<any>(null);
  const [tugas, setTugas]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const u = await authService.getUser();
      setUser(u);
      let r = await api.get('/mitra/status-rekrutmen').catch(()=>null);
      if (!r) { await new Promise(res=>setTimeout(res,1500)); r = await api.get('/mitra/status-rekrutmen').catch(()=>null); }
      if (r?.data?.data) setRekrutmen(r.data.data);
    } catch {}
    setLoading(false); setRefreshing(false);
  };

  const loadRingkasan = () => {
    api.get('/mitra/notifikasi').then(n => setUnread(n.data?.unread_count || 0)).catch(() => {});
    api.get('/mitra/dashboard').then(d => setTugas((d.data?.data?.recent_jobs || []).filter((j: any) => j.status === 'in_progress'))).catch(() => {});
  };
  useFocusEffect(useCallback(() => { loadRingkasan(); }, []));

  if (loading) return <Memuat />;
  const st = rekrutmen?.status_rekrutmen;

  return (
    <Screen>
      <Isi refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); loadRingkasan(); }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: 21 }}>Halo, <Text style={{ fontWeight: '600' }}>{user?.name?.split(' ')[0] || 'Mitra'}</Text> 👋</Text>
          <IkonBtn icon="notifications-outline" label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'} onPress={() => router.push('/(app)/notifikasi')}>
            {unread > 0 && (
              <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#d92d3f', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Text maxFontSizeMultiplier={1} style={{ color: 'white', fontSize: 10, fontWeight: '600' }}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            )}
          </IkonBtn>
          <IkonBtn icon={isDark ? 'sunny-outline' : 'moon-outline'} label={isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'} onPress={toggleTheme} />
        </View>

        <LinearGradient colors={['#2a1030', '#4b2358', '#6a3aa0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.6 }} style={{ borderRadius: 30, padding: 22, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#e4d3ee', fontSize: 12.5 }}>Status rekrutmen</Text>
            <Text style={{ color: 'white', fontSize: 20, lineHeight: 28, fontWeight: '600', marginTop: 2 }}>{rekrutmen ? (STATUS[st] || st || 'Belum ada') : 'Memuat...'}</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/jobs')} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', backgroundColor: 'white', borderRadius: 99, paddingHorizontal: 20, marginTop: 14 }}>
              <Text style={{ color: '#1b1b33', fontSize: 14, fontWeight: '600' }}>Lihat tugas</Text>
            </TouchableOpacity>
          </View>
          <Image source={require('../../assets/images/icon.png')} style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: 'white' }} />
        </LinearGradient>

        {st === 'verified' && (
          <Angka items={[
            { label: 'Rate per job', val: `Rp ${Number(rekrutmen?.price_rate || 0).toLocaleString('id-ID')}` },
            { label: 'Pembayaran', val: rekrutmen?.payment_type ? rekrutmen.payment_type[0].toUpperCase() + rekrutmen.payment_type.slice(1) : '-' },
          ]} />
        )}

        <SubJudul style={{ marginTop: 8 }}>Menu cepat</SubJudul>
        <View style={{ flexDirection: 'row', marginBottom: 24 }}>
          {MENU.map(([label, icon, route, warna]) => (
            <TouchableOpacity key={label} onPress={() => router.push(route as any)} accessibilityRole="button" activeOpacity={0.8} style={{ flex: 1, alignItems: 'center' }}>
              <LinearGradient colors={warna} style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                <Ionicons name={icon} size={24} color={TINTA} />
              </LinearGradient>
              <Text style={{ color: colors.text2, fontSize: 13 }}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tugas.length > 0 && <SubJudul>Tugas berjalan</SubJudul>}
        {tugas.map(j => (
          <TouchableOpacity key={j.id} activeOpacity={0.85} onPress={() => router.push('/(app)/jobs')} accessibilityRole="button">
            <KartuWarna warna={PINK}>
              <Text style={{ color: TINTA, fontSize: 12.5 }}>{j.tipe_layanan}</Text>
              <Text style={{ color: TINTA, fontSize: 20, fontWeight: '600' }}>{j.pasien?.nama_lengkap || 'Pasien'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 24, padding: 10, paddingLeft: 18, marginTop: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#1b1b33', fontSize: 14, fontWeight: '600' }}>{j.tanggal_mulai ? `Mulai ${new Date(j.tanggal_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Tanggal mulai belum diisi'}</Text>
                  <Text style={{ color: '#68657f', fontSize: 12.5 }}>Hari ke-{j.total_hari}</Text>
                </View>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#1b1b33', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="arrow-forward" size={20} color="white" />
                </View>
              </View>
            </KartuWarna>
          </TouchableOpacity>
        ))}
      </Isi>
    </Screen>
  );
}
