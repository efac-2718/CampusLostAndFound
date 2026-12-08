import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAPW2I5zHagowW6IeEwKRQ__YvExDktaD8",
  authDomain: "campuslostandfound-5eee2.firebaseapp.com",
  projectId: "campuslostandfound-5eee2",
  storageBucket: "campuslostandfound-5eee2.firebasestorage.app",
  messagingSenderId: "399611065666",
  appId: "1:399611065666:web:ac0c0ee2e32ccf0f1744db"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);