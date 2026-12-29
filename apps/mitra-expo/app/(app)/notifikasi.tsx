import { useState, useCallback } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Isi, Kartu, Kepala, Kosong, Memuat, Screen, Text, Tombol } from '../../lib/ui';
import api from '../../lib/api';

export default function NotifikasiScreen() {
  const { colors } = useTheme();
  const [notifs, setNotifs]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread]     = useState(0);

  useFocusEffect(useCallback(() => { loadNotifs(); }, []));

  const loadNotifs = async () => {
    try {
      const res = await api.get('/mitra/notifikasi');
      setNotifs(res.data?.data?.data || res.data?.data || []);
      setUnread(res.data?.unread_count || 0);
    } catch {}
    setLoading(false); setRefreshing(false);
  };

  const markRead = async (id: number) => {
    try {
      await api.patch(`/notifikasi/${id}/read`);
      setNotifs(prev => prev.map(n => n.id === id ? {...n, is_read: true} : n));
      setUnread(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifikasi/mark-all-read');
      setNotifs(prev => prev.map(n => ({...n, is_read: true})));
      setUnread(0);
    } catch {}
  };

  const TIPE: any = { job: 'briefcase', gaji: 'wallet', pelatihan: 'book', rekrutmen: 'person-add' };

  if (loading) return <Memuat />;

  return (
    <Screen>
      <Kepala judul={unread > 0 ? `Notifikasi (${unread})` : 'Notifikasi'} onBack={() => router.back()}>
        {unread > 0 && <Tombol kecil garis label="Baca semua" onPress={markAllRead} />}
      </Kepala>
      <Isi atas={false} menu={false} refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadNotifs(); }}>
        {notifs.length === 0 ? <Kosong icon="notifications-outline" judul="Belum ada notifikasi" /> : notifs.map(n => (
          <Kartu key={n.id} onPress={() => markRead(n.id)} style={{ flexDirection: 'row', gap: 12, borderColor: n.is_read ? colors.glassBorder : colors.primary }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: `${colors.primary}22` }}>
              <Ionicons name={TIPE[n.type] || 'notifications'} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={{ flex: 1, color: colors.text, fontSize: 14, fontWeight: n.is_read ? '500' : '600' }}>{n.title}</Text>
                {!n.is_read && <View accessibilityLabel="Belum dibaca" style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, marginTop: 6 }} />}
              </View>
              <Text style={{ color: colors.text2, fontSize: 13, lineHeight: 20, marginTop: 3 }}>{n.message || n.body}</Text>
              <Text style={{ color: colors.text3, fontSize: 12, marginTop: 6 }}>
                {n.created_at ? new Date(n.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : ''}
              </Text>
            </View>
          </Kartu>
        ))}
      </Isi>
    </Screen>
  );
}
