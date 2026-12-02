// Saf puanlama mantığı (Firestore'dan bağımsız, test edilebilir).
import { ROUND_MULTIPLIERS } from "./rounds";

// İsimleri karşılaştırma için normalize eder (Türkçe + aksan duyarsız).
export function normalizeName(str) {
  if (!str) return "";
  return str
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // aksan işaretlerini kaldır
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ç/g, "c")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Maçın adamı eşleşmesi: tam eşleşme YA DA soyad-içeren eşleşme.
export function namesMatch(a, b) {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  // "Messi" girişi "Lionel Messi" ile eşleşsin diye (her ikisi >= 3 harf)
  if (x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x))) return true;
  return false;
}

// Bir skordan "sonuç anahtarı" üretir.
//  • Grup maçı: "home" | "away" | "draw"
//  • Eleme turu: beraberlikte turu KİM GEÇTİYSE o ("home" | "away").
//    Yani penaltıları/uzatmayı kim kazandıysa. advances = "home" | "away" | null.
// Böylece "2-2 bitti ama İspanya turu geçti" tahmini doğru puanlanır.
export function outcomeKey(homeScore, awayScore, advances, round = "group") {
  const h = Number(homeScore);
  const a = Number(awayScore);
  if (h > a) return "home";
  if (a > h) return "away";
  // Beraberlik:
  if (round === "group") return "draw";
  return advances || null; // eleme turunda beraberlik -> turu geçen taraf
}

/**
 * Tek bir tahmin için puanı hesaplar.
 * @param prediction { homeScore, awayScore, wentToExtraTime, manOfTheMatch }
 * @param result     { homeScore, awayScore, wentToExtraTime, manOfTheMatch }
 * @param round      "group" | "r32" | "r16" | "qf" | "sf" | "final"
 * @param motmApproved admin "maçın adamı doğru" onayı verdiyse true
 * @returns { total, base, multiplier, breakdown }
 */
export function calculatePoints({ prediction, result, round = "group", motmApproved = false }) {
  const multiplier = ROUND_MULTIPLIERS[round] ?? 1;
  const breakdown = { outcome: 0, exactScore: 0, extraTime: 0, motm: 0 };

  if (!result || prediction?.homeScore == null || prediction?.awayScore == null) {
    return { total: 0, base: 0, multiplier, breakdown };
  }

  const ph = Number(prediction.homeScore);
  const pa = Number(prediction.awayScore);
  const rh = Number(result.homeScore);
  const ra = Number(result.awayScore);

  // 1) Tarafı / turu geçeni doğru bilmek -> +3
  // Eleme turunda beraberlikte "kim geçti" (advances) bilgisi dikkate alınır.
  const pk = outcomeKey(ph, pa, prediction.advances, round);
  const rk = outcomeKey(rh, ra, result.advances, round);
  if (pk && rk && pk === rk) breakdown.outcome = 3;

  // 2) Skoru birebir bilmek -> +2 (kazananı bilmenin ÜSTÜNE eklenir)
  if (ph === rh && pa === ra) breakdown.exactScore = 2;

  // 3) Uzatma/penaltı tahmini -> +1
  // NOT: Burada "tahmin == gerçek" mantığı var (Hayır deyip Hayır çıkarsa da +1).
  // İstersen sadece gerçekten uzatmaya GİDENLERDE puan vermek için şu satırı kullan:
  //   if (result.wentToExtraTime && prediction.wentToExtraTime) breakdown.extraTime = 1;
  if (Boolean(prediction.wentToExtraTime) === Boolean(result.wentToExtraTime)) {
    breakdown.extraTime = 1;
  }

  // 4) Maçın adamı -> +1 (otomatik metin eşleşmesi veya admin onayı)
  if (motmApproved || namesMatch(prediction.manOfTheMatch, result.manOfTheMatch)) {
    breakdown.motm = 1;
  }

  const base = breakdown.outcome + breakdown.exactScore + breakdown.extraTime + breakdown.motm;
  // Tur çarpanı tüm temel puana uygulanır; 1.5x için ondalığı koru.
  const total = Math.round(base * multiplier * 100) / 100;

  return { total, base, multiplier, breakdown };
}
