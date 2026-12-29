import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  isDark: boolean;
  colors: typeof darkColors;
  themeVersion: number;
}

// pill/onPill = tombol & chip aktif; primary = aksen teks/ikon (bukan latar tombol)
const darkColors = {
  bg:'#1b1b33', bg2:'#26243f', bg3:'#33304f',
  text:'#ffffff', text2:'#d3d0e2', text3:'#a9a6c2',
  glass:'rgba(255,255,255,0.07)', glassBorder:'rgba(255,255,255,0.12)',
  card:'rgba(255,255,255,0.07)', input:'rgba(255,255,255,0.05)', inputBorder:'rgba(255,255,255,0.12)',
  primary:'#d0a8ff', success:'#7ff0d0', warning:'#ffc978', error:'#ff8f9f',
  pill:'#ffffff', onPill:'#1b1b33',
  latar:['#4d2742','#1b1b33','#1b1b33','#2a4078'] as [string,string,string,string],
};

const lightColors: typeof darkColors = {
  bg:'#f5f3fb', bg2:'#ffffff', bg3:'#e6e2f2',
  text:'#1b1b33', text2:'#4b4863', text3:'#68657f',
  glass:'#ffffff', glassBorder:'rgba(27,27,51,0.09)',
  card:'#ffffff', input:'#ffffff', inputBorder:'rgba(27,27,51,0.16)',
  primary:'#7c3aed', success:'#0b7d60', warning:'#9a5b00', error:'#c9283a',
  pill:'#1b1b33', onPill:'#ffffff',
  latar:['#ffdfee','#f5f3fb','#f5f3fb','#d6e1ff'],
};

const ThemeContext = createContext<ThemeContextType>({
  theme:'dark', toggleTheme:()=>{}, isDark:true, colors:darkColors, themeVersion:0,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark');
  const [themeVersion, setThemeVersion] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem('app-theme').then(t => {
      if (t === 'light' || t === 'dark') setTheme(t);
    });
  }, []);

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeVersion(v => v + 1);
    await AsyncStorage.setItem('app-theme', next);
  };

  const value = useMemo(() => ({
    theme,
    toggleTheme,
    isDark: theme === 'dark',
    colors: theme === 'dark' ? darkColors : lightColors,
    themeVersion,
  }), [theme, themeVersion]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export { darkColors, lightColors };
