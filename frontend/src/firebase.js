import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "***REMOVED***",
  authDomain: "wanderly-a6dfb.firebaseapp.com",
  projectId: "wanderly-a6dfb",
  storageBucket: "wanderly-a6dfb.firebasestorage.app",
  messagingSenderId: "295967427974",
  appId: "1:295967427974:web:83eb76992c7626a604b007",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
