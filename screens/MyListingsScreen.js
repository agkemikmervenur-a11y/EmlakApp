import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { auth, db } from '../firebaseConfig';

export default function MyListingsScreen({ navigation }) {
  const { colors } = useTheme();
  const { t } = useLanguage(); // Dil desteği
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sayfa her açıldığında verileri çek
  useFocusEffect(
    useCallback(() => {
      fetchMyListings();
    }, [])
  );

  const fetchMyListings = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    try {
      // Sadece giriş yapan kullanıcının (userId == user.uid) ilanlarını getir
      const q = query(collection(db, "listings"), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const listingsData = [];
      querySnapshot.forEach((doc) => {
        listingsData.push({ id: doc.id, ...doc.data() });
      });
      setMyListings(listingsData);
    } catch (error) {
      console.log("Hata:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- İLAN SİLME FONKSİYONU ---
  const handleDelete = (id) => {
    Alert.alert(
      "İlanı Sil",
      "Bu ilanı kalıcı olarak silmek istediğinize emin misiniz?",
      [
        { text: "Vazgeç", style: "cancel" },
        { 
          text: "Sil", 
          style: 'destructive', 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "listings", id));
              Alert.alert("Başarılı", "İlan silindi.");
              fetchMyListings(); // Listeyi yenile
            } catch (error) {
              Alert.alert("Hata", "Silinemedi.");
            }
          } 
        }
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Sol Taraf: Resim */}
      <Image source={{ uri: item.imageUrl }} style={styles.image} />
      
      {/* Orta Taraf: Bilgiler */}
      <View style={styles.infoContainer}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
        <Text style={[styles.price, { color: colors.primary }]}>{item.price} ₺</Text>
        <Text style={[styles.location, { color: colors.subText }]}>{item.location}</Text>
      </View>

      {/* Sağ Taraf: İşlem Butonları */}
      <View style={styles.actionsContainer}>
        
        {/* DÜZENLE BUTONU */}
        <TouchableOpacity 
          style={[styles.actionBtn, { backgroundColor: '#f39c12', marginBottom: 10 }]} 
          onPress={() => navigation.navigate('EditListing', { listing: item })}
        >
          <Ionicons name="create-outline" size={20} color="#fff" />
        </TouchableOpacity>

        {/* SİL BUTONU */}
        <TouchableOpacity 
          style={[styles.actionBtn, { backgroundColor: '#c0392b' }]} 
          onPress={() => handleDelete(item.id)}
        >
          <Ionicons name="trash-outline" size={20} color="#fff" />
        </TouchableOpacity>

      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{marginRight: 10}}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('myListings')}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{marginTop: 50}} />
      ) : (
        <FlatList
          data={myListings}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 20 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="documents-outline" size={60} color={colors.subText} />
              <Text style={[styles.emptyText, { color: colors.subText }]}>Henüz hiç ilan eklemediniz.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 50, borderBottomWidth: 1 
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold' },
  
  card: { 
    flexDirection: 'row', borderRadius: 12, marginBottom: 15, 
    borderWidth: 1, overflow: 'hidden', elevation: 2 
  },
  image: { width: 100, height: 100 },
  infoContainer: { flex: 1, padding: 10, justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  price: { fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  location: { fontSize: 14 },
  
  actionsContainer: { 
    width: 60, justifyContent: 'center', alignItems: 'center', 
    borderLeftWidth: 1, borderLeftColor: '#eee', backgroundColor: '#fafafa' 
  },
  actionBtn: { 
    width: 35, height: 35, borderRadius: 8, 
    justifyContent: 'center', alignItems: 'center' 
  },

  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { marginTop: 10, fontSize: 16 }
});