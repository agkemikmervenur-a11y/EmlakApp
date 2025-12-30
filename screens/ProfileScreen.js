import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView, Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useLanguage } from '../context/LanguageContext'; // <-- EKLENDİ
import { useTheme } from '../context/ThemeContext';
import { auth, db } from '../firebaseConfig';

export default function ProfileScreen({ navigation }) {
  const user = auth.currentUser;
  const { colors, isDark, toggleTheme } = useTheme(); 
  const { t, language, toggleLanguage } = useLanguage(); // <-- Dil fonksiyonları

  const [loading, setLoading] = useState(false);
  const [avatar, setAvatar] = useState(null);
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    if (!user) return;
    try {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.profileImage) setAvatar(data.profileImage);
        if (data.name) setName(data.name);   
        if (data.phone) setPhone(data.phone); 
      }
    } catch (error) { console.log("Hata", error); }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.2, base64: true });
    if (!result.canceled) {
      const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setAvatar(base64Img); saveProfileData(base64Img);
    }
  };

  const saveProfileData = async (newImage = null) => {
    if (!user) return;
    setLoading(true);
    try {
      const dataToSave = { email: user.email, name: name, phone: phone };
      if (newImage) dataToSave.profileImage = newImage;
      await setDoc(doc(db, "users", user.uid), dataToSave, { merge: true });
      if (!newImage) { Alert.alert(t('save'), "Profil güncellendi."); setIsEditing(false); }
    } catch (error) { Alert.alert("Hata", "Kaydedilemedi."); } finally { setLoading(false); }
  };

  const handleSignOut = () => {
    Alert.alert(t('logout'), t('logoutConfirm'), [
      { text: t('cancel'), style: "cancel" },
      { text: t('logout'), style: 'destructive', onPress: async () => { try { await signOut(auth); } catch (e) {} } }
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>{t('myProfile')}</Text>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{isEditing ? t('cancel') : t('edit')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
          <TouchableOpacity onPress={pickImage} style={[styles.avatarContainer, {backgroundColor: colors.primary}]}>
            {avatar ? <Image source={{ uri: avatar }} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{user?.email ? user.email.charAt(0).toUpperCase() : "U"}</Text>}
            <View style={styles.editIconBadge}><Ionicons name="camera" size={14} color="#fff" /></View>
          </TouchableOpacity>
          <View style={styles.userInfo}>
            {isEditing ? (
              <View>
                 <TextInput style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]} placeholder="Ad Soyad" placeholderTextColor={colors.subText} value={name} onChangeText={setName} />
                 <TextInput style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]} placeholder="Telefon" placeholderTextColor={colors.subText} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                 <TouchableOpacity style={[styles.saveBtn, {backgroundColor: colors.primary}]} onPress={() => saveProfileData(null)}>
                    {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={{color:'#fff', fontWeight:'bold'}}>{t('save')}</Text>}
                 </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text style={[styles.userName, { color: colors.text }]}>{name || "İsimsiz Kullanıcı"}</Text>
                <Text style={[styles.userEmail, { color: colors.subText }]}>{user?.email}</Text>
                <Text style={[styles.userPhone, { color: colors.subText }]}>{phone || "Telefon yok"}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={[styles.menuContainer, { backgroundColor: colors.card }]}>
          {/* KARANLIK MOD */}
          <View style={[styles.menuItem, { borderBottomColor: colors.border }]}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? '#333' : '#FFF5F5' }]}>
              <Ionicons name="moon-outline" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.menuText, { color: colors.text }]}>{t('darkMode')}</Text>
            <Switch value={isDark} onValueChange={toggleTheme} trackColor={{ false: "#767577", true: colors.primary }} thumbColor={isDark ? "#fff" : "#f4f3f4"} />
          </View>

          {/* --- DİL DEĞİŞTİRME BUTONU (YENİ) --- */}
          <TouchableOpacity 
            style={[styles.menuItem, { borderBottomColor: colors.border }]} 
            onPress={() => toggleLanguage(language === 'tr' ? 'en' : 'tr')}
          >
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? '#333' : '#FFF5F5' }]}>
              <Ionicons name="globe-outline" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.menuText, { color: colors.text }]}>{t('language')}</Text>
            <View style={{flexDirection:'row', alignItems:'center'}}>
              <Text style={{color: colors.primary, fontWeight:'bold', marginRight:5}}>
                {language === 'tr' ? 'TR 🇹🇷' : 'EN 🇬🇧'}
              </Text>
              <Ionicons name="swap-horizontal" size={20} color={colors.subText} />
            </View>
          </TouchableOpacity>
          {/* ------------------------------------- */}

          <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={() => navigation.navigate('MyListings')}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? '#333' : '#FFF5F5' }]}>
              <Ionicons name="list-outline" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.menuText, { color: colors.text }]}>{t('myListings')}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.subText} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.signOutButton, {backgroundColor: colors.primary}]} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={24} color="#fff" />
          <Text style={styles.signOutText}>{t('logout')}</Text>
        </TouchableOpacity>
        <Text style={styles.versionText}>{t('version')}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  content: { padding: 20 },
  profileCard: { flexDirection: 'row', alignItems: 'flex-start', padding: 20, borderRadius: 15, marginBottom: 30, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  avatarContainer: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarImage: { width: 70, height: 70, borderRadius: 35 },
  avatarText: { fontSize: 28, color: '#fff', fontWeight: 'bold' },
  editIconBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#333', width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  userInfo: { flex: 1, justifyContent: 'center' },
  userName: { fontSize: 18, fontWeight: 'bold', marginBottom: 2 },
  userEmail: { fontSize: 14, marginBottom: 2 },
  userPhone: { fontSize: 14, fontStyle: 'italic' },
  input: { borderWidth: 1, borderRadius: 8, padding: 8, marginBottom: 10, fontSize: 14 },
  saveBtn: { padding: 8, borderRadius: 8, alignItems: 'center', width: 100 },
  menuContainer: { borderRadius: 15, paddingHorizontal: 10, marginBottom: 30 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, paddingHorizontal: 10 },
  menuIconBox: { width: 35, height: 35, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuText: { flex: 1, fontSize: 16, fontWeight: '500' },
  signOutButton: { flexDirection: 'row', padding: 15, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  signOutText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  versionText: { textAlign: 'center', color: '#aaa', fontSize: 12 }
});