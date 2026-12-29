import { ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, StyleSheet, Text as RNText, TextInput,
  TextInputProps, TextProps, TouchableOpacity, View, ViewStyle, StyleProp,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './ThemeContext';

export const PINK: [string, string] = ['#ffa9d6', '#cf86ff'];
export const BIRU: [string, string] = ['#a5d6ff', '#8f9bff'];
export const HIJAU: [string, string] = ['#9ff5dc', '#4fcdb6'];
export const TINTA = '#2a1238'; // teks di atas kartu berwarna

// Poppins per ketebalan = file font terpisah; fontWeight dinetralkan supaya Android tidak menebalkan 2x
export function Text({ style, ...p }: TextProps) {
  const w = Number(StyleSheet.flatten(style)?.fontWeight) || 400;
  const fontFamily = w >= 600 ? 'Poppins_600SemiBold' : w >= 500 ? 'Poppins_500Medium' : 'Poppins_400Regular';
  return <RNText {...p} style={[style, { fontFamily, fontWeight: 'normal' }]} />;
}

export function Screen({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <LinearGradient colors={colors.latar} locations={[0, 0.35, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ flex: 1 }}>
      {children}
    </LinearGradient>
  );
}

/** Isi layar yg bisa digulir; `menu` = sisakan ruang utk menu bawah. */
export function Isi({ children, onRefresh, refreshing = false, menu = true, atas = true }: {
  children: ReactNode; onRefresh?: () => void; refreshing?: boolean; menu?: boolean; atas?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: atas ? insets.top + 20 : 4, paddingBottom: insets.bottom + (menu ? 110 : 32) }}
      refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}>
      {children}
    </ScrollView>
  );
}

export function Memuat() {
  const { colors } = useTheme();
  return <Screen><View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.text} /></View></Screen>;
}

export function Judul({ children, sub }: { children: ReactNode; sub?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginBottom: 18 }}>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 30, lineHeight: 38, fontWeight: '600' }}>{children}</Text>
      {!!sub && <Text style={{ color: colors.text3, fontSize: 13.5, marginTop: 6 }}>{sub}</Text>}
    </View>
  );
}

export function SubJudul({ children, style }: { children: ReactNode; style?: any }) {
  const { colors } = useTheme();
  return <Text style={[{ color: colors.text, fontSize: 16, fontWeight: '600', marginBottom: 12 }, style]}>{children}</Text>;
}

export function Kartu({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { colors } = useTheme();
  const s = [{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.glassBorder, borderRadius: 26, padding: 18, marginBottom: 14 }, style];
  return onPress ? <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={s}>{children}</TouchableOpacity> : <View style={s}>{children}</View>;
}

export function KartuWarna({ warna, children, style }: { warna: [string, string]; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <LinearGradient colors={warna} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 26, padding: 18, marginBottom: 14 }, style]}>{children}</LinearGradient>;
}

export function Chips<T extends string>({ items, value, onChange }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 18, marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
      {items.map(([k, label]) => {
        const on = k === value;
        return (
          <TouchableOpacity key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 99, backgroundColor: on ? colors.pill : colors.glass }}>
            <Text style={{ color: on ? colors.onPill : colors.text2, fontSize: 13.5, fontWeight: on ? '600' : '400' }}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function Tombol({ label, onPress, icon, loading, garis, kecil, style }: {
  label: string; onPress: () => void; icon?: any; loading?: boolean; garis?: boolean; kecil?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const warna = garis ? colors.text : colors.onPill;
  return (
    <TouchableOpacity onPress={onPress} disabled={loading} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={label}
      style={[{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 99, minHeight: kecil ? 40 : 54, paddingHorizontal: kecil ? 18 : 22,
        backgroundColor: garis ? colors.glass : colors.pill, borderWidth: garis ? 1 : 0, borderColor: colors.glassBorder, opacity: loading ? 0.7 : 1 }, style]}>
      {loading ? <ActivityIndicator color={warna} /> : <>
        {!!icon && <Ionicons name={icon} size={kecil ? 15 : 18} color={warna} />}
        <Text style={{ color: warna, fontSize: kecil ? 13 : 15, fontWeight: '600' }}>{label}</Text>
      </>}
    </TouchableOpacity>
  );
}

export function IkonBtn({ icon, label, onPress, children }: { icon: any; label: string; onPress: () => void; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color={colors.text} />
      {children}
    </TouchableOpacity>
  );
}

/** Kepala layar yg punya tombol kembali. */
export function Kepala({ judul, onBack, children }: { judul: string; onBack: () => void; children?: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: insets.top + 14, paddingBottom: 14 }}>
      <IkonBtn icon="arrow-back" label="Kembali" onPress={onBack} />
      <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: 20, fontWeight: '600' }}>{judul}</Text>
      {children}
    </View>
  );
}

