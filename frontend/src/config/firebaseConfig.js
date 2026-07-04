import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import ReactNativeAsyncStorage from "../api/safeStorage";

const firebaseConfig = {
  apiKey: "AIzaSyDK55obF-hR7xBCHpESzPvk5oAF1m-48xo",
  authDomain: "catering-app-fc755.firebaseapp.com",
  projectId: "catering-app-fc755",
  storageBucket: "catering-app-fc755.firebasestorage.app",
  messagingSenderId: "221022206281",
  appId: "1:221022206281:web:9b58ec0b9be026c3650298",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

export default app;