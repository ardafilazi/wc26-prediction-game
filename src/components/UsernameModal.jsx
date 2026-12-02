"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

export default function UsernameModal() {
  const { claimUsername } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    setError("");
    setBusy(true);
    try {
      await claimUsername(name);
      // Başarılıysa AuthContext userDoc.username dolar -> AppShell içeriği gösterir.
    } catch (e) {
      setError(e.message || "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-ink-900 p-6">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide">
          Kullanıcı Adın
        </h1>
        <p className="mt-1 text-sm text-white/55">
          Liderlik tablosunda bu isim görünecek. Sonra değiştirilemez.
        </p>

        <div className="mt-5">
          <div className="flex items-center rounded-2xl border border-white/10 bg-ink-700 px-3 focus-within:border-white/40">
            <span className="font-display text-white/40">@</span>
            <input
              autoFocus
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              placeholder="kullaniciadi"
              className="w-full bg-transparent px-2 py-3 outline-none placeholder:text-white/25"
            />
          </div>
          <p className="mt-2 text-xs text-white/40">
            3-20 karakter · harf, rakam ve alt çizgi (_)
          </p>
        </div>

        {error && <p className="mt-3 text-sm text-wc-red">{error}</p>}

        <button
          onClick={handleSave}
          disabled={busy || name.trim().length < 3}
          className="mt-5 w-full rounded-2xl bg-wc-lime px-5 py-3.5 font-semibold text-black transition active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? "Kaydediliyor…" : "Devam et"}
        </button>
      </div>
    </main>
  );
}
