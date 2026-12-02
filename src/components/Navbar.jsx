"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const BASE_ITEMS = [
  { href: "/", label: "Maçlar", icon: "⚽" },
  { href: "/leaderboard", label: "Sıralama", icon: "🏆" },
  { href: "/past", label: "Geçmiş", icon: "📜" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { userDoc } = useAuth();

  const items = userDoc?.isAdmin
    ? [...BASE_ITEMS, { href: "/admin", label: "Admin", icon: "⚙️" }]
    : BASE_ITEMS;

  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {items.map((it) => {
          const active = pathname === it.href;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                active ? "text-white" : "text-white/45 hover:text-white/70"
              }`}
            >
              <span className="text-lg leading-none">{it.icon}</span>
              {it.label}
              <span
                className={`mt-0.5 h-0.5 w-6 rounded-full transition ${
                  active ? "bg-wc-lime" : "bg-transparent"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
