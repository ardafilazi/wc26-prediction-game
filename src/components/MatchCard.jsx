"use client";

import { useEffect, useState } from "react";
import { doc, setDoc, serverTimestamp, collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { getRound } from "@/lib/rounds";
import RoundBadge from "./RoundBadge";
import { playersForMatch } from "@/lib/players";

// Tahminler maç başlayana kadar açık; tam başlama anında kilitlenir.
const LOCK_MS = 0;

// Saniyede bir güncellenen "şimdi" (canlı geri sayım için).
function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function fmtKickoff(d) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

function fmtCountdown(ms) {
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (d > 0) return `${d}g ${h}s`;
  if (h > 0) return `${h}s ${m}d`;
  return `${m}d ${ss}sn`;
}

export default function MatchCard({ match, prediction }) {
  const { user, userDoc } = useAuth();
  const now = useNow();
  const r = getRound(match.round);

  const kickoff = match.kickoff?.toDate ? match.kickoff.toDate() : new Date(match.kickoff);
  const lockAt = kickoff.getTime() - LOCK_MS;
  const locked = now >= lockAt;

  const [home, setHome] = useState(prediction?.homeScore ?? "");
  const [away, setAway] = useState(prediction?.awayScore ?? "");
  const [et, setEt] = useState(prediction?.wentToExtraTime ?? false);
  const [motm, setMotm] = useState(prediction?.manOfTheMatch ?? "");
  const [advances, setAdvances] = useState(prediction?.advances ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Eleme turunda beraberlik girilirse "kim turu geçer" seçimi zorunlu olur.
  const isKnockout = match.round !== "group";
  const drawPicked = home !== "" && away !== "" && Number(home) === Number(away);
  const needsAdvancer = isKnockout && drawPicked;

  // Dışarıdan (canlı) tahmin güncellenirse formu senkronla.
  useEffect(() => {
    if (prediction) {
      setHome(prediction.homeScore ?? "");
      setAway(prediction.awayScore ?? "");
      setEt(!!prediction.wentToExtraTime);
      setMotm(prediction.manOfTheMatch ?? "");
      setAdvances(prediction.advances ?? "");
    }
  }, [prediction]);

  async function save() {
    setError("");
    if (home === "" || away === "") {
      setError("Önce skorları girin.");
      return;
    }
    if (needsAdvancer && !advances) {
      setError("Beraberlik girdin — penaltıları kimin kazanacağını (turu kimin geçeceğini) seç.");
      return;
    }
    setSaving(true);
    try {
      // Doküman id'si {matchId}_{uid} -> her kullanıcı maç başına tek tahmin (upsert).
      await setDoc(
        doc(db, "predictions", `${match.id}_${user.uid}`),
        {
          matchId: match.id,
          uid: user.uid,
          username: userDoc.username,
          round: match.round,
          homeScore: Number(home),
          awayScore: Number(away),
          wentToExtraTime: !!et,
          advances: needsAdvancer ? advances : null,
          manOfTheMatch: motm.trim(),
          points: null, // puanı yalnız admin dağıtımı yazar
          pointsBreakdown: null,
          motmApproved: false,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      setError("Kaydedilemedi (kilit süresi geçmiş olabilir).");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="animate-fade-up overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/5"
      style={{ boxShadow: `0 14px 50px -28px ${r.color}` }}
    >
      {/* tur rengini taşıyan üst şerit */}
      <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${r.color}, transparent)` }} />

      <div className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <RoundBadge round={match.round} />
          <span className="text-xs text-white/50">{fmtKickoff(kickoff)}</span>
        </div>

        {/* Takımlar + skor girişi */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <TeamSide name={match.homeTeam} flag={match.homeFlag} />
          <div className="flex items-center gap-1.5">
            <ScoreInput value={home} onChange={setHome} disabled={locked} color={r.color} ariaLabel={`${match.homeTeam} skoru`} />
            <span className="font-display text-lg text-white/40">:</span>
            <ScoreInput value={away} onChange={setAway} disabled={locked} color={r.color} ariaLabel={`${match.awayTeam} skoru`} />
          </div>
          <TeamSide name={match.awayTeam} flag={match.awayFlag} />
        </div>

        {/* Uzatma/penaltı */}
        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={et}
            disabled={locked}
            onChange={(e) => setEt(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink-700 accent-wc-pink disabled:opacity-60"
          />
          <span className="text-white/80">Uzatma / penaltılara gider</span>
        </label>

        {/* Eleme turunda beraberlik girilince: kim turu geçer? */}
        {needsAdvancer && (
          <div className="mt-3 rounded-xl border border-white/10 bg-ink-900/60 p-3">
            <label className="mb-2 block text-xs uppercase tracking-wide text-white/45">
              Penaltılarda kim turu geçer?
            </label>
            <div className="grid grid-cols-2 gap-2">
              <AdvanceBtn
                label={match.homeTeam}
                flag={match.homeFlag}
                active={advances === "home"}
                disabled={locked}
                color={r.color}
                onClick={() => setAdvances("home")}
              />
              <AdvanceBtn
                label={match.awayTeam}
                flag={match.awayFlag}
                active={advances === "away"}
                disabled={locked}
                color={r.color}
                onClick={() => setAdvances("away")}
              />
            </div>
          </div>
        )}

        {/* Maçın adamı */}
        <div className="mt-3">
          <label className="mb-1 block text-xs uppercase tracking-wide text-white/40">
            Maçın adamı
          </label>
          <input
            type="text"
            value={motm}
            disabled={locked}
            onChange={(e) => setMotm(e.target.value)}
            placeholder="Örn. Vinicius Jr."
            list={`pl-${match.id}`}
            className="w-full rounded-xl border border-white/10 bg-ink-700 px-3 py-2 text-sm outline-none transition placeholder:text-white/25 focus:border-white/30 disabled:opacity-60"
          />
          <datalist id={`pl-${match.id}`}>
            {playersForMatch(match.homeTeam, match.awayTeam).map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>

        {/* Alt bar: kilit durumu + kaydet */}
        <div className="mt-4 flex items-center justify-between">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-wc-red">
              🔒 Tahminler kilitli
            </span>
          ) : (
            <span className="text-xs text-white/50">
              Başlamaya <b className="text-white/80">{fmtCountdown(lockAt - now)}</b>
            </span>
          )}

          {!locked && (
            <button
              onClick={save}
              disabled={saving}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-black transition active:scale-95 disabled:opacity-50"
              style={{ background: r.color }}
            >
              {saving ? "Kaydediliyor…" : saved ? "Kaydedildi ✓" : prediction ? "Güncelle" : "Tahmini kaydet"}
            </button>
          )}
        </div>

        {error && <p className="mt-2 text-xs text-wc-red">{error}</p>}
        {locked && !prediction && (
          <p className="mt-2 text-xs text-white/40">Bu maça tahmin yapmadın.</p>
        )}

        {/* Kilitlendikten sonra herkesin tahmini görünür (önce kopya çekilmesin diye) */}
        {locked && <AllPredictions match={match} color={r.color} />}
      </div>
    </div>
  );
}

function AdvanceBtn({ label, flag, active, disabled, color, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-sm font-semibold transition active:scale-95 disabled:opacity-60"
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

function ScoreInput({ value, onChange, disabled, color, ariaLabel }) {
  return (
    <input
      aria-label={ariaLabel}
      type="number"
      inputMode="numeric"
      min="0"
      max="99"
      value={value}
      disabled={disabled}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "") return onChange("");
        const n = Math.max(0, Math.min(99, parseInt(v, 10) || 0));
        onChange(n);
      }}
      className="h-12 w-12 rounded-xl border border-white/10 bg-ink-900 text-center font-display text-2xl text-white outline-none transition focus:border-white/40 disabled:opacity-70"
      style={disabled ? undefined : { caretColor: color }}
    />
  );
}

function TeamSide({ name, flag }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-2xl leading-none">{flag || "⚽"}</span>
      <span className="text-center text-sm font-semibold leading-tight text-white/90">
        {name}
      </span>
    </div>
  );
}

/* ---- Maç kilitlendikten sonra: herkesin tahmini ---- */
function AllPredictions({ match, color }) {
  const [open, setOpen] = useState(false);
  const [preds, setPreds] = useState(null);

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
    <div className="mt-3 border-t border-white/5 pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-xs font-semibold uppercase tracking-wide text-white/45"
      >
        {open ? "Herkesin tahmini ▲" : "Herkesin tahmini ▼"}
      </button>

      {open &&
        (preds === null ? (
          <p className="mt-2 text-xs text-white/40">Yükleniyor…</p>
        ) : preds.length === 0 ? (
          <p className="mt-2 text-xs text-white/40">Bu maça tahmin yapılmamış.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {preds.map((p) => (
              <li key={p.uid} className="rounded-lg bg-ink-900/40 px-2.5 py-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-white/80">@{p.username}</span>
                  <span className="font-display tabular-nums text-white/60">
                    {p.homeScore}-{p.awayScore}
                  </span>
                  {p.wentToExtraTime && <span className="text-[10px] text-wc-amber">+UZT</span>}
                  {p.points != null && (
                    <span
                      className="min-w-[2.5rem] rounded-md px-2 py-0.5 text-center font-display text-sm font-bold"
                      style={{ color, backgroundColor: color + "14" }}
                    >
                      +{p.points}
                    </span>
                  )}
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
        ))}
    </div>
  );
}
