import "./globals.css";
import { Oswald, Inter } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import AppShell from "@/components/AppShell";

// Display: Oswald (kondens, stadyum/forma hissi, Türkçe destekli)
// Body: Inter
const oswald = Oswald({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
  display: "swap",
});

export const metadata = {
  title: "WC26 Tahmin Turnuvası",
  description: "Dünya Kupası 2026 arkadaş grubu tahmin ligi",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "WC26 Tahmin",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr" className={`${oswald.variable} ${inter.variable}`}>
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
