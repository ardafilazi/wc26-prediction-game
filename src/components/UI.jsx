"use client";

// Sayfalar arası paylaşılan küçük UI parçaları.

export function PageTitle({ title, subtitle }) {
  return (
    <div className="mb-1">
      <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
        {title}
      </h1>
      {subtitle && <p className="mt-0.5 text-sm text-white/50">{subtitle}</p>}
    </div>
  );
}

export function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-ink-900 px-5 py-10 text-center text-sm text-white/45">
      {text}
    </div>
  );
}

export function Spinner({ label = "Yükleniyor…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-white/50">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white/70" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/5">
      <div className="h-1 w-full bg-white/10" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-24 rounded bg-white/10" />
        <div className="h-12 w-full rounded bg-white/5" />
        <div className="h-9 w-full rounded bg-white/5" />
      </div>
    </div>
  );
}
