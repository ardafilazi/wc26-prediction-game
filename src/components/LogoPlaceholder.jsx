"use client";

import { useState } from "react";

// FIFA World Cup 2026 logosu.
// Kendi logonu `public/wc26-logo.svg` olarak kaydet — otomatik görünür.
// Dosya yoksa aşağıdaki "WC26" yer tutucu gösterilir (uygulama yine çalışır).
export default function LogoPlaceholder({ size = 36 }) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/wc26-logo.svg"
        alt="WC26"
        onError={() => setFailed(true)}
        className="object-contain"
        style={{ height: size, width: "auto" }}
      />
    );
  }

  return (
    <div
      className="grid place-items-center rounded-lg border border-dashed border-white/25 bg-ink-800 text-center"
      style={{ width: size, height: size }}
      title="public/wc26-logo.svg ekleyin"
    >
      <span className="font-display text-[8px] font-bold uppercase leading-none tracking-tight text-white/40">
        WC26
        <br />
        LOGO
      </span>
    </div>
  );
}
