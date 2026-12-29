import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { View, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { Angka, BIRU, Chips, Field, HIJAU, Info, Isi, Judul, Kartu, KartuWarna, Kepala, Kosong, Memuat, Panel, PINK, Screen, SubJudul, Tag, Text, TINTA, Tombol } from '../../lib/ui';
import api from '../../lib/api';

type Tab = 'Payroll' | 'Kredit' | 'Kasbon' | 'Fee';
const TABS: [Tab, string][] = [['Payroll', 'Payroll'], ['Kredit', 'Kredit'], ['Kasbon', 'Kasbon'], ['Fee', 'Fee']];

const rp = (n: any) => `Rp ${Number(n||0).toLocaleString('id-ID')}`;
// 1.900.000 -> "Rp 1,9 jt" (kotak ringkasan sempit)
const rpSingkat = (n: any) => {
  const v = Number(n || 0);
  const f = (x: number) => x.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  return v >= 1e6 ? `Rp ${f(v / 1e6)} jt` : v >= 1e3 ? `Rp ${f(v / 1e3)} rb` : `Rp ${v}`;
};
const fmtTgl = (d: any) => d ? new Date(d).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}) : '';
// Payroll dari backend: periode_mulai/periode_selesai (2x sebulan, tgl 15 & 30).
const periodeLabel = (p: any) => p.periode_mulai ? `${fmtTgl(p.periode_mulai)} – ${fmtTgl(p.periode_selesai)}` : (p.periode || p.bulan || `#${p.id}`);

