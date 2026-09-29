import {
    doc,
    getDoc,
    setDoc,
  } from "firebase/firestore";
  
  import { db } from "../firebase/config";
  
  export const getUserProfile = async (uid) => {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
  
    if (!userSnap.exists()) {
      return null;
    }
  
    return {
      id: userSnap.id,
      ...userSnap.data(),
    };
  };
  
  export const createUserProfile = async (uid, data) => {
    const userRef = doc(db, "users", uid);
  
    await setDoc(
      userRef,
      {
        ...data,
        updatedAt: new Date(),
      },
      { merge: true }
    );
  };