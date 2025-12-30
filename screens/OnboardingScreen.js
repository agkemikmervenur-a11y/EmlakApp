import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image, StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useTheme } from '../context/ThemeContext'; // Tema desteği

const { width, height } = Dimensions.get('window');

const slides = [
  {
    id: '1',
    title: 'Hayalindeki Evi Bul',
    description: 'Binlerce ilan arasından bütçene ve zevkine en uygun evi kolayca bul.',
    image: 'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
  },
  {
    id: '2',
    title: 'Detaylı İncele',
    description: 'Yüksek çözünürlüklü fotoğraflar ve detaylı bilgilerle evi yerinde görmüş gibi ol.',
    image: 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
  },
  {
    id: '3',
    title: 'Hemen İletişime Geç',
    description: 'Satıcıyla tek tıkla WhatsApp üzerinden konuş veya hemen ara.',
    image: 'https://images.pexels.com/photos/565324/pexels-photo-565324.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
  },
];

export default function OnboardingScreen({ navigation }) {
  const { colors, isDark } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);

  // --- KAYDIRMA BİTTİĞİNDE ---
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  // --- TAMAMLA VE KAYDET ---
  const finishOnboarding = async () => {
    try {
      // Telefona "Bu kullanıcı tanıtımı gördü" diye not alıyoruz
      await AsyncStorage.setItem('hasLaunched', 'true');
      navigation.replace('Login'); // Giriş ekranına git ve geri dönmeyi engelle
    } catch (error) {
      console.log(error);
    }
  };

  const skip = () => {
    flatListRef.current?.scrollToIndex({ index: slides.length - 1 });
  };

  const nextSlide = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      finishOnboarding();
    }
  };

  const renderItem = ({ item }) => (
    <View style={[styles.slide, { backgroundColor: colors.background }]}>
      <Image source={{ uri: item.image }} style={styles.image} />
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        <Text style={[styles.description, { color: colors.subText }]}>{item.description}</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyExtractor={(item) => item.id}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
      />

      {/* --- ALT KISIM (NOKTALAR VE BUTONLAR) --- */}
      <View style={styles.footer}>
        
        {/* Sayfa Noktaları */}
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: currentIndex === index ? colors.primary : '#ccc', width: currentIndex === index ? 20 : 10 }
              ]}
            />
          ))}
        </View>

        {/* Butonlar */}
        <View style={styles.buttonsContainer}>
            {/* Eğer son sayfa değilse "ATLA" göster */}
            {currentIndex < slides.length - 1 ? (
                <TouchableOpacity onPress={skip} style={styles.skipBtn}>
                    <Text style={{ color: colors.subText, fontSize: 16 }}>Atla</Text>
                </TouchableOpacity>
            ) : <View style={{width: 50}} />} 

            <TouchableOpacity 
                style={[styles.nextBtn, { backgroundColor: colors.primary }]} 
                onPress={nextSlide}
            >
                <Text style={styles.nextBtnText}>
                    {currentIndex === slides.length - 1 ? "Başla" : "İleri"}
                </Text>
            </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slide: { width, alignItems: 'center', padding: 20 },
  image: { width: '100%', height: height * 0.5, resizeMode: 'cover', borderRadius: 20, marginTop: 50 },
  textContainer: { flex: 1, alignItems: 'center', marginTop: 30 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  description: { fontSize: 16, textAlign: 'center', paddingHorizontal: 20, lineHeight: 24 },
  
  footer: { height: 150, justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 30 },
  pagination: { flexDirection: 'row', justifyContent: 'center', height: 20 },
  dot: { height: 10, borderRadius: 5, marginHorizontal: 5 },
  
  buttonsContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skipBtn: { padding: 10 },
  nextBtn: { paddingVertical: 12, paddingHorizontal: 30, borderRadius: 10 },
  nextBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});