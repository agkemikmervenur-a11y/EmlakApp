// --- BU SATIRLARI SAKIN SİLME ---
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// --- YENİ ALDIĞIN KODLARI BURAYA YAPIŞTIR ---
// (apiKey, authDomain vs. olan kısım)
const firebaseConfig = {
  apiKey: "AIzaSyBLFm5AbE1t-v9pgG9Pqfh2PfCi_3VjRdU",
  authDomain: "emlak-52d0a.firebaseapp.com",
  projectId: "emlak-52d0a",
  storageBucket: "emlak-52d0a.firebasestorage.app",
  messagingSenderId: "158742505180",
  appId: "1:158742505180:web:e19adf3c429cf673a5b619"
};

// --- İŞTE EKSİK OLAN VE HATAYI ÇÖZECEK KISIM ---
// (Web sitesi bu kısmı vermez, sen eklemelisin!)
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);      // <-- BU SATIR OLMAZSA "UNDEFINED" HATASI ALIRSIN
export const db = getFirestore(app);   // <-- BU SATIR OLMAZSA VERİTABANI ÇALIŞMAZ