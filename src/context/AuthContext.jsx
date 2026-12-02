"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged, signInWithRedirect, getRedirectResult, signOut,
} from "firebase/auth";
import {
  doc, getDoc, setDoc, runTransaction, serverTimestamp,
} from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // Firebase auth kullanıcısı
  const [userDoc, setUserDoc] = useState(null); // users/{uid} dokümanı
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Yönlendirmeli girişten dönüşü işle (Safari/mobil uyumu); hatayı sessizce yut.
    getRedirectResult(auth).catch((e) => {
      console.error("Giriş dönüşü hatası:", e);
    });

    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const ref = doc(db, "users", u.uid);
        let snap = await getDoc(ref);
        if (!snap.exists()) {
          // İlk giriş: profil iskeleti oluştur (kullanıcı adı henüz boş)
          await setDoc(ref, {
            email: u.email,
            photoURL: u.photoURL || null,
            username: null,
            totalPoints: 0,
            isAdmin: false,
            createdAt: serverTimestamp(),
          });
          snap = await getDoc(ref);
        }
        setUserDoc({ id: u.uid, ...snap.data() });
      } else {
        setUserDoc(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Safari/iOS açılır pencereyi engellediği için yönlendirmeli giriş kullanıyoruz.
  const signInWithGoogle = () => signInWithRedirect(auth, googleProvider);
  const signOutUser = () => signOut(auth);

  // Benzersiz kullanıcı adı: usernames/{kucukharf} dokümanı "kilit" görevi görür.
  async function claimUsername(rawName) {
    if (!user) throw new Error("Önce giriş yapın.");
    const username = (rawName || "").trim();
    const key = username.toLocaleLowerCase("tr-TR");

    if (!/^[a-zA-Z0-9_çğışöüÇĞİŞÖÜ]{3,20}$/.test(username)) {
      throw new Error("3-20 karakter; harf, rakam ve _ kullanın.");
    }

    await runTransaction(db, async (tx) => {
      const unameRef = doc(db, "usernames", key);
      const unameSnap = await tx.get(unameRef);
      if (unameSnap.exists()) throw new Error("Bu kullanıcı adı alınmış.");
      tx.set(unameRef, { uid: user.uid });
      tx.set(doc(db, "users", user.uid), { username }, { merge: true });
    });

    setUserDoc((p) => ({ ...p, username }));
  }

  const value = {
    user, userDoc, loading,
    signInWithGoogle, signOutUser, claimUsername, setUserDoc,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
