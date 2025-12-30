import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location'; // <-- YENİ EKLENDİ
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { useState } from 'react';
import {
  ActivityIndicator, Alert,
  Dimensions,
  Image,
  Keyboard,
  Modal,
  ScrollView, StyleSheet,
  Switch,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import MapView from 'react-native-maps';
import { auth, db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

export default function AddListingScreen({ navigation }) {
  const [listingType, setListingType] = useState('sale');
  
  // Temel Bilgiler
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [roomCount, setRoomCount] = useState('');
  const [locationText, setLocationText] = useState(''); 
  const [description, setDescription] = useState('');

  // --- HARİTA İÇİN STATE ---
  const [mapVisible, setMapVisible] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState(null); 
  const [region, setRegion] = useState({
    latitude: 41.0082, longitude: 28.9784,
    latitudeDelta: 0.05, longitudeDelta: 0.05,
  });

  // Detaylar
  const [grossM2, setGrossM2] = useState('');
  const [netM2, setNetM2] = useState('');
  const [buildingAge, setBuildingAge] = useState('');
  const [floorNumber, setFloorNumber] = useState('');
  const [heating, setHeating] = useState('');
  const [bathroomCount, setBathroomCount] = useState('');
  const [isFurnished, setIsFurnished] = useState(false);
  const [hasBalcony, setHasBalcony] = useState(false);

  // Resimler ve Loading
  const [images, setImages] = useState([]); 
  const [imagesBase64, setImagesBase64] = useState([]); 
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false); // Konum bulma loading

  // --- 1. RESİM SEÇME ---
  const pickImage = async () => {
    if (images.length >= 5) { Alert.alert("Sınır Doldu", "En fazla 5 fotoğraf."); return; }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.2, base64: true, 
    });
    if (!result.canceled) {
      setImages([...images, result.assets[0].uri]);
      setImagesBase64([...imagesBase64, `data:image/jpeg;base64,${result.assets[0].base64}`]);
    }
  };

  const removeImage = (index) => {
    const newImages = [...images]; const newBase64 = [...imagesBase64];
    newImages.splice(index, 1); newBase64.splice(index, 1);
    setImages(newImages); setImagesBase64(newBase64);
  };

  // --- 2. HARİTA / ADRESTEN KONUM BULMA (YENİ ÖZELLİK) ---
  const handleFindLocationFromText = async () => {
    if (!locationText) {
      Alert.alert("Eksik Bilgi", "Lütfen önce bir konum yazın (Örn: Beşiktaş, İstanbul)");
      return;
    }

    setGeoLoading(true);
    try {
      // Kullanıcıdan İzin İste
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Hatası', 'Konum izinleri verilmedi.');
        setGeoLoading(false);
        return;
      }

      // Adresi Koordinata Çevir (Geocoding)
      let geocodedLocation = await Location.geocodeAsync(locationText);

      if (geocodedLocation.length > 0) {
        const { latitude, longitude } = geocodedLocation[0];
        
        // Harita Bölgesini ve Seçili İğneyi Güncelle
        setRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 });
        setSelectedCoords({ latitude, longitude });
        
        Alert.alert("Bulundu! 📍", "Konum haritada işaretlendi.");
      } else {
        Alert.alert("Bulunamadı", "Girdiğiniz adresi haritada bulamadık. Lütfen kontrol edin.");
      }

    } catch (error) {
      console.log(error);
      Alert.alert("Hata", "Konum bulunurken hata oluştu.");
    } finally {
      setGeoLoading(false);
    }
  };

  const onRegionChangeComplete = (newRegion) => { setRegion(newRegion); };
  const confirmLocation = () => {
    setSelectedCoords({ latitude: region.latitude, longitude: region.longitude });
    setMapVisible(false);
  };

  // --- 3. YAPAY ZEKA (GEMINI 2.5 FLASH) ---
  const generateAIDescription = async () => {
    if (!title || !locationText || !roomCount || !price) {
      Alert.alert("Eksik Bilgi", "Yapay zeka için Başlık, Konum, Oda ve Fiyatı doldurmalısın.");
      return;
    }
    setAiLoading(true);
    Keyboard.dismiss(); 

    const prompt = `
      Sen profesyonel bir emlak danışmanısın. Aşağıdaki özelliklere sahip ev için 
      satış odaklı, cezbedici, Türkçe, emlak jargonuna uygun, samimi, 3-4 cümlelik harika bir ilan açıklaması yaz. 
      
      Özellikler:
      - Başlık: ${title}
      - Konum: ${locationText}
      - Fiyat: ${price} TL
      - Oda: ${roomCount}
      - m2: ${grossM2} Brüt
      - Bina Yaşı: ${buildingAge}
      - Eşyalı mı: ${isFurnished ? 'Evet' : 'Hayır'}
    `;

    try {
      // 👇 API KEY'İNİ BURAYA YAPIŞTIR 👇
      const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await response.json();

      if (data.candidates && data.candidates.length > 0) {
        setDescription(data.candidates[0].content.parts[0].text.trim());
        Alert.alert("Harika! ✨", "Açıklama oluşturuldu.");
      } else {
        Alert.alert("Hata", "Yapay zeka cevap veremedi.");
      }
    } catch (error) {
      Alert.alert("Hata", "Bağlantı sorunu.");
    } finally {
      setAiLoading(false);
    }
  };

  // --- 4. İLANI KAYDET ---
  const handleSaveListing = async () => {
    if (!title || !price || !locationText || imagesBase64.length === 0) {
      Alert.alert('Eksik Bilgi', 'Başlık, fiyat, konum metni ve fotoğraf zorunludur.');
      return;
    }
    setLoading(true);
    try {
      let sellerName = "Emlak Kullanıcısı";
      let sellerPhone = ""; 
      const userDocRef = doc(db, "users", auth.currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        if (userData.name) sellerName = userData.name;
        if (userData.phone) sellerPhone = userData.phone;
      }

      // Eğer kullanıcı haritadan seçmediyse, otomatik bulmayı dene, o da olmazsa rastgele
      let finalLat = 41.0082;
      let finalLng = 28.9784;
      
      if (selectedCoords) {
        finalLat = selectedCoords.latitude;
        finalLng = selectedCoords.longitude;
      } else {
        // Son çare geocoding dene (arkaplanda)
        try {
           let geocoded = await Location.geocodeAsync(locationText);
           if (geocoded.length > 0) {
             finalLat = geocoded[0].latitude;
             finalLng = geocoded[0].longitude;
           }
        } catch (e) {}
      }

      await addDoc(collection(db, "listings"), {
        type: listingType,
        title, price, roomCount, location: locationText, description,
        grossM2, netM2, buildingAge, floorNumber, heating, bathroomCount,
        isFurnished, hasBalcony,
        imageUrl: imagesBase64[0], 
        images: imagesBase64, 
        userId: auth.currentUser?.uid,
        sellerName, sellerPhone,
        latitude: finalLat, longitude: finalLng,
        createdAt: new Date().toISOString()
      });

      Alert.alert('Başarılı', 'İlanınız yayına alındı!');
      navigation.navigate('HomeTab'); 
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'İlan eklenirken sorun oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>İlan Detayları</Text>
      
      <View style={styles.typeContainer}>
        <TouchableOpacity style={[styles.typeBtn, listingType === 'sale' && styles.activeTypeBtn]} onPress={() => setListingType('sale')}>
          <Text style={[styles.typeText, listingType === 'sale' && styles.activeTypeText]}>Satılık</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.typeBtn, listingType === 'rent' && styles.activeTypeBtn]} onPress={() => setListingType('rent')}>
          <Text style={[styles.typeText, listingType === 'rent' && styles.activeTypeText]}>Kiralık</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.imageSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {images.map((imgUri, index) => (
            <View key={index} style={styles.imagePreview}>
              <Image source={{ uri: imgUri }} style={styles.thumbImage} />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(index)}><Ionicons name="close-circle" size={24} color="red" /></TouchableOpacity>
            </View>
          ))}
          {images.length < 5 && (
            <TouchableOpacity onPress={pickImage} style={styles.addPhotoBtn}>
              <Ionicons name="camera-outline" size={30} color="#888" />
              <Text style={styles.addPhotoText}>Ekle</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
      
      <Text style={styles.sectionHeader}>Temel Bilgiler</Text>
      <TextInput style={styles.input} placeholder="İlan Başlığı" value={title} onChangeText={setTitle} />
      
      {/* KONUM ALANI - YENİ ÖZELLİK */}
      <View>
        <View style={styles.locationInputRow}>
           <TextInput 
             style={[styles.input, {flex:1, marginBottom:0}]} 
             placeholder="Konum (Örn: Beşiktaş, İstanbul)" 
             value={locationText} 
             onChangeText={setLocationText} 
           />
           <TouchableOpacity style={styles.findLocBtn} onPress={handleFindLocationFromText} disabled={geoLoading}>
             {geoLoading ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="navigate" size={20} color="#fff" />}
           </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.mapSelectBtn, selectedCoords && {backgroundColor: '#2ecc71', borderColor: '#2ecc71'}]} 
          onPress={() => setMapVisible(true)}
        >
          <Ionicons name={selectedCoords ? "checkmark-circle" : "map-outline"} size={20} color={selectedCoords ? "#fff" : "#8B1D24"} />
          <Text style={[styles.mapSelectText, selectedCoords && {color: '#fff'}]}>
            {selectedCoords ? "Konum Seçildi (Haritayı Gör)" : "Veya Haritadan Elle Seç"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Fiyat (TL)" keyboardType="numeric" value={price} onChangeText={setPrice} />
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Oda (3+1)" value={roomCount} onChangeText={setRoomCount} />
      </View>

      <Text style={styles.sectionHeader}>Ölçüler ve Bina</Text>
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Brüt m²" keyboardType="numeric" value={grossM2} onChangeText={setGrossM2} />
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Net m²" keyboardType="numeric" value={netM2} onChangeText={setNetM2} />
      </View>
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Bina Yaşı" keyboardType="numeric" value={buildingAge} onChangeText={setBuildingAge} />
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Kat" value={floorNumber} onChangeText={setFloorNumber} />
      </View>
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Isıtma" value={heating} onChangeText={setHeating} />
        <TextInput style={[styles.input, styles.halfInput]} placeholder="Banyo" keyboardType="numeric" value={bathroomCount} onChangeText={setBathroomCount} />
      </View>

      <Text style={styles.sectionHeader}>Özellikler</Text>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Eşyalı mı?</Text>
        <Switch value={isFurnished} onValueChange={setIsFurnished} trackColor={{ false: "#767577", true: "#8B1D24" }} />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Balkon Var mı?</Text>
        <Switch value={hasBalcony} onValueChange={setHasBalcony} trackColor={{ false: "#767577", true: "#8B1D24" }} />
      </View>

      <View style={{marginTop: 15}}>
        <TouchableOpacity style={styles.aiButton} onPress={generateAIDescription} disabled={aiLoading}>
          {aiLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="sparkles" size={18} color="#fff" style={{marginRight: 8}} />
              <Text style={styles.aiButtonText}>Yapay Zeka ile Açıklama Yaz (2.5 Flash)</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionHeader}>Açıklama</Text>
      <TextInput style={[styles.input, styles.textArea]} placeholder="Detaylar..." multiline numberOfLines={4} value={description} onChangeText={setDescription} />

      <TouchableOpacity style={styles.saveButton} onPress={handleSaveListing} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>İlanı Yayınla</Text>}
      </TouchableOpacity>
      <View style={{height: 50}} /> 

      {/* HARİTA MODALI */}
      <Modal visible={mapVisible} animationType="slide">
        <View style={styles.modalMapContainer}>
          <MapView style={styles.fullMap} region={region} onRegionChangeComplete={onRegionChangeComplete} />
          <View style={styles.markerFixed}><Ionicons name="location" size={40} color="#8B1D24" /></View>
          <View style={styles.mapFooter}>
            <Text style={styles.mapInstruction}>Haritayı kaydırarak iğneyi evin üzerine getirin</Text>
            <View style={styles.mapButtons}>
              <TouchableOpacity style={styles.cancelMapBtn} onPress={() => setMapVisible(false)}><Text style={styles.cancelMapText}>Vazgeç</Text></TouchableOpacity>
              <TouchableOpacity style={styles.confirmMapBtn} onPress={confirmLocation}><Text style={styles.confirmMapText}>Bu Konumu Seç</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', flexGrow: 1 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#8B1D24', marginBottom: 20, textAlign: 'center' },
  typeContainer: { flexDirection: 'row', backgroundColor: '#F0F0F0', borderRadius: 10, padding: 4, marginBottom: 20 },
  typeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  activeTypeBtn: { backgroundColor: '#fff', elevation: 2 },
  typeText: { fontSize: 16, fontWeight: 'bold', color: '#888' },
  activeTypeText: { color: '#8B1D24' },
  imageSection: { marginBottom: 20, alignItems: 'center' },
  imagePreview: { marginRight: 10, position: 'relative' },
  thumbImage: { width: 90, height: 90, borderRadius: 10 },
  removeBtn: { position: 'absolute', top: -5, right: -5, backgroundColor: '#fff', borderRadius: 12 },
  addPhotoBtn: { width: 90, height: 90, backgroundColor: '#F0F0F0', borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderStyle: 'dashed' },
  addPhotoText: { color: '#888', marginTop: 5 },
  sectionHeader: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 15, marginBottom: 10 },
  input: { backgroundColor: '#F9F9F9', borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 12, marginBottom: 10, fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '48%' },
  textArea: { height: 100, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9F9F9', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  switchLabel: { fontSize: 16, color: '#333' },
  saveButton: { backgroundColor: '#8B1D24', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  
  // Konum Input Yanındaki Buton (YENİ)
  locationInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  findLocBtn: { width: 50, height: 50, backgroundColor: '#2ecc71', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },

  mapSelectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderWidth: 1, borderColor: '#8B1D24', borderRadius: 8, marginBottom: 15, borderStyle: 'dashed' },
  mapSelectText: { marginLeft: 10, color: '#8B1D24', fontWeight: 'bold' },
  
  aiButton: { backgroundColor: '#2980b9', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 15, flexDirection: 'row', justifyContent: 'center', shadowColor: "#2980b9", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 3, elevation: 3 },
  aiButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  
  modalMapContainer: { flex: 1 },
  fullMap: { width: '100%', height: '100%' },
  markerFixed: { position: 'absolute', top: '50%', left: '50%', marginLeft: -20, marginTop: -40 },
  mapFooter: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 10 },
  mapInstruction: { textAlign: 'center', marginBottom: 15, color: '#666' },
  mapButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  cancelMapBtn: { padding: 15, flex: 1, alignItems: 'center' },
  cancelMapText: { color: '#666', fontWeight: 'bold' },
  confirmMapBtn: { padding: 15, backgroundColor: '#8B1D24', flex: 1, alignItems: 'center', borderRadius: 10 },
  confirmMapText: { color: '#fff', fontWeight: 'bold' }
});