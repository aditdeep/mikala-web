import { useState, useCallback } from 'react';
import { View, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Field, Info, Isi, Kartu, KartuWarna, Kepala, Kosong, Panel, PINK, Screen, SubJudul, Tag, Text, TINTA, Tombol } from '../../lib/ui';
import apiClient from '../../lib/api';

export default function CutiScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [data, setData] = useState<any>({ data: [], stats: { max_per_bulan: 2, terpakai_bulanan: 0, sisa_bulanan: 2 } });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [alasan, setAlasan] = useState('');

  const fetchCuti = async () => {
    try {
      const res: any = await apiClient.get('/mitra/cuti');
      setData(res.data);
    } catch {}
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { fetchCuti(); }, []));

  const handleSubmit = async () => {
    if (!tanggalMulai || !tanggalSelesai || !alasan.trim()) {
      Alert.alert('Error', 'Lengkapi semua data cuti'); return;
    }
    setSubmitting(true);
    try {
      await apiClient.post('/mitra/cuti', { tanggal_mulai: tanggalMulai, tanggal_selesai: tanggalSelesai, alasan });
      Alert.alert('Berhasil', 'Pengajuan cuti dikirim, menunggu persetujuan');
      setShowForm(false);
      setTanggalMulai(''); setTanggalSelesai(''); setAlasan('');
      fetchCuti();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'gagal');
    }
    setSubmitting(false);
  };

  const STATUS: any = { pending: ['Menunggu', colors.warning], approved: ['Disetujui', colors.success], rejected: ['Ditolak', colors.error] };
  const { sisa_bulanan, max_per_bulan, terpakai_bulanan } = data.stats;

  return (
    <Screen>
      <Kepala judul="Cuti" onBack={() => router.back()}>
        <Tombol kecil icon="add" label="Ajukan" onPress={() => setShowForm(true)} />
      </Kepala>
      <Isi atas={false} menu={false}>
        <KartuWarna warna={PINK} style={{ marginBottom: 24 }}>
          <Text style={{ color: TINTA, fontSize: 13 }}>Kuota cuti bulan ini</Text>
          <Text style={{ color: TINTA, fontSize: 32, fontWeight: '600' }}>{sisa_bulanan} <Text style={{ fontSize: 14 }}>dari {max_per_bulan} hari tersisa</Text></Text>
          <Text style={{ color: TINTA, fontSize: 13 }}>Sudah digunakan {terpakai_bulanan} hari</Text>
        </KartuWarna>

        <SubJudul>Riwayat pengajuan</SubJudul>
        {loading ? <ActivityIndicator color={colors.text} style={{ marginTop: 20 }} />
          : data.data.length === 0 ? <Kosong icon="calendar-outline" judul="Belum ada pengajuan cuti" />
          : data.data.map((c: any) => {
            const [label, warna] = STATUS[c.status] || STATUS.pending;
            return (
              <Kartu key={c.id}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                      {new Date(c.tanggal_mulai).toLocaleDateString('id-ID',{day:'numeric',month:'short'})} – {new Date(c.tanggal_selesai).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}
                    </Text>
                    <Text style={{ color: colors.text3, fontSize: 12.5 }}>{c.jumlah_hari} hari</Text>
                    <Text style={{ color: colors.text2, fontSize: 13, marginTop: 6 }}>{c.alasan}</Text>
                  </View>
                  <Tag label={label} warna={warna} />
                </View>
                {!!c.catatan_admin && <Text style={{ color: colors.text2, fontSize: 12.5, marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: colors.bg3 }}>Catatan admin: {c.catatan_admin}</Text>}
              </Kartu>
            );
          })}
      </Isi>

      <Panel visible={showForm} judul="Ajukan cuti" onClose={() => setShowForm(false)}>
        <Info>Sisa kuota bulan ini {sisa_bulanan} hari, maksimal {max_per_bulan} hari per bulan.</Info>
        <Field label="Tanggal mulai *" value={tanggalMulai} onChangeText={setTanggalMulai} placeholder="YYYY-MM-DD" />
        <Field label="Tanggal selesai *" value={tanggalSelesai} onChangeText={setTanggalSelesai} placeholder="YYYY-MM-DD" />
        <Field label="Alasan cuti *" value={alasan} onChangeText={setAlasan} placeholder="Contoh: Acara keluarga" multiline />
        <Tombol label="Kirim pengajuan" loading={submitting} onPress={handleSubmit} style={{ marginTop: 6 }} />
      </Panel>
    </Screen>
  );
}
