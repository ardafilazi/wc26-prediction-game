// Demo amaçlı örnek maçlar. Admin panelindeki "Örnek maçları yükle" butonu çağırır.
// Gerçek kullanımda maçları admin panelinden / Firestore konsolundan ekleyebilirsin.
import { collection, doc, getDocs, writeBatch, Timestamp } from "firebase/firestore";
import { db } from "./firebase";

export async function seedMatches() {
  const now = Date.now();
  const H = 60 * 60 * 1000;
  const D = 24 * H;

  const data = [
    // Kilide 10 dk kala -> kilit durumunu görmek için (zaten kilitli görünür)
    { id: "m1", homeTeam: "Türkiye", awayTeam: "Brezilya", homeFlag: "🇹🇷", awayFlag: "🇧🇷", round: "group", kickoff: new Date(now - 10 * 60 * 1000 + 15 * 60 * 1000) },
    { id: "m2", homeTeam: "Arjantin", awayTeam: "Fransa", homeFlag: "🇦🇷", awayFlag: "🇫🇷", round: "group", kickoff: new Date(now + 2 * H) },
    { id: "m3", homeTeam: "İspanya", awayTeam: "Portekiz", homeFlag: "🇪🇸", awayFlag: "🇵🇹", round: "r32", kickoff: new Date(now + 6 * H) },
    { id: "m4", homeTeam: "İngiltere", awayTeam: "Hollanda", homeFlag: "🏴", awayFlag: "🇳🇱", round: "r16", kickoff: new Date(now + 1 * D) },
    { id: "m5", homeTeam: "Belçika", awayTeam: "Hırvatistan", homeFlag: "🇧🇪", awayFlag: "🇭🇷", round: "qf", kickoff: new Date(now + 2 * D) },
    { id: "m6", homeTeam: "Almanya", awayTeam: "İtalya", homeFlag: "🇩🇪", awayFlag: "🇮🇹", round: "sf", kickoff: new Date(now + 3 * D) },
    // Oynanmış örnek (Geçmiş sayfasında görünür)
    {
      id: "m0", homeTeam: "Fas", awayTeam: "Japonya", homeFlag: "🇲🇦", awayFlag: "🇯🇵",
      round: "r16", kickoff: new Date(now - 2 * D), status: "finished",
      result: { homeScore: 1, awayScore: 2, wentToExtraTime: true, manOfTheMatch: "Kubo" },
    },
  ];

  const batch = writeBatch(db);
  data.forEach((m) => {
    const { id, kickoff, status, ...rest } = m;
    batch.set(doc(db, "matches", id), {
      ...rest,
      status: status || "upcoming",
      kickoff: Timestamp.fromDate(kickoff),
      createdAt: Timestamp.now(),
    });
  });
  await batch.commit();
  return data.length;
}

