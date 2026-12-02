"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { getRound } from "@/lib/rounds";
import { Spinner } from "./UI";

// Madalya renkleri (1.-3.)
const MEDAL = ["#FACC15", "#CBD5E1", "#FB923C"];

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailUser, setDetailUser] = useState(null);

  useEffect(() => {
    // En çok puan en üstte; totalPoints değiştikçe CANLI güncellenir.
    const q = query(collection(db, "users"), orderBy("totalPoints", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => u.username); // kullanıcı adı belirlememiş olanları gizle
      setRows(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <Spinner label="Sıralama yükleniyor…" />;
  if (rows.length === 0)
    return <p className="py-10 text-center text-sm text-white/45">Henüz katılımcı yok.</p>;

  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="space-y-4">
      {/* Podyum */}
      <div className="grid grid-cols-3 items-end gap-2">
        {orderPodium(podium).map((u) => {
          if (!u) return <div key={Math.random()} />;
          const rank = rows.findIndex((x) => x.id === u.id) + 1;
          const color = MEDAL[rank - 1];
          const tall = rank === 1;
          return (
            <button
              key={u.id}
              onClick={() => setDetailUser(u)}
              className="flex flex-col items-center rounded-2xl border bg-ink-800 p-3 text-center transition active:scale-95"
              style={{
                borderColor: color + "55",
                boxShadow: `0 12px 40px -24px ${color}`,
                paddingTop: tall ? 18 : 12,
              }}
            >
              <Avatar user={u} ring={color} size={tall ? 52 : 40} />
              <span className="mt-2 truncate text-xs font-semibold text-white/90">
                @{u.username}
              </span>
              <span className="font-display text-2xl font-bold" style={{ color }}>
                {u.totalPoints ?? 0}
              </span>
              <span className="font-display text-[10px] uppercase tracking-wide text-white/40">
                {rank}.
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. sıradan itibaren liste */}
      {rest.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
          {rest.map((u, i) => {
            const rank = i + 4;
            const me = u.id === user?.uid;
            return (
              <li
                key={u.id}
                onClick={() => setDetailUser(u)}
                className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition active:bg-white/5 ${
                  i > 0 ? "border-t border-white/5" : ""
                } ${me ? "bg-wc-lime/10" : ""}`}
              >
                <span className="w-6 text-center font-display text-sm font-semibold text-white/45">
                  {rank}
                </span>
                <Avatar user={u} size={32} />
                <span className="flex-1 truncate text-sm text-white/85">
                  @{u.username}
                  {me && <span className="ml-2 text-[10px] text-wc-lime">sen</span>}
                </span>
                <span className="font-display text-lg font-bold text-white">
                  {u.totalPoints ?? 0}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {detailUser && (
        <PlayerDetail user={detailUser} onClose={() => setDetailUser(null)} />
      )}
    </div>
  );
}

// Podyumu 2 - 1 - 3 düzeninde yerleştir (ortada şampiyon).
function orderPodium(top3) {
  return [top3[1] || null, top3[0] || null, top3[2] || null];
}

function Avatar({ user, size = 32, ring }) {
  const initial = (user.username || "?").charAt(0).toUpperCase();
  return user.photoURL ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={user.photoURL}
      alt={user.username}
      width={size}
      height={size}
      className="rounded-full object-cover"
      style={ring ? { boxShadow: `0 0 0 2px ${ring}` } : undefined}
    />
  ) : (
    <span
      className="grid place-items-center rounded-full bg-ink-700 font-display font-bold text-white/80"
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }}
    >
      {initial}
    </span>
  );
}

/* ---- Kullanıcı detayı: hangi maçtan kaç puan + maç başına ortalama ---- */
function PlayerDetail({ user, onClose }) {
  const [preds, setPreds] = useState(null);
  const [matches, setMatches] = useState({});

  useEffect(() => {
    let alive = true;
    (async () => {
      const ms = await getDocs(collection(db, "matches"));
      const map = {};
      ms.forEach((d) => (map[d.id] = d.data()));
      const ps = await getDocs(
        query(collection(db, "predictions"), where("uid", "==", user.id))
      );
      const arr = ps.docs.map((d) => d.data());
      if (!alive) return;
      setMatches(map);
      setPreds(arr);
    })();
    return () => {
      alive = false;
    };
  }, [user.id]);

  // Ortalama: yalnız PUANLANMIŞ (oynanmış) maçlar üzerinden; girmediği maçlar sayılmaz.
  const scored = (preds || []).filter((p) => p.points != null);
  const totalScored = scored.reduce((s, p) => s + (p.points || 0), 0);
  const avg = scored.length ? totalScored / scored.length : 0;
  // Yalnız oynanmış (puanlanmış) maçlar gösterilir. Bekleyen maçlar GİZLİ —
  // yoksa maç başlamadan birinin tahmini görülebilir, kopya çekilebilirdi.
  // Tarihe göre sırala: en son oynanan maç üstte, ilk oynanan altta.
  const kickoffMs = (p) => {
    const k = matches[p.matchId]?.kickoff;
    return k?.toDate ? k.toDate().getTime() : 0;
  };
  const sortedScored = [...scored].sort((a, b) => kickoffMs(b) - kickoffMs(a));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-ink-800 p-4 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar user={user} size={42} />
            <div>
              <p className="font-semibold text-white">@{user.username}</p>
              <p className="text-xs text-white/50">Toplam {user.totalPoints ?? 0} puan</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-lg text-white/50">
            ✕
          </button>
        </div>

        {preds === null ? (
          <Spinner label="Yükleniyor…" />
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Stat label="Oynanmış maç" value={scored.length} />
              <Stat label="Maç başına ort." value={avg.toFixed(1)} />
            </div>

            {sortedScored.length === 0 ? (
              <p className="py-4 text-center text-sm text-white/40">
                Henüz oynanmış maç yok.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {sortedScored.map((p) => {
                  const m = matches[p.matchId] || {};
                  return (
                    <li
                      key={p.matchId}
                      className="flex items-center gap-2 rounded-lg bg-ink-900/50 px-3 py-2 text-sm"
                    >
                      <span className="flex-1 truncate text-white/75">
                        {m.homeFlag} {m.homeTeam}
                        <span className="text-white/35"> – </span>
                        {m.awayTeam} {m.awayFlag}
                      </span>
                      <span className="font-display tabular-nums text-white/50">
                        {p.homeScore}-{p.awayScore}
                      </span>
                      <span className="min-w-[2.5rem] rounded-md bg-wc-lime/15 px-2 py-0.5 text-center font-display text-sm font-bold text-wc-lime">
                        +{p.points}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-ink-900/60 px-3 py-2 text-center">
      <p className="font-display text-2xl font-bold text-white">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-white/45">{label}</p>
    </div>
  );
}
