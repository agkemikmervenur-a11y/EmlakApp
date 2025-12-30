import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { collection, getDocs } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList, Image, StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebaseConfig';

export default function SavedScreen({ navigation }) {
  const [savedListings, setSavedListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchSavedListings();
    }, [])
  );

  const fetchSavedListings = async () => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const querySnapshot = await getDocs(collection(db, "users", user.uid, "favorites"));
      const listings = [];
      querySnapshot.forEach((doc) => {
        // ID'yi de ekleyelim ki tıklayınca detay sayfasına giderken hata olmasın
        listings.push({ id: doc.id, ...doc.data() });
      });
      setSavedListings(listings);
    } catch (error) {
      console.error("Favorileri çekme hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => navigation.navigate('Details', { listing: item })}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <View style={styles.rowBetween}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <Ionicons name="heart" size={24} color="#8B1D24" /> 
        </View>
        <Text style={styles.price}>{item.price} ₺</Text>
        <Text style={styles.location}>{item.location}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favorilerim</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#8B1D24" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={savedListings}
          renderItem={renderItem}
          keyExtractor={item => item.id || Math.random().toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.iconCircle}>
                <Ionicons name="heart-dislike-outline" size={60} color="#8B1D24" />
              </View>
              <Text style={styles.emptyText}>Listeniz Boş</Text>
              <Text style={styles.emptySubText}>
                Beğendiğiniz evleri kalp ikonuna basarak buraya ekleyebilirsiniz.
              </Text>
              
              <TouchableOpacity 
                style={styles.goHomeBtn} 
                onPress={() => navigation.navigate('HomeTab')}
              >
                <Text style={styles.btnText}>İlanlara Göz At</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F9F9' },
  header: { 
    paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, 
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' 
  },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#8B1D24' },
  listContainer: { padding: 20 },
  card: { 
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, marginBottom: 15,
    padding: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 3
  },
  cardImage: { width: 100, height: 100, borderRadius: 10 },
  cardContent: { flex: 1, marginLeft: 15, justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  price: { fontSize: 18, fontWeight: 'bold', color: '#8B1D24', marginVertical: 5 },
  location: { fontSize: 14, color: '#666' },
  emptyContainer: { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
  iconCircle: { 
    width: 120, height: 120, borderRadius: 60, backgroundColor: '#FFEBEB', 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20 
  },
  emptyText: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  emptySubText: { fontSize: 16, color: '#888', textAlign: 'center', marginTop: 10, lineHeight: 22 },
  goHomeBtn: { 
    marginTop: 30, backgroundColor: '#8B1D24', paddingVertical: 12, 
    paddingHorizontal: 30, borderRadius: 25 
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});