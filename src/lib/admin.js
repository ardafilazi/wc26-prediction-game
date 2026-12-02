// Admin işlemleri: bir maçın sonucunu işleyip puanları dağıtır.
// Küçük arkadaş grubu için istemci tarafında çalışır; güvenlik kuralları
// "matches" ve "predictions.points" yazımını yalnız admin'e açar.
import {
  collection, doc, getDoc, getDocs, query, where, writeBatch, updateDoc, setDoc, serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { calculatePoints } from "./scoring";

/**
 * Bir maça ait tüm tahminlerin puanını hesaplar, maçı "finished" yapar ve
 * etkilenen kullanıcıların toplam puanını SIFIRDAN yeniden hesaplar.
 * Tekrar tekrar çalıştırmaya dayanıklıdır (idempotent).
 */
export async function distributePointsForMatch(matchId) {
  const matchRef = doc(db, "matches", matchId);
  const matchSnap = await getDoc(matchRef);
  if (!matchSnap.exists()) throw new Error("Maç bulunamadı.");

  const match = matchSnap.data();
  if (!match.result) throw new Error("Önce maç sonucunu girin.");

  // 1) Bu maça ait tahminleri çek
  const predsSnap = await getDocs(
    query(collection(db, "predictions"), where("matchId", "==", matchId))
  );

  const batch = writeBatch(db);
  const affectedUids = new Set();

  predsSnap.forEach((d) => {
    const p = d.data();
    const { total, base, multiplier, breakdown } = calculatePoints({
      prediction: p,
      result: match.result,
      round: match.round,
      motmApproved: !!p.motmApproved,
    });
    batch.update(d.ref, {
      points: total,
      pointsBreakdown: { ...breakdown, base, multiplier },
    });
    affectedUids.add(p.uid);
  });

  // Maçı oynanmış olarak işaretle
  batch.update(matchRef, { status: "finished" });
  await batch.commit();

  // 2) TÜM kullanıcıların toplamını tahminlerden sıfırdan hesapla.
  // (Sadece "etkilenen" kişileri güncellemek yarış/kayma yaratıyordu; artık herkes tek seferde.)
  await recomputeAllTotals();

  return { scored: predsSnap.size, users: affectedUids.size };
}

/**
 * Her kullanıcının toplam puanını, TÜM tahminlerinden sıfırdan yeniden hesaplar.
 * Kaynak: predictions.points. Tekrarlanabilir (idempotent) — istediğin kadar çalıştır.
 * Toplamı bozulmuş biri olursa bu, tek seferde herkesi düzeltir.
 */
export async function recomputeAllTotals() {
  // Tüm tahminleri çek, kullanıcı başına puanı topla
  const predsSnap = await getDocs(collection(db, "predictions"));
  const totals = {};
  predsSnap.forEach((d) => {
    const p = d.data();
    totals[p.uid] = (totals[p.uid] || 0) + (p.points || 0);
  });

  // Tüm kullanıcılara yaz (puanı olmayan kişi 0 olsun)
  const usersSnap = await getDocs(collection(db, "users"));
  const batch = writeBatch(db);
  usersSnap.forEach((u) => {
    batch.update(u.ref, { totalPoints: totals[u.id] || 0 });
  });
  await batch.commit();

  return usersSnap.size;
}

// Bir tahmindeki "maçın adamı" onayını değiştirir ve maçı yeniden hesaplar.
export async function setMotmApproval(predictionId, matchId, approved) {
  await updateDoc(doc(db, "predictions", predictionId), { motmApproved: approved });
  await distributePointsForMatch(matchId);
}

/**
 * Admin'in bir kullanıcı adına ELLE tahmin eklemesi/düzeltmesi.
 * Son dakikada giremeyen arkadaşların tahminini admin girer.
 * Maç zaten oynanmışsa (status === "finished") puanlar otomatik yeniden hesaplanır.
 */
export async function addManualPrediction({
  match, uid, username,
  homeScore, awayScore, wentToExtraTime, advances, manOfTheMatch,
}) {
  const predId = `${match.id}_${uid}`;
  await setDoc(doc(db, "predictions", predId), {
    matchId: match.id,
    uid,
    username,
    round: match.round,
    homeScore: Number(homeScore),
    awayScore: Number(awayScore),
    wentToExtraTime: !!wentToExtraTime,
    advances: advances ?? null,
    manOfTheMatch: (manOfTheMatch || "").trim(),
    points: null,
    pointsBreakdown: null,
    motmApproved: false,
    updatedAt: serverTimestamp(),
  });

  // Maç bitmişse yeni tahmin de hemen puanlansın.
  if (match.status === "finished") {
    await distributePointsForMatch(match.id);
  }
}
