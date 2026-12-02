"use client";

import { getRound } from "@/lib/rounds";

// Turun rengini ve çarpanını gösteren rozet. Renk veriden geldiği için inline style.
export default function RoundBadge({ round }) {
  const r = getRound(round);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-wider"
      style={{
        color: r.color,
        borderColor: r.color + "55",
        backgroundColor: r.color + "14",
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: r.color, boxShadow: `0 0 8px ${r.color}` }}
      />
      {r.label} · {r.multiplier}x
    </span>
  );
}
