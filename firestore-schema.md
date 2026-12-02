# Veritabanı Şeması (Firestore — NoSQL)

Firestore **belge tabanlı (NoSQL)** bir veritabanıdır; SQL tabloları yerine
**koleksiyon → doküman → alan** yapısı kullanır. Aşağıda her koleksiyonun
örnek dokümanı JSON olarak verilmiştir.

> Not: Bu projede **bileşik (composite) index gerekmez.** Tüm sorgular tek alanda
> eşitlik veya tek alanda sıralama yapar; filtre/sıralama gerektiğinde işi istemci
> tarafında JavaScript ile hallederiz. Yani Firestore’da ekstra index kurmana gerek yok.

---

## `users/{uid}`
Kullanıcı profili. Doküman id'si = Firebase Auth uid.

```json
{
  "email": "ahmet@gmail.com",
  "photoURL": "https://lh3.googleusercontent.com/...",
  "username": "ahmet23",          // ilk girişte null; kullanıcı adı seçilince dolar
  "totalPoints": 42.5,            // denormalize toplam puan (admin dağıtımı yazar)
  "isAdmin": false,               // true yapılırsa admin paneline erişir
  "createdAt": "<serverTimestamp>"
}
```

## `usernames/{kucukharfli_ad}`
Kullanıcı adı **benzersizlik kilidi**. Doküman id'si = küçük harfe çevrilmiş ad
(ör. `"ahmet23"`). Aynı id ikinci kez yazılamayacağı için adın tekliği garanti olur.

```json
{ "uid": "abc123..." }
```

## `matches/{matchId}`
Bir maç. `result` alanı yalnız maç oynanınca (admin sonucu girince) eklenir.

```json
{
  "homeTeam": "Türkiye",
  "awayTeam": "Brezilya",
  "homeFlag": "🇹🇷",
  "awayFlag": "🇧🇷",
  "round": "r16",                 // group | r32 | r16 | qf | sf | final
  "kickoff": "<Timestamp>",       // başlama vakti (kilit bundan 15 dk önce)
  "status": "upcoming",           // upcoming | finished
  "createdAt": "<Timestamp>",

  "result": {                     // yalnız oynanınca
    "homeScore": 1,
    "awayScore": 2,
    "wentToExtraTime": true,
    "manOfTheMatch": "Kubo"
  }
}
```

## `predictions/{matchId}_{uid}`
Bir kullanıcının bir maça tahmini. Doküman id'si `{matchId}_{uid}` olduğundan
her kullanıcı her maç için **tek** tahmin tutar (yeni kayıt eskisini günceller).

```json
{
  "matchId": "m4",
  "uid": "abc123...",
  "username": "ahmet23",
  "round": "r16",
  "homeScore": 2,
  "awayScore": 1,
  "wentToExtraTime": false,
  "manOfTheMatch": "Vinicius",
  "points": null,                 // admin dağıtana kadar null
  "pointsBreakdown": null,        // dağıtımda dolar (aşağıda)
  "motmApproved": false,          // admin "maçın adamı doğru" derse true
  "updatedAt": "<serverTimestamp>"
}
```

Puan dağıtıldıktan sonra `points` ve `pointsBreakdown` dolar:

```json
{
  "points": 9,                    // (3 taraf +2 skor +1 uzatma +1 adam) * 1.5 tur çarpanı = 10.5 ...
  "pointsBreakdown": {
    "outcome": 3,
    "exactScore": 2,
    "extraTime": 1,
    "motm": 1,
    "base": 7,
    "multiplier": 1.5
  }
}
```

---

## Puanlama Özeti
| Kazanım | Puan |
|---|---|
| Tarafı/kazananı bilmek | +3 |
| Skoru birebir bilmek | +2 |
| Uzatma/penaltı tahmini | +1 |
| Maçın adamı (metin eşleşmesi veya admin onayı) | +1 |

**Tur çarpanları** (toplam puanı çarpar): Son 32 → 1x · Son 16 → 1.5x ·
Çeyrek Final → 2x · Yarı Final → 3x · Final → 4x.
