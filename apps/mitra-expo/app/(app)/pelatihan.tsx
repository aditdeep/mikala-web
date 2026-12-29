import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { BIRU, HIJAU, Info, Isi, Judul, Kartu, KartuWarna, Memuat, Panel, PINK, Screen, Text, TINTA, Tombol } from '../../lib/ui';
import api from '../../lib/api';

const KAT: any = { Dasar: [PINK, 'book'], PHC: [BIRU, 'medkit'] };
const tgl = (d: any, month: 'short' | 'long' = 'short') => d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month, year: 'numeric' }) : '-';

function StarRating({ rating, size = 12, color }: { rating: number; size?: number; color: string }) {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      stars.push(<Ionicons key={i} name="star" size={size} color={color}/>);
    } else if (i - 0.5 <= rating) {
      stars.push(<Ionicons key={i} name="star-half" size={size} color={color}/>);
    } else {
      stars.push(<Ionicons key={i} name="star-outline" size={size} color={color}/>);
    }
  }
  return <View style={{ flexDirection:'row', gap:2 }}>{stars}</View>;
}

export default function PelatihanScreen() {
  const { colors } = useTheme();
  const [data, setData]         = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState<string[]>(['Dasar','PHC']);
  const [showSertifikat, setShowSertifikat] = useState(false);

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const loadData = async () => {
    try {
      const res = await api.get('/mitra/pelatihan-saya');
      setData(res.data);
    } catch (e) { console.log('Pelatihan error:', e); }
    setLoading(false); setRefreshing(false);
  };

  if (loading) return <Memuat />;

  const total       = data?.total || 0;
  const selesai     = data?.selesai || 0;
  const persen      = data?.persen || 0;
  const nilaiRata   = data?.nilai_rata || 0;
  const statusLulus = data?.status_lulus || 'training';
  const sertifikat  = data?.sertifikat;
  const byKat       = data?.by_kategori || [];

  const isLulus = statusLulus === 'lulus';
  const isFailed = statusLulus === 'tidak_lulus';

  return (
    <Screen>
      <Isi refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }}>
        <Judul sub={`${selesai} dari ${total} materi selesai`}>{'Progress\nPelatihan'}</Judul>

        <Kartu>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <View style={{ gap: 4 }}>
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>Progress keseluruhan</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <StarRating rating={nilaiRata} size={13} color={colors.warning} />
                <Text style={{ color: colors.warning, fontSize: 13, fontWeight: '600' }}>{nilaiRata.toFixed(1)}</Text>
              </View>
            </View>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>{persen}%</Text>
          </View>
          <View style={{ backgroundColor: colors.bg3, borderRadius: 99, height: 8, overflow: 'hidden' }}>
            <View style={{ width: `${persen}%`, height: '100%', borderRadius: 99, backgroundColor: colors.primary }} />
          </View>
        </Kartu>

        {isLulus && (
          <TouchableOpacity onPress={() => setShowSertifikat(true)} activeOpacity={0.85} accessibilityRole="button">
            <KartuWarna warna={HIJAU} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="trophy" size={26} color={TINTA} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: TINTA, fontSize: 16, fontWeight: '600' }}>Lulus training!</Text>
                <Text style={{ color: TINTA, fontSize: 12.5 }}>{sertifikat ? `Sertifikat: ${sertifikat.nomor_sertifikat}` : 'Menunggu penerbitan sertifikat'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={TINTA} />
            </KartuWarna>
          </TouchableOpacity>
        )}
        {isFailed && <Info icon="alert-circle">Rata-rata nilai belum mencapai 4.5. Silakan ikuti re-training.</Info>}

        {byKat.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {byKat.map((k: any) => {
              const [warna, icon] = KAT[k.kategori] || [HIJAU, 'book'];
              return (
                <KartuWarna key={k.kategori} warna={warna} style={{ flex: 1 }}>
                  <Ionicons name={icon} size={24} color={TINTA} />
                  <Text style={{ color: TINTA, fontSize: 28, fontWeight: '600', marginTop: 10 }}>{k.persen}%</Text>
                  <Text style={{ color: TINTA, fontSize: 12.5 }}>{k.kategori} · {k.selesai}/{k.total}</Text>
                  {k.rating_rata > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
                      <StarRating rating={k.rating_rata} size={11} color={TINTA} />
                      <Text style={{ color: TINTA, fontSize: 12, fontWeight: '600' }}>{k.rating_rata.toFixed(1)}</Text>
                    </View>
                  )}
                </KartuWarna>
              );
            })}
          </View>
        )}

        {byKat.map((kat: any) => {
          const isOpen = expanded.includes(kat.kategori);
          return (
            <Kartu key={kat.kategori} style={{ paddingVertical: 4 }}>
              <TouchableOpacity activeOpacity={0.8} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                onPress={() => setExpanded(prev => prev.includes(kat.kategori) ? prev.filter(k => k !== kat.kategori) : [...prev, kat.kategori])}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54 }}>
                <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' }}>Materi {kat.kategori}</Text>
                <Text style={{ color: colors.text3, fontSize: 13, marginRight: 8 }}>{kat.selesai}/{kat.total}</Text>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text3} />
              </TouchableOpacity>
              {isOpen && (kat.materi || []).map((m: any, i: number) => (
                <View key={m.id || i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 11, borderTopWidth: 1, borderColor: colors.glassBorder }}>
                  <Ionicons name={m.checked ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={m.checked ? colors.success : colors.text3} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: m.checked ? colors.text : colors.text2, fontSize: 13.5, lineHeight: 20, fontWeight: '500' }}>{m.nama}</Text>
                    <Text style={{ color: colors.text3, fontSize: 12 }}>{m.kode}{m.checked ? ` · ${tgl(m.tanggal_dapat)}${m.pengajar ? ` · ${m.pengajar}` : ''}` : ''}</Text>
                    {m.checked && m.rating > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                        <StarRating rating={m.rating} size={11} color={colors.warning} />
                        <Text style={{ color: colors.warning, fontSize: 12, fontWeight: '500' }}>{Number(m.rating).toFixed(1)}</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </Kartu>
          );
        })}
      </Isi>

      <Panel visible={showSertifikat} judul="Selamat, kamu lulus!" onClose={() => setShowSertifikat(false)}>
        <KartuWarna warna={HIJAU} style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Ionicons name="trophy" size={44} color={TINTA} />
          <Text style={{ color: TINTA, fontSize: 24, fontWeight: '600', marginTop: 8 }}>{nilaiRata.toFixed(2)} / 5.0</Text>
          <StarRating rating={nilaiRata} size={16} color={TINTA} />
        </KartuWarna>
        {sertifikat ? (
          <Kartu>
            <Text style={{ color: colors.text3, fontSize: 12.5 }}>Nomor sertifikat</Text>
            <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 12 }}>{sertifikat.nomor_sertifikat}</Text>
            <Text style={{ color: colors.text3, fontSize: 12.5 }}>Tanggal terbit</Text>
            <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{tgl(sertifikat.tanggal_terbit, 'long')}</Text>
          </Kartu>
        ) : <Info icon="time">Sertifikat sedang diproses oleh Training Center</Info>}
        <Tombol label="Tutup" onPress={() => setShowSertifikat(false)} />
      </Panel>
    </Screen>
  );
}
