"use client";

import Leaderboard from "@/components/Leaderboard";
import { PageTitle } from "@/components/UI";

export default function LeaderboardPage() {
  return (
    <section className="space-y-4">
      <PageTitle title="Liderlik Tablosu" subtitle="En çok puanı toplayan zirvede." />
      <Leaderboard />
    </section>
  );
}
