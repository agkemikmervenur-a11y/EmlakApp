import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions,
  FlatList, Image, Modal, RefreshControl, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { useTheme } from '../context/ThemeContext';
import { db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

// --- SKELETON ---
const SkeletonCard = ({ colors }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true })
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.card, { backgroundColor: colors.card, opacity, marginBottom: 20 }]}>
      <View style={{ width: '100%', height: 200, backgroundColor: colors.inputBg }} />
      <View style={styles.cardContent}>
        <View style={{ width: '70%', height: 20, backgroundColor: colors.inputBg, marginBottom: 10, borderRadius: 4 }} />
        <View style={{ width: '40%', height: 20, backgroundColor: colors.inputBg, marginBottom: 10, borderRadius: 4 }} />
      </View>
    </Animated.View>
  );
};

export default function HomeScreen({ navigation }) {
  const { colors, isDark } = useTheme();

  const [listings, setListings] = useState([]);         
  const [displayedList, setDisplayedList] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('list'); 

  const [searchText, setSearchText] = useState('');     
  const [sortOption, setSortOption] = useState('newest'); 
  const [activeType, setActiveType] = useState('sale'); 

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [filterCity, setFilterCity] = useState('');

  useFocusEffect(
    useCallback(() => { fetchListings(); }, [])
  );

  const fetchListings = async () => {
    try {
      const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const listingsData = [];
      querySnapshot.forEach((doc) => { 
        const data = doc.data();
        
        // --- GERÇEK KOORDİNAT KONTROLÜ ---
        // Eğer veritabanında latitude varsa onu kullan, yoksa rastgele oluştur (Eski veriler için)
        const realLat = data.latitude ? data.latitude : (41.0082 + (Math.random() - 0.5) * 0.1);
        const realLng = data.longitude ? data.longitude : (28.9784 + (Math.random() - 0.5) * 0.1);

        listingsData.push({ 
          id: doc.id, 
          ...data,
          latitude: realLat, 
          longitude: realLng
        }); 
      });
      setListings(listingsData);
    } catch (error) { console.error("Hata:", error); } 
    finally { 
      setTimeout(() => { setLoading(false); setRefreshing(false); }, 500);
    }
  };

  useEffect(() => { filterAndSortData(); }, [searchText, sortOption, listings, activeType, minPrice, maxPrice, selectedRoom, filterCity]); 

  const filterAndSortData = () => {
    let data = listings.filter(item => (item.type || 'sale') === activeType);
    if (searchText) data = data.filter(item => `${item.title} ${item.location}`.toUpperCase().includes(searchText.toUpperCase()));
    if (minPrice) data = data.filter(item => parseInt(item.price) >= parseInt(minPrice));
    if (maxPrice) data = data.filter(item => parseInt(item.price) <= parseInt(maxPrice));
    if (selectedRoom) data = data.filter(item => item.roomCount === selectedRoom);
    if (filterCity) data = data.filter(item => item.location.toUpperCase().includes(filterCity.toUpperCase()));

    if (sortOption === 'asc') data.sort((a, b) => parseInt(a.price) - parseInt(b.price));
    else if (sortOption === 'desc') data.sort((a, b) => parseInt(b.price) - parseInt(a.price));
    else data.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    setDisplayedList(data);
  };

  const clearFilters = () => { setMinPrice(''); setMaxPrice(''); setSelectedRoom(''); setFilterCity(''); setModalVisible(false); };
  const onRefresh = () => { setRefreshing(true); fetchListings(); };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: colors.card }]} 
      onPress={() => navigation.navigate('Details', { listing: item })}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
      <View style={[styles.badge, { backgroundColor: item.type === 'rent' ? '#3498db' : colors.primary }]}>
        <Text style={styles.badgeText}>{item.type === 'rent' ? 'KİRALIK' : 'SATILIK'}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
        <Text style={[styles.price, { color: colors.primary }]}>{item.price} ₺</Text>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={16} color={colors.subText} />
          <Text style={[styles.location, { color: colors.subText }]}>{item.location}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      
      <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.headerTitle, { color: colors.primary }]}>Keşfet</Text>
          <TouchableOpacity><Ionicons name="notifications-outline" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <View style={[styles.typeSwitchContainer, { backgroundColor: colors.inputBg }]}>
          <TouchableOpacity style={[styles.switchBtn, activeType === 'sale' && { backgroundColor: colors.card }]} onPress={() => setActiveType('sale')}>
            <Text style={[styles.switchText, activeType === 'sale' && { color: colors.primary, fontWeight: 'bold' }]}>Satılık</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.switchBtn, activeType === 'rent' && { backgroundColor: colors.card }]} onPress={() => setActiveType('rent')}>
            <Text style={[styles.switchText, activeType === 'rent' && { color: colors.primary, fontWeight: 'bold' }]}>Kiralık</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.inputBg }]}>
            <Ionicons name="search" size={20} color="#888" style={{ marginRight: 10 }} />
            <TextInput placeholder="Hızlı arama..." placeholderTextColor="#888" style={[styles.searchInput, { color: colors.text }]} value={searchText} onChangeText={setSearchText} />
            {searchText.length > 0 && (<TouchableOpacity onPress={() => setSearchText('')}><Ionicons name="close-circle" size={20} color="#888" /></TouchableOpacity>)}
          </View>
          <TouchableOpacity style={[styles.filterBtn, {backgroundColor: colors.primary}]} onPress={() => setModalVisible(true)}>
            <Ionicons name="options-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ScrollView contentContainerStyle={styles.listContainer}>
          <SkeletonCard colors={colors} /><SkeletonCard colors={colors} />
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {viewMode === 'list' ? (
            <FlatList
              data={displayedList}
              renderItem={renderItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContainer}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="home-outline" size={60} color="#ccc" />
                  <Text style={styles.emptyText}>{activeType === 'sale' ? 'Satılık' : 'Kiralık'} ilan bulunamadı.</Text>
                </View>
              }
            />
          ) : (
            <MapView
              style={styles.map}
              initialRegion={{
                // Eğer hiç ilan yoksa İstanbul, varsa ilk ilanın konumu
                latitude: displayedList.length > 0 ? displayedList[0].latitude : 41.0082,
                longitude: displayedList.length > 0 ? displayedList[0].longitude : 28.9784,
                latitudeDelta: 0.1, longitudeDelta: 0.1,
              }}
              userInterfaceStyle={isDark ? 'dark' : 'light'}
            >
              {displayedList.map((item) => (
                <Marker
                  key={item.id}
                  coordinate={{ latitude: item.latitude, longitude: item.longitude }}
                  title={item.title}
                  description={`${item.price} ₺`}
                  pinColor={colors.primary}
                >
                  <Callout onPress={() => navigation.navigate('Details', { listing: item })}>
                    <View style={styles.calloutContainer}>
                      <Text style={styles.calloutTitle}>{item.title}</Text>
                      <Text style={styles.calloutPrice}>{item.price} ₺</Text>
                      <Text style={{fontSize: 12, color: '#666'}}>Detay için tıkla</Text>
                    </View>
                  </Callout>
                </Marker>
              ))}
            </MapView>
          )}

          <TouchableOpacity 
            style={[styles.floatingBtn, { backgroundColor: colors.text }]} 
            onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
            activeOpacity={0.8}
          >
            <Ionicons name={viewMode === 'list' ? "map" : "list"} size={24} color={colors.card} />
            <Text style={[styles.floatingBtnText, { color: colors.card }]}>
              {viewMode === 'list' ? 'Harita' : 'Liste'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MODAL */}
      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrele</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={styles.filterLabel}>Fiyat Aralığı (TL)</Text>
              <View style={styles.priceInputs}>
                <TextInput style={styles.priceInput} placeholder="Min" keyboardType="numeric" value={minPrice} onChangeText={setMinPrice} />
                <Text style={{alignSelf:'center', color:'#888'}}>-</Text>
                <TextInput style={styles.priceInput} placeholder="Max" keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice} />
              </View>
              <Text style={styles.filterLabel}>Oda Sayısı</Text>
              <View style={styles.roomTypes}>
                {['1+1', '2+1', '3+1', '4+1', 'Villa'].map((room) => (
                  <TouchableOpacity key={room} style={[styles.roomBtn, selectedRoom === room && {backgroundColor: colors.primary}]} onPress={() => setSelectedRoom(selectedRoom === room ? '' : room)}>
                    <Text style={[styles.roomBtnText, selectedRoom === room && styles.activeRoomBtnText]}>{room}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.filterLabel}>Şehir / Konum</Text>
              <TextInput style={styles.input} placeholder="Örn: İstanbul, Kadıköy..." value={filterCity} onChangeText={setFilterCity} />
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.clearBtn} onPress={clearFilters}><Text style={styles.clearBtnText}>Temizle</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.applyBtn, {backgroundColor: colors.primary}]} onPress={() => setModalVisible(false)}><Text style={styles.applyBtnText}>Uygula</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 }, 
  headerContainer: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, borderBottomWidth: 1 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  headerTitle: { fontSize: 28, fontWeight: 'bold' },
  typeSwitchContainer: { flexDirection: 'row', borderRadius: 25, padding: 3, marginBottom: 15 },
  switchBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 22 },
  switchText: { fontWeight: '600', color: '#888' },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 10, paddingHorizontal: 15, height: 45, marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16 },
  filterBtn: { width: 45, height: 45, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  listContainer: { padding: 20 },
  card: { borderRadius: 15, marginBottom: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, overflow: 'hidden' },
  cardImage: { width: '100%', height: 200 },
  badge: { position: 'absolute', top: 10, left: 10, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 5 },
  badgeText: { color: '#fff', fontWeight: 'bold', fontSize: 10 },
  cardContent: { padding: 15 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  price: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  location: { fontSize: 14, marginLeft: 5 },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: '#888', marginTop: 10 },
  map: { width: '100%', height: '100%' },
  floatingBtn: {
    position: 'absolute', bottom: 30, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 25,
    borderRadius: 30,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 8
  },
  floatingBtnText: { fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
  calloutContainer: { width: 150, alignItems: 'center', padding: 5 },
  calloutTitle: { fontWeight: 'bold', marginBottom: 5, fontSize: 14 },
  calloutPrice: { color: '#8B1D24', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  filterLabel: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 15, marginBottom: 10 },
  priceInputs: { flexDirection: 'row', justifyContent: 'space-between' },
  priceInput: { width: '45%', backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 10, fontSize: 16 },
  roomTypes: { flexDirection: 'row', flexWrap: 'wrap' },
  roomBtn: { paddingVertical: 8, paddingHorizontal: 15, backgroundColor: '#f0f0f0', borderRadius: 20, marginRight: 10, marginBottom: 10 },
  activeRoomBtnText: { color: '#fff', fontWeight: 'bold' },
  roomBtnText: { color: '#666' },
  input: { backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 10, fontSize: 16 },
  modalFooter: { flexDirection: 'row', marginTop: 30, justifyContent: 'space-between' },
  clearBtn: { padding: 15 },
  clearBtnText: { color: '#666', fontSize: 16, fontWeight: 'bold' },
  applyBtn: { paddingVertical: 15, paddingHorizontal: 40, borderRadius: 10 },
  applyBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});