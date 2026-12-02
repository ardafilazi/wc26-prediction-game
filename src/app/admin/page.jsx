"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection, doc, onSnapshot, query, where, updateDoc, getDocs,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { getRound } from "@/lib/rounds";
import { distributePointsForMatch, setMotmApproval, addManualPrediction, recomputeAllTotals } from "@/lib/admin";
import { seedMatches, seedR32, seedR16, seedQF, seedSF, seedFinal } from "@/lib/seed";
import { PageTitle, Spinner, EmptyState } from "@/components/UI";
import RoundBadge from "@/components/RoundBadge";
import { playersForMatch } from "@/lib/players";

function toDate(ts) {
  return ts?.toDate ? ts.toDate() : new Date(ts);
}
function fmt(d) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

export default function AdminPage() {
  const { userDoc, loading } = useAuth();

  const [matches, setMatches] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  // Maçları canlı dinle (admin yetkisi varsa)
  useEffect(() => {
    if (!userDoc?.isAdmin) return;
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // En güncel tur önce: Çeyrek Final -> Son 16 -> Son 32 (tarihe göre tersten).
      list.sort((a, b) => toDate(b.kickoff) - toDate(a.kickoff));
      setMatches(list);
    });
    return () => unsub();
  }, [userDoc?.isAdmin]);

  if (loading) return <Spinner />;

  // Admin değilse erişimi engelle
  if (!userDoc?.isAdmin) {
    return (
      <div className="space-y-4">
        <PageTitle title="Admin" />
        <div className="rounded-2xl border border-wc-red/30 bg-wc-red/10 px-5 py-8 text-center">
          <p className="text-3xl">🚫</p>
          <p className="mt-2 font-display text-lg font-bold uppercase tracking-wide text-white">
            Yetkisiz
          </p>
          <p className="mt-1 text-sm text-white/55">
            Bu sayfa yalnızca yöneticilere açık. Firestore’da kendi kullanıcı
            dokümanında <code className="text-wc-amber">isAdmin: true</code> yap.
          </p>
        </div>
      </div>
    );
  }

  const selected = matches?.find((m) => m.id === selectedId) || null;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Admin" subtitle="Sonuç gir, puanları dağıt" />
        <LoaderButtons hasMatches={!!matches?.length} />
      </div>

      <RecomputeButton />

      {matches === null ? (
        <Spinner />
      ) : matches.length === 0 ? (
        <EmptyState text="Henüz maç yok. Yukarıdan örnek maçları yükleyebilirsin." />
      ) : (
        <>
          <MatchPicker
            matches={matches}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          {selected ? (
            <ResultEditor key={selected.id} match={selected} />
          ) : (
            <EmptyState text="Sonucunu girmek için bir maç seç." />
          )}
        </>
      )}
    </div>
  );
}

