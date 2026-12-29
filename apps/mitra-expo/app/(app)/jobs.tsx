import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { View, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { BIRU, Chips, Inisial, Isi, Judul, Kartu, Kepala, Kosong, Memuat, PINK, Screen, Tag, Text, Tombol } from '../../lib/ui';
import api from '../../lib/api';

// Tugas = penempatan mitra dari Deal Customer Care (cc_leads). Status diatur CC dari panel
// internal (Tandai Deal = berjalan, Stop = selesai), jadi mitra cuma lihat, tidak mengubah.
const STATUS_LABEL: any = { in_progress: 'Berjalan', completed: 'Selesai' };

const rupiah = (n: any) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;
const tgl = (d?: string | null, long = false) => d
  ? new Date(d).toLocaleDateString('id-ID', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' })
  : '-';
const toWa = (phone?: string | null) => {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.startsWith('0')) p = '62' + p.slice(1);
  else if (p.startsWith('8')) p = '62' + p;
  return p;
};

export default function JobsScreen() {
  const { colors } = useTheme();
  const [jobs, setJobs]         = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [filter, setFilter]     = useState('all');
  const warnaStatus = (st: string) => st === 'in_progress' ? colors.success : st === 'completed' ? colors.text3 : colors.warning;

  useFocusEffect(useCallback(() => { loadJobs(); }, []));

  const loadJobs = async () => {
    try {
      const res = await api.get('/mitra/jobs');
      setJobs(res.data.data || []);
    } catch (e) { console.log('Jobs error:', e); }
    setLoading(false); setRefreshing(false);
  };

  const filtered = filter === 'all' ? jobs : jobs.filter(j => j.status === filter);

  if (loading) return <Memuat />;

  if (selected) {
    const p = selected.pasien || {};
    const pj = selected.klien || {};
    const alamat = selected.alamat_layanan || p.alamat;
    return (
      <Screen>
        <Kepala judul="Detail tugas" onBack={() => setSelected(null)} />
        <Isi atas={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
            <Inisial nama={p.nama_lengkap} size={64} warna={selected.status === 'in_progress' ? PINK : BIRU} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.text, fontSize: 20, fontWeight: '600' }}>{p.nama_lengkap || 'Pasien'}</Text>
              <Text style={{ color: colors.text3, fontSize: 13 }}>{selected.tipe_layanan}{selected.kode_order ? ` · ${selected.kode_order}` : ''}</Text>
              <Tag label={STATUS_LABEL[selected.status] || selected.status} warna={warnaStatus(selected.status)} />
            </View>
          </View>

          {!!pj.phone && <Tombol label="WhatsApp PJ" icon="logo-whatsapp" onPress={() => Linking.openURL(`https://wa.me/${toWa(pj.phone)}`)} style={{ marginBottom: 10 }} />}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            {!!pj.phone && <Tombol garis label="Telepon" icon="call-outline" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${String(pj.phone).replace(/[^\d+]/g, '')}`)} />}
            {!!alamat && <Tombol garis label="Peta" icon="map-outline" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alamat)}`)} />}
          </View>

          <Kartu style={{ paddingVertical: 4 }}>
          {[
            ['Pasien', p.nama_lengkap || '-'],
            ['Tanggal Lahir', p.tanggal_lahir ? tgl(p.tanggal_lahir) : '-'],
            ['Alamat', alamat || '-'],
            ['Diagnosa', [p.riwayat_penyakit, p.deskripsi_diagnosa].filter((v, i, a) => v && a.indexOf(v) === i).join(' — ') || '-'],
            ['Mobilisasi', p.mobilisasi || '-'],
            ['Alat Medis', p.alat_medis || '-'],
            ['Penanggung Jawab', pj.nama_lengkap ? `${pj.nama_lengkap}${pj.hubungan_dengan_pasien ? ` (${pj.hubungan_dengan_pasien})` : ''}` : '-'],
            ['Kontak PJ', pj.phone || '-'],
            ['Jasa Disetujui', selected.deskripsi_layanan || '-'],
            ['Mulai', tgl(selected.tanggal_mulai, true)],
            ...(selected.tanggal_selesai ? [['Selesai', tgl(selected.tanggal_selesai, true)]] : []),
            ['Gaji / Bulan', selected.gaji_bulanan ? rupiah(selected.gaji_bulanan) : '-'],
            ['Hari Berjalan', selected.total_hari != null ? `${selected.total_hari} hari` : '-'],
            ['Estimasi Pendapatan', selected.estimasi_earning != null ? rupiah(selected.estimasi_earning) : '-'],
            ['Catatan', selected.catatan || '-'],
          ].map(([label, val], i) => (
            <View key={String(label)} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: colors.glassBorder }}>
              <Text style={{ color: colors.text3, fontSize: 12.5 }}>{label}</Text>
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500', marginTop: 2 }}>{String(val)}</Text>
            </View>
          ))}
          </Kartu>
          <Text style={{ color: colors.text3, fontSize: 12, lineHeight: 18 }}>
            Estimasi pendapatan dihitung kasar dari gaji/bulan. Angka resmi ada di menu Gaji setelah payroll diproses Finance. Perubahan jadwal/penempatan hubungi tim Customer Care.
          </Text>
        </Isi>
      </Screen>
    );
  }

  return (
    <Screen>
      <Isi refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadJobs(); }}>
        <Judul sub={`${jobs.filter(j => j.status === 'in_progress').length} berjalan · ${jobs.length} total`}>{'Tugas\nPenempatan'}</Judul>
        <Chips value={filter} onChange={setFilter} items={[['all', 'Semua'], ['in_progress', 'Berjalan'], ['completed', 'Selesai']]} />
        {filtered.length === 0 ? (
          <Kosong icon="briefcase-outline" judul="Belum ada tugas" sub="Penempatan dari tim Customer Care akan muncul di sini." />
        ) : filtered.map(job => (
          <Kartu key={job.id} onPress={() => setSelected(job)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Inisial nama={job.pasien?.nama_lengkap} warna={job.status === 'in_progress' ? PINK : BIRU} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{job.pasien?.nama_lengkap || `Tugas #${job.id}`}</Text>
                <Text style={{ color: colors.text3, fontSize: 12.5 }}>{job.tipe_layanan}</Text>
              </View>
              <Tag label={STATUS_LABEL[job.status] || job.status} warna={warnaStatus(job.status)} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text3, fontSize: 12.5 }}>Mulai</Text>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{tgl(job.tanggal_mulai)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text3, fontSize: 12.5 }}>Gaji / bulan</Text>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{job.gaji_bulanan ? rupiah(job.gaji_bulanan) : '-'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text3} />
            </View>
          </Kartu>
        ))}
      </Isi>
    </Screen>
  );
}
