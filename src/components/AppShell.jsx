"use client";

import { useAuth } from "@/context/AuthContext";
import LoginScreen from "./LoginScreen";
import UsernameModal from "./UsernameModal";
import Navbar from "./Navbar";
import LogoPlaceholder from "./LogoPlaceholder";
import { Spinner } from "./UI";

// Tüm sayfaları saran kabuk: yükleme / giriş / kullanıcı adı kapısı + header + alt menü.
export default function AppShell({ children }) {
  const { user, userDoc, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner />
      </div>
    );
  }
  if (!user) return <LoginScreen />;
  if (!userDoc?.username) return <UsernameModal />;

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-4">{children}</main>
      <Navbar />
    </div>
  );
}

function Header() {
  const { userDoc, signOutUser } = useAuth();
  return (
    <header className="glass sticky top-0 z-30 border-b border-white/10">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <LogoPlaceholder size={36} />
          <span className="font-display text-xl font-bold uppercase tracking-tight">
            WC<span className="text-wc-lime">26</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/65">@{userDoc?.username}</span>
          <button
            onClick={signOutUser}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-white/60 transition hover:bg-white/5"
          >
            Çıkış
          </button>
        </div>
      </div>
    </header>
  );
}