// Son 32 (Round of 32) fikstürü — admin panelindeki "Son 32 maçlarını yükle" çağırır.
// Tarihler Türkiye saatine göredir; seed tarayıcıda çalıştığı için yerel saat dilimi kullanılır.
// ÖNEMLİ: Zaten kayıtlı maçların ÜZERİNE YAZMAZ (girdiğin sonuçlar korunur).
export async function seedR32() {
  const fixtures = [
    { id: "r32_01", homeTeam: "Güney Afrika", awayTeam: "Kanada",      homeFlag: "🇿🇦", awayFlag: "🇨🇦", date: [2026, 5, 28, 22, 0] },
    { id: "r32_02", homeTeam: "Brezilya",     awayTeam: "Japonya",     homeFlag: "🇧🇷", awayFlag: "🇯🇵", date: [2026, 5, 29, 20, 0] },
    { id: "r32_03", homeTeam: "Almanya",      awayTeam: "Paraguay",    homeFlag: "🇩🇪", awayFlag: "🇵🇾", date: [2026, 5, 29, 23, 30] },
    { id: "r32_04", homeTeam: "Hollanda",     awayTeam: "Fas",         homeFlag: "🇳🇱", awayFlag: "🇲🇦", date: [2026, 5, 30, 4, 0] },
    { id: "r32_05", homeTeam: "Fildişi Sahili", awayTeam: "Norveç",    homeFlag: "🇨🇮", awayFlag: "🇳🇴", date: [2026, 5, 30, 20, 0] },
    { id: "r32_06", homeTeam: "Fransa",       awayTeam: "İsveç",       homeFlag: "🇫🇷", awayFlag: "🇸🇪", date: [2026, 6, 1, 0, 0] },
    { id: "r32_07", homeTeam: "Meksika",      awayTeam: "Ekvador",     homeFlag: "🇲🇽", awayFlag: "🇪🇨", date: [2026, 6, 1, 4, 0] },
    { id: "r32_08", homeTeam: "İngiltere",    awayTeam: "DR Kongo",    homeFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", awayFlag: "🇨🇩", date: [2026, 6, 1, 19, 0] },
    { id: "r32_09", homeTeam: "Belçika",      awayTeam: "Senegal",     homeFlag: "🇧🇪", awayFlag: "🇸🇳", date: [2026, 6, 1, 23, 0] },
    { id: "r32_10", homeTeam: "ABD",          awayTeam: "Bosna-Hersek", homeFlag: "🇺🇸", awayFlag: "🇧🇦", date: [2026, 6, 2, 3, 0] },
    { id: "r32_11", homeTeam: "İspanya",      awayTeam: "Avusturya",   homeFlag: "🇪🇸", awayFlag: "🇦🇹", date: [2026, 6, 2, 22, 0] },
    { id: "r32_12", homeTeam: "Portekiz",     awayTeam: "Hırvatistan", homeFlag: "🇵🇹", awayFlag: "🇭🇷", date: [2026, 6, 3, 2, 0] },
    { id: "r32_13", homeTeam: "İsviçre",      awayTeam: "Cezayir",     homeFlag: "🇨🇭", awayFlag: "🇩🇿", date: [2026, 6, 3, 6, 0] },
    { id: "r32_14", homeTeam: "Avustralya",   awayTeam: "Mısır",       homeFlag: "🇦🇺", awayFlag: "🇪🇬", date: [2026, 6, 3, 21, 0] },
    { id: "r32_15", homeTeam: "Arjantin",     awayTeam: "Yeşil Burun Adaları", homeFlag: "🇦🇷", awayFlag: "🇨🇻", date: [2026, 6, 4, 1, 0] },
    { id: "r32_16", homeTeam: "Kolombiya",    awayTeam: "Gana",        homeFlag: "🇨🇴", awayFlag: "🇬🇭", date: [2026, 6, 4, 4, 30] },
  ];

  // Var olan maç id'lerini çek; zaten kayıtlı olanları atla (sonuçları ezmemek için).
  const existing = await getDocs(collection(db, "matches"));
  const have = new Set(existing.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let added = 0;
  fixtures.forEach((f) => {
    if (have.has(f.id)) return; // zaten var -> dokunma
    const [y, mo, d, h, mi] = f.date;
    batch.set(doc(db, "matches", f.id), {
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeFlag: f.homeFlag,
      awayFlag: f.awayFlag,
      round: "r32",
      kickoff: Timestamp.fromDate(new Date(y, mo, d, h, mi)),
      status: "upcoming",
      createdAt: Timestamp.now(),
    });
    added += 1;
  });
  await batch.commit();
  return added;
}

// Son 16 (Round of 16) fikstürü — admin panelindeki "Son 16 maçlarını yükle" çağırır.
// Tarihler Türkiye saatine göredir. Var olan maçların ÜZERİNE YAZMAZ.
export async function seedR16() {
  const fixtures = [
    { id: "r16_01", homeTeam: "Kanada",   awayTeam: "Fas",       homeFlag: "🇨🇦", awayFlag: "🇲🇦", date: [2026, 6, 4, 20, 0] },
    { id: "r16_02", homeTeam: "Paraguay", awayTeam: "Fransa",    homeFlag: "🇵🇾", awayFlag: "🇫🇷", date: [2026, 6, 5, 0, 0] },
    { id: "r16_03", homeTeam: "Brezilya", awayTeam: "Norveç",    homeFlag: "🇧🇷", awayFlag: "🇳🇴", date: [2026, 6, 5, 23, 0] },
    { id: "r16_04", homeTeam: "Meksika",  awayTeam: "İngiltere", homeFlag: "🇲🇽", awayFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", date: [2026, 6, 6, 3, 0] },
    { id: "r16_05", homeTeam: "Portekiz", awayTeam: "İspanya",   homeFlag: "🇵🇹", awayFlag: "🇪🇸", date: [2026, 6, 6, 22, 0] },
    { id: "r16_06", homeTeam: "ABD",      awayTeam: "Belçika",   homeFlag: "🇺🇸", awayFlag: "🇧🇪", date: [2026, 6, 7, 3, 0] },
    { id: "r16_07", homeTeam: "Arjantin", awayTeam: "Mısır",     homeFlag: "🇦🇷", awayFlag: "🇪🇬", date: [2026, 6, 7, 19, 0] },
    { id: "r16_08", homeTeam: "İsviçre",  awayTeam: "Kolombiya", homeFlag: "🇨🇭", awayFlag: "🇨🇴", date: [2026, 6, 7, 23, 0] },
  ];

  const existing = await getDocs(collection(db, "matches"));
  const have = new Set(existing.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let added = 0;
  fixtures.forEach((f) => {
    if (have.has(f.id)) return;
    const [y, mo, d, h, mi] = f.date;
    batch.set(doc(db, "matches", f.id), {
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeFlag: f.homeFlag,
      awayFlag: f.awayFlag,
      round: "r16",
      kickoff: Timestamp.fromDate(new Date(y, mo, d, h, mi)),
      status: "upcoming",
      createdAt: Timestamp.now(),
    });
    added += 1;
  });
  await batch.commit();
  return added;
}

// Çeyrek Final (Quarter-final) fikstürü — admin panelindeki "Çeyrek Final maçlarını yükle" çağırır.
// Tarihler Türkiye saatine göredir. Var olan maçların ÜZERİNE YAZMAZ.
export async function seedQF() {
  const fixtures = [
    { id: "qf_01", homeTeam: "Fransa",   awayTeam: "Fas",       homeFlag: "🇫🇷", awayFlag: "🇲🇦", date: [2026, 6, 9, 23, 0] },
    { id: "qf_02", homeTeam: "İspanya",  awayTeam: "Belçika",   homeFlag: "🇪🇸", awayFlag: "🇧🇪", date: [2026, 6, 10, 22, 0] },
    { id: "qf_03", homeTeam: "Norveç",   awayTeam: "İngiltere", homeFlag: "🇳🇴", awayFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", date: [2026, 6, 12, 0, 0] },
    { id: "qf_04", homeTeam: "Arjantin", awayTeam: "İsviçre",   homeFlag: "🇦🇷", awayFlag: "🇨🇭", date: [2026, 6, 12, 4, 0] },
  ];

  const existing = await getDocs(collection(db, "matches"));
  const have = new Set(existing.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let added = 0;
  fixtures.forEach((f) => {
    if (have.has(f.id)) return;
    const [y, mo, d, h, mi] = f.date;
    batch.set(doc(db, "matches", f.id), {
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeFlag: f.homeFlag,
      awayFlag: f.awayFlag,
      round: "qf",
      kickoff: Timestamp.fromDate(new Date(y, mo, d, h, mi)),
      status: "upcoming",
      createdAt: Timestamp.now(),
    });
    added += 1;
  });
  await batch.commit();
  return added;
}

// Yarı Final (Semi-final) fikstürü — admin panelindeki "Yarı Final maçlarını yükle" çağırır.
// Tarihler Türkiye saatine göredir. Var olan maçların ÜZERİNE YAZMAZ.
export async function seedSF() {
  const fixtures = [
    { id: "sf_01", homeTeam: "Fransa",    awayTeam: "İspanya",  homeFlag: "🇫🇷", awayFlag: "🇪🇸", date: [2026, 6, 14, 23, 0] },
    { id: "sf_02", homeTeam: "İngiltere", awayTeam: "Arjantin", homeFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", awayFlag: "🇦🇷", date: [2026, 6, 15, 23, 0] },
  ];

  const existing = await getDocs(collection(db, "matches"));
  const have = new Set(existing.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let added = 0;
  fixtures.forEach((f) => {
    if (have.has(f.id)) return;
    const [y, mo, d, h, mi] = f.date;
    batch.set(doc(db, "matches", f.id), {
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeFlag: f.homeFlag,
      awayFlag: f.awayFlag,
      round: "sf",
      kickoff: Timestamp.fromDate(new Date(y, mo, d, h, mi)),
      status: "upcoming",
      createdAt: Timestamp.now(),
    });
    added += 1;
  });
  await batch.commit();
  return added;
}

// Final haftası: Üçüncülük maçı (3x) + Final (4x).
// Admin panelindeki "Final maçlarını yükle" çağırır. Var olan maçların ÜZERİNE YAZMAZ.
export async function seedFinal() {
  const fixtures = [
    { id: "third_01", homeTeam: "Fransa",  awayTeam: "İngiltere", homeFlag: "🇫🇷", awayFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", round: "third", date: [2026, 6, 19, 0, 0] },
    { id: "final_01", homeTeam: "İspanya", awayTeam: "Arjantin",  homeFlag: "🇪🇸", awayFlag: "🇦🇷", round: "final", date: [2026, 6, 19, 22, 0] },
  ];

  const existing = await getDocs(collection(db, "matches"));
  const have = new Set(existing.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let added = 0;
  fixtures.forEach((f) => {
    if (have.has(f.id)) return;
    const [y, mo, d, h, mi] = f.date;
    batch.set(doc(db, "matches", f.id), {
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeFlag: f.homeFlag,
      awayFlag: f.awayFlag,
      round: f.round,
      kickoff: Timestamp.fromDate(new Date(y, mo, d, h, mi)),
      status: "upcoming",
      createdAt: Timestamp.now(),
    });
    added += 1;
  });
  await batch.commit();
  return added;
}
