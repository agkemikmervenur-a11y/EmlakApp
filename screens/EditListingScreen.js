import { doc, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text, TextInput, TouchableOpacity,
    View
} from 'react-native';
import { db } from '../firebaseConfig';

export default function EditListingScreen({ route, navigation }) {
  const { listing } = route.params;

  // Mevcut verileri state'e dolduruyoruz
  const [title, setTitle] = useState(listing.title);
  const [price, setPrice] = useState(listing.price);
  const [roomCount, setRoomCount] = useState(listing.roomCount);
  const [location, setLocation] = useState(listing.location);
  const [description, setDescription] = useState(listing.description);
  
  // YENİ ALANLAR (Varsayılan değerleri mevcutsa al, yoksa boş bırak)
  const [grossM2, setGrossM2] = useState(listing.grossM2 || '');
  const [netM2, setNetM2] = useState(listing.netM2 || '');
  const [buildingAge, setBuildingAge] = useState(listing.buildingAge || '');
  const [floorNumber, setFloorNumber] = useState(listing.floorNumber || '');
  const [heating, setHeating] = useState(listing.heating || '');
  const [bathroomCount, setBathroomCount] = useState(listing.bathroomCount || '');
  
  const [isFurnished, setIsFurnished] = useState(listing.isFurnished || false);
  const [hasBalcony, setHasBalcony] = useState(listing.hasBalcony || false);

  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    setLoading(true);
    try {
      const listingRef = doc(db, "listings", listing.id);
      
      await updateDoc(listingRef, {
        title, price, roomCount, location, description,
        grossM2, netM2, buildingAge, floorNumber, heating, bathroomCount,
        isFurnished, hasBalcony,
        updatedAt: new Date().toISOString()
      });

      Alert.alert('Başarılı', 'İlan güncellendi!');
      navigation.goBack();

    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'Güncelleme hatası.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>İlanı Düzenle</Text>

      <Text style={styles.sectionHeader}>Temel Bilgiler</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Başlık" />
      <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Konum" />
      
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.halfInput]} value={price} onChangeText={setPrice} placeholder="Fiyat" keyboardType="numeric" />
        <TextInput style={[styles.input, styles.halfInput]} value={roomCount} onChangeText={setRoomCount} placeholder="Oda" />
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

      <Text style={styles.sectionHeader}>Açıklama</Text>
      <TextInput style={[styles.input, styles.textArea]} multiline numberOfLines={4} value={description} onChangeText={setDescription} />

      <TouchableOpacity style={styles.saveButton} onPress={handleUpdate} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Güncelle</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', flexGrow: 1 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#8B1D24', marginBottom: 20, textAlign: 'center' },
  sectionHeader: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 15, marginBottom: 10 },
  input: { backgroundColor: '#F9F9F9', borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 12, marginBottom: 10, fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '48%' },
  textArea: { height: 100, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9F9F9', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  switchLabel: { fontSize: 16, color: '#333' },
  saveButton: { backgroundColor: '#8B1D24', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});