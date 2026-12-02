/** @type {import('next').NextConfig} */
const nextConfig = {
  // Google girişini uygulamanın KENDİ adresi üzerinden çalıştırmak için proxy.
  // Tarayıcı, giriş adresini (firebaseapp.com) uygulama adresinden (vercel.app)
  // ayrı gördüğü için oturumu engelliyordu. Bu yönlendirme /__/auth/ isteklerini
  // şeffaf biçimde Firebase'e taşır -> aynı origin -> Safari & Chrome'da giriş düzelir.
  async rewrites() {
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
    if (!authDomain) return [];
    return [
      {
        source: "/__/auth/:path*",
        destination: `https://${authDomain}/__/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