export function Tag({ label, warna }: { label: string; warna: string }) {
  return (
    <View style={{ backgroundColor: `${warna}22`, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5, alignSelf: 'flex-start' }}>
      <Text style={{ color: warna, fontSize: 12, fontWeight: '500' }}>{label}</Text>
    </View>
  );
}

export function Angka({ items, style }: { items: { label: string; val: string | number; icon?: any }[]; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <Kartu style={[{ flexDirection: 'row', paddingHorizontal: 6 }, style]}>
      {items.map((it, i) => (
        <View key={it.label} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderColor: colors.glassBorder }}>
          {!!it.icon && <Ionicons name={it.icon} size={20} color={colors.text} style={{ marginBottom: 6 }} />}
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{it.val}</Text>
          <Text style={{ color: colors.text3, fontSize: 12, textAlign: 'center' }}>{it.label}</Text>
        </View>
      ))}
    </Kartu>
  );
}

export function Inisial({ nama, warna = PINK, size = 48 }: { nama?: string; warna?: [string, string]; size?: number }) {
  const h = (nama || 'M').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  return (
    <LinearGradient colors={warna} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: TINTA, fontSize: size * 0.33, fontWeight: '600' }}>{h}</Text>
    </LinearGradient>
  );
}

export function Kosong({ icon, judul, sub, children }: { icon: any; judul: string; sub?: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <Ionicons name={icon} size={44} color={colors.text3} />
      <Text style={{ color: colors.text2, fontSize: 16, fontWeight: '600', marginTop: 12, textAlign: 'center' }}>{judul}</Text>
      {!!sub && <Text style={{ color: colors.text3, fontSize: 13, marginTop: 6, textAlign: 'center' }}>{sub}</Text>}
      {children}
    </View>
  );
}

export function Info({ children, icon = 'information-circle' }: { children: ReactNode; icon?: any }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: `${colors.warning}1a`, borderRadius: 18, padding: 14, marginBottom: 14 }}>
      <Ionicons name={icon} size={18} color={colors.warning} />
      <Text style={{ color: colors.warning, fontSize: 12.5, lineHeight: 19, flex: 1 }}>{children}</Text>
    </View>
  );
}

export function Field({ label, style, editable = true, ...p }: TextInputProps & { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: colors.text3, fontSize: 13, marginBottom: 6 }}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.text3} editable={editable} autoCorrect={false}
        {...p}
        style={[{ backgroundColor: colors.input, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 13,
          color: colors.text, fontSize: 14, fontFamily: 'Poppins_400Regular' }, p.multiline && { minHeight: 90, textAlignVertical: 'top' }, !editable && { opacity: 0.7 }, style]} />
    </View>
  );
}

/** Panel bawah berisi formulir. Edge-to-edge (SDK 54): panel didorong naik sendiri saat keyboard muncul. */
export function Panel({ visible, judul, onClose, children }: { visible: boolean; judul: string; onClose: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.bg2, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 22, paddingBottom: insets.bottom + 22, maxHeight: '90%' }}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <Text style={{ color: colors.text, fontSize: 20, fontWeight: '600' }}>{judul}</Text>
                <IkonBtn icon="close" label="Tutup" onPress={onClose} />
              </View>
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
