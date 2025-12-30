import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

// --- SÖZLÜK (TÜRKÇE / İNGİLİZCE) ---
export const translations = {
  tr: {
    // Alt Menü
    tabHome: 'Ana Sayfa',
    tabSearch: 'Ara',
    tabAdd: 'İlan Ekle',
    tabSaved: 'Favoriler',
    tabProfile: 'Profil',
    
    // Ana Sayfa
    discover: 'Keşfet',
    sale: 'Satılık',
    rent: 'Kiralık',
    map: 'Harita',
    list: 'Liste',
    searchPlaceholder: 'Hızlı arama...',
    filter: 'Filtrele',
    priceRange: 'Fiyat Aralığı (TL)',
    roomCount: 'Oda Sayısı',
    city: 'Şehir / Konum',
    clear: 'Temizle',
    apply: 'Uygula',
    notFound: 'ilan bulunamadı.',
    details: 'Detaylar',
    
    // Profil
    myProfile: 'Profilim',
    edit: 'Düzenle',
    cancel: 'Vazgeç',
    save: 'Kaydet',
    darkMode: 'Karanlık Mod',
    language: 'Dil / Language',
    myListings: 'İlanlarım',
    settings: 'Ayarlar',
    logout: 'Çıkış Yap',
    logoutConfirm: 'Çıkış yapmak istediğinize emin misiniz?',
    version: 'Versiyon 1.5.0'
  },
  en: {
    // Bottom Menu
    tabHome: 'Home',
    tabSearch: 'Search',
    tabAdd: 'Add',
    tabSaved: 'Saved',
    tabProfile: 'Profile',

    // Home Screen
    discover: 'Discover',
    sale: 'For Sale',
    rent: 'For Rent',
    map: 'Map',
    list: 'List',
    searchPlaceholder: 'Quick search...',
    filter: 'Filter',
    priceRange: 'Price Range',
    roomCount: 'Room Count',
    city: 'City / Location',
    clear: 'Clear',
    apply: 'Apply',
    notFound: 'listings found.',
    details: 'Details',

    // Profile
    myProfile: 'My Profile',
    edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save',
    darkMode: 'Dark Mode',
    language: 'Language / Dil',
    myListings: 'My Listings',
    settings: 'Settings',
    logout: 'Log Out',
    logoutConfirm: 'Are you sure you want to log out?',
    version: 'Version 1.5.0'
  }
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('tr'); // Varsayılan Türkçe

  // Uygulama açılınca kayıtlı dili yükle
  useEffect(() => {
    AsyncStorage.getItem('appLanguage').then(savedLang => {
      if (savedLang) setLanguage(savedLang);
    });
  }, []);

  // Dil değiştir ve kaydet
  const toggleLanguage = async (langCode) => {
    setLanguage(langCode);
    await AsyncStorage.setItem('appLanguage', langCode);
  };

  // Çeviri fonksiyonu: t('discover') -> 'Keşfet'
  const t = (key) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);