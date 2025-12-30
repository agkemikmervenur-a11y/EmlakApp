import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { auth } from '../firebaseConfig';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Şifre Sıfırlama Penceresi için State
  const [modalVisible, setModalVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  // --- GİRİŞ YAPMA ---
  const handleLogin = async () => {
    if (email === '' || password === '') {
      Alert.alert('Eksik Bilgi', 'Lütfen e-posta ve şifrenizi girin.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // Başarılı olursa App.js otomatik yönlendirir
    } catch (error) {
      Alert.alert('Hata', 'Giriş yapılamadı. Bilgilerinizi kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  // --- ŞİFRE SIFIRLAMA ---
  const handleResetPassword = async () => {
    if (!resetEmail) {
      Alert.alert("Uyarı", "Lütfen e-posta adresinizi girin.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      Alert.alert("Başarılı", "Şifre sıfırlama linki e-postanıza gönderildi.");
      setModalVisible(false); // Pencereyi kapat
      setResetEmail('');
    } catch (error) {
      Alert.alert("Hata", "Bu e-posta adresi sistemde bulunamadı.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Başlık Alanı */}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Welcome Back</Text>
          </View>

          {/* Form Alanı */}
          <View style={styles.formContainer}>
            
            <Text style={styles.label}>Email Address</Text>
            <TextInput 
              placeholder="example@gmail.com" 
              placeholderTextColor="#aaa"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput 
              placeholder="******" 
              placeholderTextColor="#aaa"
              secureTextEntry
              style={styles.input}
              value={password}
              onChangeText={setPassword}
            />

            {/* --- FORGOT PASSWORD BUTONU (DÜZELTİLDİ) --- */}
            <TouchableOpacity 
              style={styles.forgotBtn} 
              onPress={() => setModalVisible(true)}
              activeOpacity={0.6} // Tıklayınca hafif soluklaşır
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} // Tıklama alanını genişletir
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Giriş Butonu */}
            <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginText}>Log In</Text>
              )}
            </TouchableOpacity>

          </View>

          {/* Kayıt Ol Linki (Opsiyonel alt kısım) */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
              <Text style={styles.signupText}>Sign Up</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* --- ŞİFRE SIFIRLAMA MODALI --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalDesc}>Enter your email to receive a reset link.</Text>
            
            <TextInput 
              style={styles.modalInput}
              placeholder="Email Address"
              value={resetEmail}
              onChangeText={setResetEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalBtnTextCancel}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.modalBtnSend} onPress={handleResetPassword}>
                <Text style={styles.modalBtnTextSend}>Send Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }, // Beyaz arka plan
  scrollContent: { flexGrow: 1, padding: 25, justifyContent: 'center' },

  headerContainer: { marginBottom: 40, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#000' },

  formContainer: { width: '100%' },
  
  label: { fontWeight: 'bold', marginBottom: 8, color: '#000', fontSize: 16 },
  input: { 
    backgroundColor: '#EAEAEA', // Resimdeki gri input rengi
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 20, 
    fontSize: 16,
    color: '#333'
  },

  // --- BUTON AYARLARI ---
  forgotBtn: { 
    alignSelf: 'flex-end', 
    marginBottom: 30,
    padding: 5, // Tıklamayı kolaylaştırmak için
  },
  forgotText: { 
    color: '#8B1D24', // Resimdeki koyu kırmızı renk
    fontWeight: 'bold',
    fontSize: 14 
  },

  loginBtn: { 
    backgroundColor: '#8B1D24', 
    padding: 18, 
    borderRadius: 12, 
    alignItems: 'center',
    shadowColor: "#8B1D24",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5
  },
  loginText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 30 },
  footerText: { color: '#666', fontSize: 15 },
  signupText: { color: '#8B1D24', fontWeight: 'bold', fontSize: 15 },

  // MODAL STİLLERİ
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#fff', padding: 25, borderRadius: 15, elevation: 10 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  modalDesc: { color: '#666', marginBottom: 20, textAlign: 'center' },
  modalInput: { backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#eee', padding: 12, borderRadius: 8, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  modalBtnCancel: { flex: 1, padding: 12, alignItems: 'center', marginRight: 10, backgroundColor: '#f0f0f0', borderRadius: 8 },
  modalBtnSend: { flex: 1, padding: 12, alignItems: 'center', backgroundColor: '#8B1D24', borderRadius: 8 },
  modalBtnTextCancel: { color: '#333', fontWeight: 'bold' },
  modalBtnTextSend: { color: '#fff', fontWeight: 'bold' }
});