/* ---- Maç yükleme: Son 32 (gerçek) + Demo ---- */
function LoaderButtons({ hasMatches }) {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  async function run(kind) {
    if (
      hasMatches &&
      !confirm("Maçlar eklenecek. Zaten kayıtlı maçların sonuçları KORUNUR (üzerine yazılmaz). Devam edilsin mi?")
    )
      return;
    setBusy(kind);
    setMsg("");
    try {
      const n =
        kind === "final"
          ? await seedFinal()
          : kind === "sf"
          ? await seedSF()
          : kind === "qf"
          ? await seedQF()
          : kind === "r16"
          ? await seedR16()
          : kind === "r32"
          ? await seedR32()
          : await seedMatches();
      setMsg(n === 0 ? "Hepsi zaten yüklü ✓" : `${n} maç yüklendi ✓`);
    } catch (e) {
      setMsg("Hata: " + (e?.message || "yüklenemedi"));
    } finally {
      setBusy("");
      setTimeout(() => setMsg(""), 3000);
    }
  }

  return (
    <div className="text-right">
      <div className="flex flex-col items-end gap-1.5">
        <button
          onClick={() => run("final")}
          disabled={!!busy}
          className="rounded-xl bg-wc-lime px-3 py-2 text-xs font-bold text-black transition active:scale-95 disabled:opacity-50"
        >
          {busy === "final" ? "Yükleniyor…" : "Final maçlarını yükle"}
        </button>
        <div className="flex flex-wrap justify-end gap-1.5">
          <button
            onClick={() => run("sf")}
            disabled={!!busy}
            className="rounded-lg border border-white/15 bg-ink-800 px-3 py-1.5 text-[11px] font-semibold text-white/65 transition hover:border-white/30 active:scale-95 disabled:opacity-50"
          >
            {busy === "sf" ? "…" : "Yarı"}
          </button>
          <button
            onClick={() => run("qf")}
            disabled={!!busy}
            className="rounded-lg border border-white/15 bg-ink-800 px-3 py-1.5 text-[11px] font-semibold text-white/65 transition hover:border-white/30 active:scale-95 disabled:opacity-50"
          >
            {busy === "qf" ? "…" : "Çeyrek"}
          </button>
          <button
            onClick={() => run("r16")}
            disabled={!!busy}
            className="rounded-lg border border-white/15 bg-ink-800 px-3 py-1.5 text-[11px] font-semibold text-white/65 transition hover:border-white/30 active:scale-95 disabled:opacity-50"
          >
            {busy === "r16" ? "…" : "Son 16"}
          </button>
          <button
            onClick={() => run("r32")}
            disabled={!!busy}
            className="rounded-lg border border-white/15 bg-ink-800 px-3 py-1.5 text-[11px] font-semibold text-white/65 transition hover:border-white/30 active:scale-95 disabled:opacity-50"
          >
            {busy === "r32" ? "…" : "Son 32"}
          </button>
        </div>
      </div>
      {msg && <p className="mt-1 text-[11px] text-white/55">{msg}</p>}
    </div>
  );
}

