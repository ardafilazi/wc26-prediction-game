"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ROUND_LIST } from "@/lib/rounds";
import LogoPlaceholder from "./LogoPlaceholder";

export default function LoginScreen() {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError("Giriş başarısız. Lütfen tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6">
      {/* arka plan renk hüzmeleri (WC26 paleti) */}
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-wc-cyan blur-[120px]" />
        <div className="absolute right-[-60px] top-1/3 h-72 w-72 rounded-full bg-wc-pink blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-wc-violet blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-sm text-center">
        <div className="mb-6 flex justify-center">
          <LogoPlaceholder size={72} />
        </div>

        <p className="font-display text-sm uppercase tracking-[0.3em] text-white/50">
          Dünya Kupası 2026
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-tight">
          Tahmin
          <br />
          <span className="bg-gradient-to-r from-wc-cyan via-wc-lime to-wc-pink bg-clip-text text-transparent">
            Turnuvası
          </span>
        </h1>
        <p className="mt-3 text-sm text-white/55">
          Arkadaşlarınla maç skorlarını tahmin et, puan topla, zirveye oyna.
        </p>

        <button
          onClick={handleLogin}
          disabled={busy}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3.5 font-semibold text-black transition active:scale-[0.98] disabled:opacity-60"
        >
          <GoogleIcon />
          {busy ? "Bağlanıyor…" : "Google ile Giriş Yap"}
        </button>
        {error && <p className="mt-3 text-sm text-wc-red">{error}</p>}

        {/* tur çarpanı önizleme şeridi */}
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {ROUND_LIST.map((r) => (
            <span
              key={r.id}
              className="rounded-full border px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-wide"
              style={{ color: r.color, borderColor: r.color + "44" }}
            >
              {r.short} {r.multiplier}x
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 1.9 14.7 1 12 1 6.5 1 2 5.5 2 11s4.5 10 10 10c5.8 0 9.6-4 9.6-9.7 0-.7-.1-1.2-.2-1.7H12z" />
    </svg>
  );
}
