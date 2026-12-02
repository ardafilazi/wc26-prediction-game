# ⚽ WC26 Prediction Game

A World Cup 2026 score-prediction web app built for a group of friends. Players sign in with Google, predict each knockout match, and compete on a live leaderboard.

**Live:** https://wc26-beryl.vercel.app

~20 players used it across all 32 knockout matches of the tournament (Round of 32 → Final).

## Features

- **Google sign-in** with a unique username chosen on first login
- **Match predictions:** home/away score, whether the match goes to extra time, and man of the match
- **Prediction lock:** predictions close 15 minutes before kick-off (enforced in the UI and in Firestore security rules)
- **Scoring engine** with round multipliers
- **Live leaderboard** that updates in real time
- **Past matches:** real result, every player's prediction and the points they earned
- **Admin panel:** enter a result and points are distributed automatically

## Scoring

| Correct… | Points |
|---|---|
| Result (winner / who advances) | +3 |
| Exact score | +2 |
| Extra time | +1 |
| Man of the match | +1 |

Points are multiplied by the round: Round of 32 ×1 · Round of 16 ×1.5 · Quarter-final ×2 · Semi-final & 3rd place ×3 · Final ×4.

Man-of-the-match answers are matched case- and accent-insensitively (Turkish characters included), so "messi" matches "Lionel Messi". In knockout games that end level, the "result" is the team that advances.

## Tech stack

- **Next.js 14** (App Router) + **React 18**
- **Tailwind CSS**
- **Firebase Authentication** (Google) and **Cloud Firestore** (`users`, `usernames`, `matches`, `predictions`)
- **Vercel** for hosting

## Project structure

```
src/
  app/            # pages: home, leaderboard, past matches, admin
  components/     # MatchCard, Leaderboard, Navbar, LoginScreen, ...
  context/        # AuthContext (Firebase auth state)
  lib/            # scoring.js, rounds.js, admin.js, firebase.js
firestore.rules   # security rules
```

## Run locally

```bash
npm install
cp .env.local.example .env.local   # fill in your Firebase web app config
npm run dev
```

A more detailed setup guide (in Turkish) is in [README.tr.md](README.tr.md).
