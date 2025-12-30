import { createContext, useContext, useState } from 'react';

// Renk Paletleri
const lightTheme = {
  dark: false,
  background: '#F9F9F9',
  card: '#FFFFFF',
  text: '#333333',
  subText: '#666666',
  border: '#EEEEEE',
  primary: '#8B1D24', // Ana Bordo rengimiz değişmesin
  icon: '#333333',
  inputBg: '#F2F2F2'
};

const darkTheme = {
  dark: true,
  background: '#121212', // Simsiyah arka plan
  card: '#1E1E1E',       // Koyu gri kartlar
  text: '#FFFFFF',       // Beyaz yazı
  subText: '#AAAAAA',    // Gri yan yazılar
  border: '#333333',     // Koyu kenarlıklar
  primary: '#E53935',    // Bordonun biraz daha canlı hali (koyu modda görünsün diye)
  icon: '#FFFFFF',
  inputBg: '#2C2C2C'
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false); // Varsayılan: Açık Mod

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const colors = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Renkleri kullanmak için kısa yol fonksiyonu
export const useTheme = () => useContext(ThemeContext);