import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

// Harus sama dengan imageWidth & backgroundColor expo-splash-screen di app.json, supaya sambungannya tidak terlihat
const D = 160;
const LATAR = '#1b1b33';

export function Pembuka() {
  const [selesai, setSelesai] = useState(false);
  const [detak, gelombang, tulisan, keluar] = useRef([0, 0, 0, 0].map(v => new Animated.Value(v))).current;
  const mulai = useRef(false);

  const jalankan = async () => {
    if (mulai.current) return;
    mulai.current = true;
    SplashScreen.hideAsync().catch(() => {});
    const tanpaGerak = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
    const ke = (v: Animated.Value, duration: number, delay = 0, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(v, { toValue: 1, duration, delay, easing, useNativeDriver: true });
    Animated.sequence([
      ...(tanpaGerak ? [] : [Animated.parallel([
        ke(detak, 1100, 150, Easing.linear),
        ke(gelombang, 1500, 250),
        ke(tulisan, 600, 450),
      ])]),
      ke(keluar, 300, tanpaGerak ? 0 : 150),
    ]).start(() => setSelesai(true));
  };

  // Cadangan kalau onLoad gambar tidak terpanggil: aplikasi tidak boleh tertahan di sini
  useEffect(() => { const t = setTimeout(jalankan, 1000); return () => clearTimeout(t); }, []);

  if (selesai) return null;

  const skala = (puncak: number) => ({
    transform: [{ scale: detak.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 1], outputRange: [1, puncak, 1, 1 + (puncak - 1) * 0.6, 1] }) }],
  });
  const cincin = (awal: number) => ({
    opacity: gelombang.interpolate({ inputRange: [0, awal, awal + 0.1, 1], outputRange: [0, 0, 0.45, 0] }),
    transform: [{ scale: gelombang.interpolate({ inputRange: [0, awal, 1], outputRange: [1, 1, 2.3] }) }],
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.layar, { opacity: keluar.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      <Animated.View style={[s.cincin, { borderColor: '#d0a8ff' }, cincin(0)]} />
      <Animated.View style={[s.cincin, { borderColor: '#4fc3dc' }, cincin(0.25)]} />
      <Animated.View style={[s.emblem, skala(1.05)]}>
        <Image source={require('../assets/images/splash-tangan.png')} style={s.emblem} fadeDuration={0} onLoad={jalankan} />
        <Animated.Image source={require('../assets/images/splash-plus.png')} style={[s.plus, skala(1.35)]} fadeDuration={0} />
      </Animated.View>
      <View style={s.bawah}>
        <Animated.Text allowFontScaling={false} style={[s.nama, { opacity: tulisan, transform: [{ translateY: tulisan.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>Mikala Mitra</Animated.Text>
        <Animated.Text allowFontScaling={false} style={[s.sub, { opacity: tulisan }]}>Mikala Global Medika</Animated.Text>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  layar: { backgroundColor: LATAR, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  emblem: { width: D, height: D },
  // Posisi tanda plus di dalam emblem (hasil potong dari splash-icon.png)
  plus: { position: 'absolute', left: D * 0.4042, top: D * 0.3197, width: D * 0.1927, height: D * 0.1927 },
  cincin: { position: 'absolute', width: D, height: D, borderRadius: D / 2, borderWidth: 2 },
  bawah: { position: 'absolute', top: '50%', marginTop: D / 2 + 28, alignItems: 'center' },
  nama: { color: '#ffffff', fontSize: 26, fontFamily: 'Poppins_600SemiBold' },
  sub: { color: '#d3d0e2', fontSize: 14, fontFamily: 'Poppins_400Regular' },
});
