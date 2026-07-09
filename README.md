# Wealth Quest — starter scaffold

RPG-style saving/investing app with an AI avatar guide. Built for IDBI Innovate 2026.

## What's already built (Week 1, Days 1-3)
- React + Vite + Tailwind project, fully configured
- Routing between the 6 core screens: Onboarding, Dashboard, Avatar Chat, Quest Board, Goal Tracker, Skill Tree
- RPG visual theme (indigo/gold palette, Cinzel + Inter fonts, parchment "quest scroll" cards, glowing XP bar)
- Firebase config file, ready to connect (Auth + Firestore)
- Gemini API helper for the avatar chat (free tier, no billing needed)
- Mock transaction data generator (90 realistic entries)

Everything currently runs on mock/placeholder data — see `TODO` comments in each file for what
gets wired to real Firebase data in later days of the plan.

## Setup (takes ~10 minutes)

1. **Install dependencies**
   ```
   npm install
   ```

2. **Create a free Firebase project**
   - Go to https://console.firebase.google.com → Add project (no credit card needed)
   - Enable Authentication → Email/Password
   - Enable Firestore Database → start in test mode
   - Project settings → your web app → copy the config values

3. **Get a free Gemini API key**
   - Go to https://aistudio.google.com/apikey
   - Create a key — do NOT enable billing, so you stay on the free tier

4. **Set up environment variables**
   ```
   cp .env.example .env
   ```
   Fill in your Firebase and Gemini values in `.env`

5. **Generate mock transaction data**
   ```
   npm run seed:mock-data
   ```
   This creates `src/data/mockTransactions.json` with 90 realistic transactions.

6. **Run the app**
   ```
   npm run dev
   ```

## Deploying (free)
- Push to GitHub
- Connect the repo to Vercel or Netlify (free tier) — both auto-detect Vite projects
- Add the same environment variables from your `.env` in the hosting dashboard's environment settings

## Next steps (per the build plan)
- Day 4: Wire Onboarding + real Firebase Auth signup
- Day 6: Connect Goal Tracker to Firestore
- Day 9: Build the real XP/level engine
- Day 10: Build the real quest engine
- Day 16-17: Feed real user context (goals, transactions, streak) into the Gemini avatar prompt
