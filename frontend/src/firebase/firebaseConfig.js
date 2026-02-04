import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyDOanVIxAkyccTSfVkb0Y9LrC4QwXLiLrg",
    authDomain: "brainet-de5f7.firebaseapp.com",
    projectId: "brainet-de5f7",
    storageBucket: "brainet-de5f7.firebasestorage.app",
    messagingSenderId: "660766549988",
    appId: "1:660766549988:web:9865edb6794a15d93f09f1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
