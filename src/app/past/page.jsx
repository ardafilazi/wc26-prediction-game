"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import PastMatchCard from "@/components/PastMatchCard";
import { PageTitle, EmptyState, Spinner } from "@/components/UI";

export default function PastPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      const finished = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((m) => m.status === "finished")
        .sort((a, b) => (b.kickoff?.seconds || 0) - (a.kickoff?.seconds || 0));
      setMatches(finished);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <section className="space-y-4">
      <PageTitle title="Geçmiş Maçlar" subtitle="Sonuçlar ve herkesin tahmini." />
      {loading ? (
        <Spinner />
      ) : matches.length === 0 ? (
        <EmptyState text="Henüz oynanmış maç yok." />
      ) : (
        matches.map((m) => <PastMatchCard key={m.id} match={m} />)
      )}
    </section>
  );
}
