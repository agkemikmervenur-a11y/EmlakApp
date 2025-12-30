import { Ionicons } from '@expo/vector-icons';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Linking,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import ImageViewing from "react-native-image-viewing"; // <-- YENİ EKLENDİ
import { useTheme } from '../context/ThemeContext';
import { auth, db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

export default function DetailsScreen({ route, navigation }) {
  const { listing } = route.params; 
  const { colors, isDark } = useTheme();

  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true); 
  const [activeSlide, setActiveSlide] = useState(0);

  // --- TAM EKRAN GALERİ STATE'LERİ ---
  const [visible, setVisible] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Satıcı Bilgileri
  const sellerPhoneNumber = listing.sellerPhone || "+905550000000"; 
  const sellerNameText = listing.sellerName || "Bilinmeyen Satıcı";

  // Resim Listesi Hazırlığı
  const galleryImages = (listing.images && listing.images.length > 0) 
    ? listing.images 
    : [listing.imageUrl];

  // ImageViewing kütüphanesi { uri: '...' } formatında dizi ister
  const zoomImages = galleryImages.map((img) => ({ uri: img }));

  useEffect(() => {
    checkIfSaved();
  }, []);

  const checkIfSaved = async () => {
    const user = auth.currentUser;
    if (!user) { setLoading(false); return; }
    try {
      const docRef = doc(db, "users", user.uid, "favorites", listing.id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) setIsSaved(true);
    } catch (error) { console.log("Hata:", error); } 
    finally { setLoading(false); }
  };

  const toggleFavorite = async () => {
    const user = auth.currentUser;
    if (!user) { Alert.alert("Hata", "Giriş yapmalısınız."); return; }
    const newSavedStatus = !isSaved;
    setIsSaved(newSavedStatus);
    const docRef = doc(db, "users", user.uid, "favorites", listing.id);
    try {
      if (!newSavedStatus) await deleteDoc(docRef);
      else await setDoc(docRef, listing); 
    } catch (error) { setIsSaved(!newSavedStatus); Alert.alert("Hata", "İşlem başarısız."); }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `🏠 Bu ilana bir bakmalısın!\n\n${listing.title}\n📍 ${listing.location}\n💰 ${listing.price} ₺\n\nDetaylar Emlak Uygulamasında!`,
      });
    } catch (error) { Alert.alert(error.message); }
  };

  const handleCall = () => {
    const url = `tel:${sellerPhoneNumber}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Hata", "Arama yapılamadı.");
    });
  };

  const handleMessage = () => {
    const message = `Merhaba, EmlakCepte uygulamasındaki "${listing.title}" (Fiyat: ${listing.price} TL) ilanınız ile ilgileniyorum.`;
    const cleanPhone = sellerPhoneNumber.replace('+', '');
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch((err) => {
      Alert.alert("Hata", "WhatsApp açılamadı.");
    });
  };

  const onScroll = (event) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = event.nativeEvent.contentOffset.x / slideSize;
    setActiveSlide(Math.round(index));
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* --- TAM EKRAN RESİM GÖRÜNTÜLEYİCİ --- */}
      <ImageViewing
        images={zoomImages}
        imageIndex={currentImageIndex}
        visible={visible}
        onRequestClose={() => setVisible(false)}
        swipeToCloseEnabled={true}
        doubleTapToZoomEnabled={true}
        FooterComponent={({ imageIndex }) => (
          <View style={styles.zoomFooter}>
            <Text style={styles.zoomFooterText}>{imageIndex + 1} / {zoomImages.length}</Text>
          </View>
        )}
      />

      {/* ÜST GALERİ (Slider) */}
      <View style={styles.imageContainer}>
        <FlatList
          data={galleryImages} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item, index }) => (
            <TouchableOpacity 
              activeOpacity={0.9} 
              onPress={() => {
                setCurrentImageIndex(index);
                setVisible(true);
              }}
            >
              <Image source={{ uri: item }} style={{ width: width, height: 300 }} resizeMode="cover" />
            </TouchableOpacity>
          )}
        />
        {galleryImages.length > 1 && (
          <View style={styles.pagination}>
            {galleryImages.map((_, index) => (
              <View key={index} style={[styles.dot, activeSlide === index ? styles.activeDot : null]} />
            ))}
          </View>
        )}
        <View style={styles.headerBtns}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={[styles.iconBtn, { marginRight: 10 }]} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={toggleFavorite}>
              {loading ? <ActivityIndicator size="small" color="#8B1D24" /> : 
                <Ionicons name={isSaved ? "heart" : "heart-outline"} size={24} color={isSaved ? "red" : "#000"} />
              }
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>{listing.title}</Text>
          <Text style={[styles.price, { color: colors.primary }]}>{listing.price} ₺</Text>
        </View>
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={20} color={colors.subText} />
          <Text style={[styles.location, { color: colors.subText }]}>{listing.location}</Text>
        </View>

        <View style={styles.features}>
          <View style={[styles.featureItem, { backgroundColor: colors.inputBg }]}>
            <Ionicons name="bed-outline" size={24} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.subText }]}>{listing.roomCount || '-'}</Text>
          </View>
          <View style={[styles.featureItem, { backgroundColor: colors.inputBg }]}>
            <Ionicons name="resize-outline" size={24} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.subText }]}>{listing.grossM2 ? `${listing.grossM2} m²` : '-'}</Text> 
          </View>
          <View style={[styles.featureItem, { backgroundColor: colors.inputBg }]}>
            <Ionicons name="layers-outline" size={24} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.subText }]}>{listing.floorNumber ? `${listing.floorNumber}. Kat` : '-'}</Text>
          </View>
        </View>

        <View style={[styles.detailsGrid, { backgroundColor: colors.inputBg }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>İlan Detayları</Text>
            <DetailRow label="Brüt m²" value={listing.grossM2 ? `${listing.grossM2} m²` : '-'} colors={colors} />
            <DetailRow label="Net m²" value={listing.netM2 ? `${listing.netM2} m²` : '-'} colors={colors} />
            <DetailRow label="Bina Yaşı" value={listing.buildingAge ? `${listing.buildingAge} Yaşında` : '-'} colors={colors} />
            <DetailRow label="Bulunduğu Kat" value={listing.floorNumber || '-'} colors={colors} />
            <DetailRow label="Isıtma" value={listing.heating || '-'} colors={colors} />
            <DetailRow label="Banyo Sayısı" value={listing.bathroomCount || '-'} colors={colors} />
            <DetailRow label="Balkon" value={listing.hasBalcony ? 'Var' : 'Yok'} colors={colors} />
            <DetailRow label="Eşyalı" value={listing.isFurnished ? 'Evet' : 'Hayır'} colors={colors} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Açıklama</Text>
        <Text style={[styles.description, { color: colors.subText }]}>{listing.description}</Text>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <View>
          <Text style={styles.agentTitle}>İlan Sahibi</Text>
          <Text style={[styles.agentName, { color: colors.text }]}>{sellerNameText}</Text>
        </View>
        <View style={styles.actionBtns}>
          <TouchableOpacity style={[styles.callBtn, { marginRight: 10, backgroundColor: '#25D366' }]} onPress={handleMessage}>
            <Ionicons name="logo-whatsapp" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.callBtn, { backgroundColor: colors.primary }]} onPress={handleCall}>
            <Ionicons name="call-outline" size={24} color="#fff" />
            <Text style={styles.callText}>Ara</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const DetailRow = ({ label, value, colors }) => (
  <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
    <Text style={[styles.detailLabel, { color: colors.subText }]}>{label}:</Text>
    <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  imageContainer: { height: 300, position: 'relative' },
  pagination: { position: 'absolute', bottom: 10, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)', marginHorizontal: 4 },
  activeDot: { backgroundColor: '#fff', width: 10, height: 10 },
  headerBtns: { position: 'absolute', top: 40, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', zIndex: 10 },
  iconBtn: { backgroundColor: 'rgba(255,255,255,0.8)', padding: 10, borderRadius: 50 },
  content: { padding: 20, paddingBottom: 100 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 22, fontWeight: 'bold', flex: 1 },
  price: { fontSize: 20, fontWeight: 'bold' },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  location: { fontSize: 16, marginLeft: 5 },
  features: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  featureItem: { width: '30%', padding: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  featureText: { marginTop: 5, fontWeight: 'bold', fontSize: 12, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, marginTop: 10 },
  detailsGrid: { padding: 15, borderRadius: 10, marginBottom: 20 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, borderBottomWidth: 1, paddingBottom: 5 },
  detailLabel: { fontSize: 15 },
  detailValue: { fontWeight: 'bold', fontSize: 15 },
  description: { fontSize: 15, lineHeight: 22 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 10 },
  agentTitle: { fontSize: 12, color: '#888' },
  agentName: { fontSize: 16, fontWeight: 'bold' },
  actionBtns: { flexDirection: 'row' },
  callBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  callText: { color: '#fff', fontWeight: 'bold', marginLeft: 5, fontSize: 16 },
  
  // --- ZOOM FOOTER STİLİ ---
  zoomFooter: { width: '100%', alignItems: 'center', marginBottom: 20 },
  zoomFooterText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});