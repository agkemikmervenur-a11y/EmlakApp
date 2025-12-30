import { Ionicons } from '@expo/vector-icons';
import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  FlatList, Image,
  StyleSheet,
  Text, TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { db } from '../firebaseConfig';

export default function SearchScreen({ navigation }) {
  const [searchText, setSearchText] = useState('');
  const [allListings, setAllListings] = useState([]); // Tüm veriyi burada tutacağız
  const [filteredList, setFilteredList] = useState([]); // Sonuçları burada

  // Sayfa açılınca tüm ilanları bir kere çekip hafızaya alalım
  useEffect(() => {
    const fetchData = async () => {
      const querySnapshot = await getDocs(collection(db, "listings"));
      const data = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setAllListings(data);
      setFilteredList(data);
    };
    fetchData();
  }, []);

  // Kullanıcı harf yazdıkça filtrele
  const handleSearch = (text) => {
    setSearchText(text);
    if (text) {
      const newData = allListings.filter(item => {
        const itemData = `${item.title.toUpperCase()} ${item.location.toUpperCase()}`;
        const textData = text.toUpperCase();
        return itemData.indexOf(textData) > -1;
      });
      setFilteredList(newData);
    } else {
      setFilteredList(allListings);
    }
  };

  return (
    <View style={styles.container}>
      {/* Arama Kutusu */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" style={{ marginRight: 10 }} />
        <TextInput 
          style={styles.input} 
          placeholder="İlan adı, şehir veya ilçe ara..." 
          value={searchText}
          onChangeText={handleSearch}
          autoFocus={true} // Sayfa açılınca klavye otomatik gelsin
        />
      </View>

      {/* Sonuç Listesi */}
      <FlatList
        data={filteredList}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            onPress={() => navigation.navigate('Details', { listing: item })}
          >
            <Image source={{ uri: item.imageUrl }} style={styles.image} />
            <View style={styles.info}>
              <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.price}>{item.price} ₺</Text>
              <Text style={styles.location}>{item.location}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#ccc" />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 50 },
  searchContainer: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F0F0', 
    margin: 20, padding: 10, borderRadius: 10 
  },
  input: { flex: 1, fontSize: 16, color: '#333' },
  card: { 
    flexDirection: 'row', alignItems: 'center', padding: 15, 
    borderBottomWidth: 1, borderBottomColor: '#eee' 
  },
  image: { width: 60, height: 60, borderRadius: 8, marginRight: 15 },
  info: { flex: 1 },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  price: { fontSize: 14, color: '#8B1D24', fontWeight: 'bold', marginTop: 3 },
  location: { fontSize: 12, color: '#666' }
});