export default function GajiScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [tab, setTab]           = useState<Tab>('Payroll');
  const [payroll, setPayroll]   = useState<any[]>([]);
  const [kredit, setKredit]     = useState<any>(null);
  const [kasbon, setKasbon]     = useState<any[]>([]);
  const [fee, setFee]           = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);

  // Kasbon form
  const [showKasbonForm, setShowKasbonForm] = useState(false);
  const [kasbonJumlah, setKasbonJumlah]     = useState('');
  const [kasbonKeperluan, setKasbonKeperluan] = useState('');
  const [submitting, setSubmitting]           = useState(false);

  useFocusEffect(useCallback(() => { loadAll(); }, []));

  const loadAll = async () => {
    try {
      const [p, k, kb, f] = await Promise.all([
        api.get('/mitra/payroll').catch(()=>null),
        api.get('/mitra/kredit-pelatihan').catch(()=>null),
        api.get('/mitra/kasbon').catch(()=>null),
        api.get('/mitra/fee-saya').catch(()=>null),
      ]);
      setPayroll(p?.data?.data || []);
      setKredit(k?.data?.data || null);
      setKasbon(kb?.data?.data || []);
      setFee(f?.data?.data || f?.data || null);
    } catch {}
    setLoading(false); setRefreshing(false);
  };

  const submitKasbon = async () => {
    if (!kasbonJumlah || Number(kasbonJumlah) < 10000) {
      Alert.alert('Error', 'Jumlah kasbon minimal Rp 10.000'); return;
    }
    if (!kasbonKeperluan) { Alert.alert('Error', 'Keperluan wajib diisi'); return; }
    setSubmitting(true);
    try {
      await api.post('/mitra/kasbon', { jumlah: Number(kasbonJumlah), keperluan: kasbonKeperluan });
      Alert.alert('✅ Berhasil', 'Pengajuan kasbon berhasil dikirim. Menunggu persetujuan Finance.');
      setShowKasbonForm(false); setKasbonJumlah(''); setKasbonKeperluan('');
      loadAll();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Gagal mengajukan kasbon');
    }
    setSubmitting(false);
  };

  const STATUS: any = {
    draft: ['Diproses', colors.primary], proses: ['Diproses', colors.primary], pending: ['Menunggu', colors.warning], active: ['Aktif', colors.primary],
    paid: ['Dibayar', colors.success], approved: ['Disetujui', colors.success], lunas: ['Lunas', colors.success], rejected: ['Ditolak', colors.error],
  };
  const tag = (st: string) => <Tag label={STATUS[st]?.[0] || st || 'Menunggu'} warna={STATUS[st]?.[1] || colors.warning} />;

  if (loading) return <Memuat />;

  if (selectedPayroll) return (
    <Screen>
      <Kepala judul="Detail payroll" onBack={() => setSelectedPayroll(null)} />
      <Isi atas={false}>
        <KartuWarna warna={PINK} style={{ alignItems: 'center', paddingVertical: 26 }}>
          <Text style={{ color: TINTA, fontSize: 13 }}>Total gaji bersih</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: TINTA, fontSize: 34, fontWeight: '600' }}>{rp(selectedPayroll.total || selectedPayroll.gaji_bersih)}</Text>
          <Text style={{ color: TINTA, fontSize: 13, fontWeight: '500' }}>{STATUS[selectedPayroll.status]?.[0] || selectedPayroll.status}</Text>
        </KartuWarna>
        <Kartu style={{ paddingVertical: 4 }}>
        {[
          ['Periode', periodeLabel(selectedPayroll)],
          ['Hari Kerja', selectedPayroll.jumlah_hari_kerja != null ? `${selectedPayroll.jumlah_hari_kerja} hari` : '-'],
          ['Gaji Pokok', rp(selectedPayroll.gaji_pokok)],
          ...(Number(selectedPayroll.uang_cuti) ? [[`Uang Cuti (${selectedPayroll.hari_cuti||0} hari)`, rp(selectedPayroll.uang_cuti)]] : []),
          ...(Number(selectedPayroll.bonus) ? [['Bonus', rp(selectedPayroll.bonus)]] : []),
          ...(Number(selectedPayroll.transport) ? [['Transport', rp(selectedPayroll.transport)]] : []),
          ...(Number(selectedPayroll.adjustment) ? [[`Penyesuaian${selectedPayroll.catatan_adjustment ? ` (${selectedPayroll.catatan_adjustment})` : ''}`, rp(selectedPayroll.adjustment)]] : []),
          ...(Number(selectedPayroll.potongan_kasbon) ? [['Potongan Kasbon', `-${rp(selectedPayroll.potongan_kasbon)}`]] : []),
          ...(Number(selectedPayroll.potongan_kredit) ? [['Potongan Kredit Pelatihan', `-${rp(selectedPayroll.potongan_kredit)}`]] : []),
          ...(Number(selectedPayroll.potongan) ? [['Potongan Lain', `-${rp(selectedPayroll.potongan)}`]] : []),
          ['Bank', selectedPayroll.bank_name||'-'],
          ['Nomor Rekening', selectedPayroll.bank_account||'-'],
        ].map(([label, val], i) => (
          <View key={String(label)} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderColor: colors.glassBorder }}>
            <Text style={{ flex: 1, color: colors.text3, fontSize: 13 }}>{label}</Text>
            <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '600', maxWidth: '55%', textAlign: 'right' }}>{String(val)}</Text>
          </View>
        ))}
        </Kartu>
      </Isi>
    </Screen>
  );

  const kasbonDisetujui = kasbon.filter(k => k.status === 'approved').reduce((n, k) => n + Number(k.jumlah || 0), 0);
  const feeReferrer: any[] = fee?.fee_referrer || [];
  const totalFee = (st?: string) => feeReferrer.filter(f => !st || f.fee_status === st).reduce((n, f) => n + Number(f.fee_amount || 0), 0);

  return (
    <Screen>
      <Isi refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAll(); }}>
        <Judul>{'Gaji &\nKeuangan'}</Judul>
        <Angka items={[
          { icon: 'wallet-outline', label: 'Gaji terakhir', val: rpSingkat(payroll.find(p => p.status === 'paid')?.total) },
          { icon: 'card-outline', label: 'Sisa kredit', val: rpSingkat(kredit?.sisa_tagihan) },
          { icon: 'cash-outline', label: 'Kasbon disetujui', val: rpSingkat(kasbonDisetujui) },
        ]} />
        <Tombol garis icon="calendar-outline" label="Ajukan cuti" onPress={() => router.push('/cuti')} style={{ marginBottom: 18 }} />
        <Chips value={tab} onChange={setTab} items={TABS} />

        {tab === 'Payroll' && (payroll.length === 0 ? <Kosong icon="wallet-outline" judul="Belum ada data payroll" /> : payroll.map(p => (
          <Kartu key={p.id} onPress={() => setSelectedPayroll(p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text3, fontSize: 12.5 }}>{periodeLabel(p)}</Text>
              <Text style={{ color: colors.text, fontSize: 19, fontWeight: '600' }}>{rp(p.total || p.gaji_bersih)}</Text>
              {p.jumlah_hari_kerja != null && <Text style={{ color: colors.text3, fontSize: 12.5 }}>{p.jumlah_hari_kerja} hari kerja</Text>}
            </View>
            {tag(p.status)}
            <Ionicons name="chevron-forward" size={18} color={colors.text3} />
          </Kartu>
        )))}

        {tab === 'Kredit' && (!kredit ? <Kosong icon="card-outline" judul="Tidak ada kredit pelatihan" sub="Kamu menggunakan metode pembayaran Cash" /> : <>
          <KartuWarna warna={kredit.status === 'lunas' ? HIJAU : PINK}>
            <Text style={{ color: TINTA, fontSize: 13 }}>Sisa tagihan · {STATUS[kredit.status]?.[0] || kredit.status}</Text>
            <Text style={{ color: TINTA, fontSize: 30, fontWeight: '600', marginBottom: 12 }}>{rp(kredit.sisa_tagihan)}</Text>
            <View style={{ backgroundColor: 'rgba(42,18,56,0.18)', borderRadius: 99, height: 8 }}>
              <View style={{ height: '100%', backgroundColor: TINTA, borderRadius: 99, width: `${Math.min(((kredit.total_terbayar||0)/(kredit.total_biaya||1))*100,100)}%` }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={{ color: TINTA, fontSize: 12 }}>Terbayar {rp(kredit.total_terbayar)}</Text>
              <Text style={{ color: TINTA, fontSize: 12 }}>Total {rp(kredit.total_biaya)}</Text>
            </View>
          </KartuWarna>
          {(kredit.potongan || []).length > 0 && <SubJudul style={{ marginTop: 8 }}>Riwayat potongan</SubJudul>}
          {(kredit.potongan || []).map((p: any, i: number) => (
            <Kartu key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>Job #{p.order?.kode_order || p.order_id}</Text>
                <Text style={{ color: colors.text3, fontSize: 12.5 }}>{fmtTgl(p.order?.created_at)}</Text>
              </View>
              <Text style={{ color: colors.error, fontSize: 14, fontWeight: '600' }}>-{rp(p.jumlah)}</Text>
            </Kartu>
          ))}
        </>)}

        {tab === 'Kasbon' && <>
          <Info>Kasbon akan diproses oleh divisi Finance. Maksimal pencairan sesuai kebijakan perusahaan.</Info>
          <Tombol icon="add" label="Ajukan kasbon" onPress={() => setShowKasbonForm(true)} style={{ marginBottom: 14 }} />
          {kasbon.length === 0 ? <Kosong icon="cash-outline" judul="Belum ada kasbon" /> : kasbon.map(k => (
            <Kartu key={k.id} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{rp(k.jumlah)}</Text>
                <Text style={{ color: colors.text2, fontSize: 13 }}>{k.keperluan}</Text>
                <Text style={{ color: colors.text3, fontSize: 12.5, marginTop: 4 }}>{fmtTgl(k.created_at)}</Text>
                {!!k.catatan && <Text style={{ color: colors.warning, fontSize: 12.5, marginTop: 4 }}>Catatan: {k.catatan}</Text>}
              </View>
              {tag(k.status)}
            </Kartu>
          ))}
        </>}

        {tab === 'Fee' && (feeReferrer.length === 0 ? <Kosong icon="people-outline" judul="Belum ada fee referral" sub="Fee akan muncul ketika mitra yang Anda referensikan bergabung" /> : <>
          <KartuWarna warna={BIRU}>
            <Text style={{ color: TINTA, fontSize: 13 }}>Total fee referral</Text>
            <Text style={{ color: TINTA, fontSize: 30, fontWeight: '600' }}>{rp(totalFee())}</Text>
            <Text style={{ color: TINTA, fontSize: 13, marginTop: 6 }}>Terbayar {rp(totalFee('paid'))} · Menunggu {rp(totalFee('pending'))}</Text>
          </KartuWarna>
          {feeReferrer.map((f, i) => (
            <Kartu key={f.id || i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{f.mitra?.nama_lengkap || `Mitra #${f.mitra_id}`}</Text>
                <Text style={{ color: colors.text3, fontSize: 12.5 }}>{fmtTgl(f.created_at)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={{ color: colors.success, fontSize: 15, fontWeight: '600' }}>+{rp(f.fee_amount)}</Text>
                {tag(f.fee_status)}
              </View>
            </Kartu>
          ))}
        </>)}
      </Isi>

      <Panel visible={showKasbonForm} judul="Ajukan kasbon" onClose={() => setShowKasbonForm(false)}>
        <Field label="Jumlah kasbon (Rp)" value={kasbonJumlah} onChangeText={setKasbonJumlah} placeholder="Contoh: 500000" keyboardType="number-pad" />
        <Field label="Keperluan" value={kasbonKeperluan} onChangeText={setKasbonKeperluan} placeholder="Jelaskan keperluan kasbon..." multiline />
        <Tombol label="Kirim pengajuan" loading={submitting} onPress={submitKasbon} style={{ marginTop: 6 }} />
      </Panel>
    </Screen>
  );
}
