import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCF5Bi0VasGmMvOSJLIDuNzXvCSwBiJdFY",
    authDomain: "agency-management-system-aa8a0.firebaseapp.com",
    projectId: "agency-management-system-aa8a0",
    storageBucket: "agency-management-system-aa8a0.firebasestorage.app",
    messagingSenderId: "10743919891",
    appId: "1:10743919891:web:965880bcc081dfaf8d56e6"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;