/* ---- Maç seçici (yatay kaydırmalı çipler) ---- */
function MatchPicker({ matches, selectedId, onSelect }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1">
      <div className="flex gap-2">
        {matches.map((m) => {
          const r = getRound(m.round);
          const active = m.id === selectedId;
          const done = m.status === "finished";
          return (
            <button
              key={m.id}
              onClick={() => onSelect(m.id)}
              className="shrink-0 rounded-xl border px-3 py-2 text-left transition active:scale-95"
              style={{
                borderColor: active ? r.color : "rgba(255,255,255,0.10)",
                backgroundColor: active ? r.color + "1A" : "rgba(255,255,255,0.02)",
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/90">
                <span>{m.homeFlag}</span>
                {m.homeTeam}
                <span className="text-white/35">–</span>
                {m.awayTeam}
                <span>{m.awayFlag}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className="font-display text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: r.color }}
                >
                  {r.short} · {r.multiplier}x
                </span>
                {done && <span className="text-[10px] text-wc-lime">✓ oynandı</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---- Sonuç girişi + puan dağıtımı ---- */
function ResultEditor({ match }) {
  const r = getRound(match.round);
  const existing = match.result;

  const [home, setHome] = useState(existing?.homeScore ?? "");
  const [away, setAway] = useState(existing?.awayScore ?? "");
  const [et, setEt] = useState(existing?.wentToExtraTime ?? false);
  const [motm, setMotm] = useState(existing?.manOfTheMatch ?? "");
  const [advances, setAdvances] = useState(existing?.advances ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Eleme turunda beraberlik girilirse "turu kim geçti" seçimi zorunlu.
  const isKnockout = match.round !== "group";
  const drawEntered = home !== "" && away !== "" && Number(home) === Number(away);
  const needsAdvancer = isKnockout && drawEntered;

  async function saveAndDistribute() {
    setErr("");
    setMsg("");
    if (home === "" || away === "") {
      setErr("Önce skorları gir.");
      return;
    }
    if (needsAdvancer && !advances) {
      setErr("Beraberlik girdin — turu kimin geçtiğini (penaltı/uzatma galibini) seç.");
      return;
    }
    setBusy(true);
    try {
      await updateDoc(doc(db, "matches", match.id), {
        result: {
          homeScore: Number(home),
          awayScore: Number(away),
          wentToExtraTime: !!et,
          advances: needsAdvancer ? advances : null,
          manOfTheMatch: motm.trim(),
        },
      });
      const res = await distributePointsForMatch(match.id);
      setMsg(`Dağıtıldı: ${res.scored} tahmin · ${res.users} kişi güncellendi ✓`);
    } catch (e) {
      setErr("Hata: " + (e?.message || "işlenemedi"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/5"
      style={{ boxShadow: `0 14px 50px -30px ${r.color}` }}
    >
      <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${r.color}, transparent)` }} />
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <RoundBadge round={match.round} />
          <span className="text-xs text-white/50">{fmt(toDate(match.kickoff))}</span>
        </div>

        <div className="text-center font-display text-lg font-semibold text-white">
          {match.homeFlag} {match.homeTeam}
          <span className="px-2 text-white/35">vs</span>
          {match.awayTeam} {match.awayFlag}
        </div>

        {/* Skor */}
        <div className="flex items-center justify-center gap-3">
          <NumBox value={home} onChange={setHome} color={r.color} label={`${match.homeTeam} skoru`} />
          <span className="font-display text-2xl text-white/40">:</span>
          <NumBox value={away} onChange={setAway} color={r.color} label={`${match.awayTeam} skoru`} />
        </div>

        {/* Uzatma */}
        <label className="flex cursor-pointer items-center justify-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={et}
            onChange={(e) => setEt(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink-700 accent-wc-pink"
          />
          <span className="text-white/80">Uzatma / penaltılara gitti</span>
        </label>

        {/* Eleme turunda beraberlik girilince: turu kim geçti? */}
        {needsAdvancer && (
          <div className="rounded-xl border border-white/10 bg-ink-900/60 p-3">
            <label className="mb-2 block text-center text-xs uppercase tracking-wide text-white/45">
              Turu kim geçti? (penaltı/uzatma galibi)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <AdvBtn label={match.homeTeam} flag={match.homeFlag} active={advances === "home"} color={r.color} onClick={() => setAdvances("home")} />
              <AdvBtn label={match.awayTeam} flag={match.awayFlag} active={advances === "away"} color={r.color} onClick={() => setAdvances("away")} />
            </div>
          </div>
        )}

        {/* Maçın adamı */}
        <div>
          <label className="mb-1 block text-xs uppercase tracking-wide text-white/40">
            Maçın adamı (gerçek)
          </label>
          <input
            type="text"
            value={motm}
            onChange={(e) => setMotm(e.target.value)}
            placeholder="Örn. Vinicius Jr."
            list={`plr-${match.id}`}
            className="w-full rounded-xl border border-white/10 bg-ink-700 px-3 py-2 text-sm outline-none transition placeholder:text-white/25 focus:border-white/30"
          />
          <datalist id={`plr-${match.id}`}>
            {playersForMatch(match.homeTeam, match.awayTeam).map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>

        <button
          onClick={saveAndDistribute}
          disabled={busy}
          className="w-full rounded-xl px-4 py-2.5 text-sm font-bold text-black transition active:scale-95 disabled:opacity-50"
          style={{ background: r.color }}
        >
          {busy ? "İşleniyor…" : existing ? "Sonucu güncelle & puanları yeniden dağıt" : "Sonucu kaydet & puanları dağıt"}
        </button>

        {msg && <p className="text-center text-xs text-wc-lime">{msg}</p>}
        {err && <p className="text-center text-xs text-wc-red">{err}</p>}

        {/* Tahminler + maçın adamı onayı */}
        <PredictionsAdmin match={match} />

        {/* Son dakikada giremeyenler için elle tahmin ekleme */}
        <ManualAddPrediction match={match} />
      </div>
    </div>
  );
}

function AdvBtn({ label, flag, active, color, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-sm font-semibold transition active:scale-95"
      style={{
        color: active ? "#000" : "rgba(255,255,255,0.85)",
        background: active ? color : "transparent",
        borderColor: active ? color : "rgba(255,255,255,0.12)",
      }}
    >
      <span className="text-base leading-none">{flag || "⚽"}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function NumBox({ value, onChange, color, label }) {
  return (
    <input
      aria-label={label}
      type="number"
      inputMode="numeric"
      min="0"
      max="99"
      value={value}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "") return onChange("");
        onChange(Math.max(0, Math.min(99, parseInt(v, 10) || 0)));
      }}
      className="h-14 w-14 rounded-xl border border-white/10 bg-ink-900 text-center font-display text-2xl text-white outline-none transition focus:border-white/40"
      style={{ caretColor: color }}
    />
  );
}

/* ---- Bu maça ait tahminler (canlı) + "maçın adamı" onayı ---- */
function PredictionsAdmin({ match }) {
  const [preds, setPreds] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "predictions"), where("matchId", "==", match.id));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.points || 0) - (a.points || 0));
      setPreds(list);
    });
    return () => unsub();
  }, [match.id]);

  async function toggleMotm(p) {
    setBusyId(p.id);
    try {
      await setMotmApproval(p.id, match.id, !p.motmApproved);
    } catch (e) {
      alert("Güncellenemedi: " + (e?.message || ""));
    } finally {
      setBusyId(null);
    }
  }

  if (preds === null) return <p className="pt-1 text-xs text-white/40">Tahminler yükleniyor…</p>;
  if (preds.length === 0)
    return <p className="border-t border-white/5 pt-3 text-xs text-white/40">Bu maça henüz tahmin yok.</p>;

  return (
    <div className="border-t border-white/5 pt-3">
      <p className="mb-2 text-xs uppercase tracking-wide text-white/40">
        Tahminler ({preds.length})
      </p>
      <div className="space-y-2">
        {preds.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-ink-900 px-3 py-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-white/90">@{p.username}</span>
                <span className="font-display text-white/70">
                  {p.homeScore}-{p.awayScore}
                </span>
                {p.wentToExtraTime && <span className="text-[10px] text-wc-amber">+UZT</span>}
              </div>
              <div className="mt-0.5 truncate text-xs text-white/45">
                Maçın adamı: {p.manOfTheMatch || "—"}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {p.points != null && (
                <span className="font-display text-sm font-bold text-wc-lime">
                  {p.points}p
                </span>
              )}
              <button
                onClick={() => toggleMotm(p)}
                disabled={busyId === p.id}
                className="rounded-lg border px-2 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-50"
                style={{
                  color: p.motmApproved ? "#A3E635" : "rgba(255,255,255,0.6)",
                  borderColor: p.motmApproved ? "#A3E63555" : "rgba(255,255,255,0.15)",
                  backgroundColor: p.motmApproved ? "#A3E63514" : "transparent",
                }}
                title="Maçın adamı tahminini doğru say / geri al"
              >
                {busyId === p.id ? "…" : p.motmApproved ? "✓ Adam onaylı" : "Adamı doğru say"}
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-white/35">
        Not: “Adamı doğru say” işaretlenince puanlar otomatik yeniden hesaplanır.
      </p>
    </div>
  );
}

/* ---- Elle tahmin ekleme (admin, son dakikada giremeyenler için) ---- */
function ManualAddPrediction({ match }) {
  const r = getRound(match.round);
  const [users, setUsers] = useState(null);
  const [open, setOpen] = useState(false);
  const [uid, setUid] = useState("");
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [et, setEt] = useState(false);
  const [advances, setAdvances] = useState("");
  const [motm, setMotm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Kullanıcıları (panel açılınca bir kez) yükle
  useEffect(() => {
    if (!open || users) return;
    getDocs(collection(db, "users")).then((snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => u.username)
        .sort((a, b) => a.username.localeCompare(b.username, "tr"));
      setUsers(list);
    });
  }, [open, users]);

  const isKnockout = match.round !== "group";
  const drawEntered = home !== "" && away !== "" && Number(home) === Number(away);
  const needsAdvancer = isKnockout && drawEntered;

  async function add() {
    setErr("");
    setMsg("");
    if (!uid) return setErr("Önce bir kullanıcı seç.");
    if (home === "" || away === "") return setErr("Skorları gir.");
    if (needsAdvancer && !advances) return setErr("Beraberlikte turu geçeni seç.");
    const u = users.find((x) => x.id === uid);
    setBusy(true);
    try {
      await addManualPrediction({
        match,
        uid: u.id,
        username: u.username,
        homeScore: home,
        awayScore: away,
        wentToExtraTime: et,
        advances: needsAdvancer ? advances : null,
        manOfTheMatch: motm,
      });
      setMsg(`@${u.username} için tahmin eklendi ✓`);
      setUid("");
      setHome("");
      setAway("");
      setEt(false);
      setAdvances("");
      setMotm("");
    } catch (e) {
      setErr("Hata: " + (e?.message || ""));
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(""), 3500);
    }
  }

  return (
    <div className="border-t border-white/5 pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-xs font-semibold uppercase tracking-wide text-white/55"
      >
        {open ? "Elle tahmin ekle ▲" : "+ Elle tahmin ekle ▼"}
      </button>

      {open && (
        <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-ink-900/60 p-3">
          <p className="text-[11px] text-white/45">
            Son dakikada giremeyen arkadaşların tahminini buradan ekle. Maç oynanmışsa
            puanlar otomatik güncellenir.
          </p>

          {users === null ? (
            <p className="text-xs text-white/40">Kullanıcılar yükleniyor…</p>
          ) : (
            <>
              <select
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white outline-none focus:border-white/30"
              >
                <option value="">Kullanıcı seç…</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    @{u.username}
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-center gap-3">
                <NumBox value={home} onChange={setHome} color={r.color} label="ev skoru" />
                <span className="font-display text-2xl text-white/40">:</span>
                <NumBox value={away} onChange={setAway} color={r.color} label="deplasman skoru" />
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={et}
                  onChange={(e) => setEt(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-ink-700 accent-wc-pink"
                />
                <span className="text-white/80">Uzatma / penaltılara gitti</span>
              </label>

              {needsAdvancer && (
                <div>
                  <label className="mb-2 block text-center text-xs uppercase tracking-wide text-white/45">
                    Turu kim geçer?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <AdvBtn label={match.homeTeam} flag={match.homeFlag} active={advances === "home"} color={r.color} onClick={() => setAdvances("home")} />
                    <AdvBtn label={match.awayTeam} flag={match.awayFlag} active={advances === "away"} color={r.color} onClick={() => setAdvances("away")} />
                  </div>
                </div>
              )}

              <input
                type="text"
                value={motm}
                onChange={(e) => setMotm(e.target.value)}
                placeholder="Maçın adamı (opsiyonel)"
                list={`plm-${match.id}`}
                className="w-full rounded-xl border border-white/10 bg-ink-700 px-3 py-2 text-sm outline-none placeholder:text-white/25 focus:border-white/30"
              />
              <datalist id={`plm-${match.id}`}>
                {playersForMatch(match.homeTeam, match.awayTeam).map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>

              <button
                onClick={add}
                disabled={busy}
                className="w-full rounded-xl px-4 py-2 text-sm font-bold text-black transition active:scale-95 disabled:opacity-50"
                style={{ background: r.color }}
              >
                {busy ? "Ekleniyor…" : "Tahmini ekle"}
              </button>

              {msg && <p className="text-center text-xs text-wc-lime">{msg}</p>}
              {err && <p className="text-center text-xs text-wc-red">{err}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ---- Herkesin toplam puanını tahminlerden yeniden hesaplar (drift onarımı) ---- */
function RecomputeButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run() {
    setBusy(true);
    setMsg("");
    try {
      const n = await recomputeAllTotals();
      setMsg(`${n} kişinin puanı yeniden hesaplandı ✓`);
    } catch (e) {
      setMsg("Hata: " + (e?.message || ""));
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(""), 3500);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={run}
        disabled={busy}
        className="rounded-xl border border-white/15 bg-ink-800 px-3 py-2 text-xs font-semibold text-white/80 transition hover:border-white/30 active:scale-95 disabled:opacity-50"
      >
        {busy ? "Hesaplanıyor…" : "🔄 Puanları yeniden hesapla"}
      </button>
      {msg && <span className="text-[11px] text-white/55">{msg}</span>}
    </div>
  );
}
