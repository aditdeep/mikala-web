import { Tabs } from 'expo-router';
import { TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/ThemeContext';
import { Text } from '../../lib/ui';

const MENU: Record<string, [string, any]> = {
  index: ['Beranda', 'home'], jobs: ['Tugas', 'briefcase'], pelatihan: ['Pelatihan', 'book'], gaji: ['Gaji', 'wallet'], profile: ['Profil', 'person'],
};

// Latar solid, jangan BlurView: di Android blur menahan layar di belakangnya tidak digambar ulang
// (ganti Dark/Light telat & pindah menu berat).
function MenuBawah({ state, navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (!MENU[state.routes[state.index].name]) return null; // layar dgn tombol kembali sendiri
  return (
    <View style={{ position: 'absolute', left: 18, right: 18, bottom: insets.bottom + 12, height: 66, borderRadius: 33, backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.glassBorder,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6, elevation: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }}>
      {state.routes.map((r: any, i: number) => {
        if (!MENU[r.name]) return null;
        const [label, icon] = MENU[r.name];
        const on = i === state.index;
        return (
          <TouchableOpacity key={r.key} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigation.navigate(r.name);
            }}
            style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minWidth: 48, height: 50, borderRadius: 25, paddingHorizontal: on ? 16 : 0, backgroundColor: on ? colors.pill : 'transparent' }}>
            <Ionicons name={on ? icon : `${icon}-outline`} size={21} color={on ? colors.onPill : colors.text3} />
            {on && <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: colors.onPill, fontSize: 13, fontWeight: '600' }}>{label}</Text>}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Tabs tabBar={p => <MenuBawah {...p} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: colors.bg } }}>
      {Object.keys(MENU).map(n => <Tabs.Screen key={n} name={n} />)}
      <Tabs.Screen name="notifikasi" options={{ href: null }} />
      <Tabs.Screen name="cuti" options={{ href: null }} />
      <Tabs.Screen name="syarat-ketentuan" options={{ href: null }} />
      <Tabs.Screen name="privacy-policy" options={{ href: null }} />
    </Tabs>
  );
}
