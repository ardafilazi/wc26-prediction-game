"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getRound } from "@/lib/rounds";
import RoundBadge from "./RoundBadge";

export default function PastMatchCard({ match }) {
  const [open, setOpen] = useState(false);
  const [preds, setPreds] = useState([]);
  const r = getRound(match.round);
  const res = match.result || {};

  useEffect(() => {
    if (!open) return;
    const q = query(collection(db, "predictions"), where("matchId", "==", match.id));
    const unsub = onSnapshot(q, (snap) => {
      const arr = snap.docs.map((d) => d.data());
      arr.sort((a, b) => (b.points ?? 0) - (a.points ?? 0));
      setPreds(arr);
    });
    return () => unsub();
  }, [open, match.id]);

  return (
    <div className="overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/5">
      <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${r.color}, transparent)` }} />
      <button onClick={() => setOpen((o) => !o)} className="w-full p-4 text-left">
        <div className="mb-3 flex items-center justify-between">
          <RoundBadge round={match.round} />
          <span className="text-xs text-white/40">{open ? "Gizle ▲" : "Tahminler ▼"}</span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Team name={match.homeTeam} flag={match.homeFlag} />
          <div className="flex items-center gap-2 font-display text-3xl font-bold">
            <span>{res.homeScore}</span>
            <span className="text-white/30">:</span>
            <span>{res.awayScore}</span>
          </div>
          <Team name={match.awayTeam} flag={match.awayFlag} />
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-white/50">
          {res.wentToExtraTime && <span>⏱️ Uzatma/penaltı</span>}
          {res.advances && (
            <span>✅ Turu geçen: <b className="text-white/75">{res.advances === "home" ? match.homeTeam : match.awayTeam}</b></span>
          )}
          {res.manOfTheMatch && <span>⭐ Maçın adamı: <b className="text-white/75">{res.manOfTheMatch}</b></span>}
        </div>
      </button>

      {open && (
        <div className="border-t border-white/5 px-4 py-3">
          {preds.length === 0 ? (
            <p className="py-2 text-center text-xs text-white/40">Bu maça tahmin yapılmamış.</p>
          ) : (
            <ul className="space-y-1.5">
              {preds.map((p) => (
                <li key={p.uid} className="rounded-lg bg-ink-900/40 px-2.5 py-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="flex-1 truncate text-white/80">@{p.username}</span>
                    <span className="font-display tabular-nums text-white/60">
                      {p.homeScore}-{p.awayScore}
                    </span>
                    {p.wentToExtraTime && <span className="text-[10px] text-wc-amber">+UZT</span>}
                    <span
                      className="min-w-[2.5rem] rounded-md px-2 py-0.5 text-center font-display text-sm font-bold"
                      style={{ color: r.color, backgroundColor: r.color + "14" }}
                    >
                      +{p.points ?? 0}
                    </span>
                  </div>
                  {(p.manOfTheMatch || p.advances) && (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-white/45">
                      {p.advances && (
                        <span>→ {p.advances === "home" ? match.homeTeam : match.awayTeam} geçer</span>
                      )}
                      {p.manOfTheMatch && <span>⭐ {p.manOfTheMatch}</span>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Team({ name, flag }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xl leading-none">{flag || "⚽"}</span>
      <span className="text-center text-xs font-semibold leading-tight text-white/85">{name}</span>
    </div>
  );
}
