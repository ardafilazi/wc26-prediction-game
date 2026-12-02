"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import MatchCard from "@/components/MatchCard";
import { PageTitle, EmptyState, SkeletonCard } from "@/components/UI";

export default function Dashboard() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [preds, setPreds] = useState({}); // { [matchId]: prediction }
  const [loading, setLoading] = useState(true);

  // Oynanmamış maçlar (kickoff'a göre artan). Index gerektirmemesi için JS'te sıralanır.
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      const upcoming = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((m) => m.status !== "finished")
        .sort((a, b) => (a.kickoff?.seconds || 0) - (b.kickoff?.seconds || 0));
      setMatches(upcoming);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Kullanıcının kendi tahminleri (canlı).
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "predictions"), where("uid", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        const p = d.data();
        map[p.matchId] = p;
      });
      setPreds(map);
    });
    return () => unsub();
  }, [user]);

  return (
    <section className="space-y-4">
      <PageTitle title="Yaklaşan Maçlar" subtitle="Tahminini yap, kilit öncesi değiştir." />
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : matches.length === 0 ? (
        <EmptyState text="Henüz maç eklenmemiş. Admin panelinden 'Örnek maçları yükle' ile başlayabilirsin." />
      ) : (
        matches.map((m) => <MatchCard key={m.id} match={m} prediction={preds[m.id]} />)
      )}
    </section>
  );
}
