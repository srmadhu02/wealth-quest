# Wealth Quest

Wealth Quest is a gamified, RPG-style personal finance app designed for the Indian market. It transforms financial habits into an engaging adventure where users create an avatar guide, set tangible savings and investment goals, complete real-world quests, and level up through a visual skill-tree journey map. At the heart of the app is an AI-powered avatar (using Google Gemini) that provides personalized, in-character financial advice based on your actual spending data and progress.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend/Database:** Firebase (Auth, Firestore)
- **AI Integration:** Google Gemini API (Flash/Flash-Lite models)

## Core Features

- **Onboarding:** A streamlined start featuring a 6-class avatar picker (Wizard, Guardian, Ranger, Rogue, Mystic, Merchant) and an optional first goal with structured investment-category detection.
- **Authentication:** Anonymous-by-default for a frictionless start. Includes an optional "Sign in with Google" feature that safely links accounts so progress carries over. A destructive "start fresh" reset is available but requires explicit confirmation.
- **Dashboard:** Features your avatar portrait (with dynamic mood), a daily streak tracker, an XP/level bar, AI-generated weekly insights based on your spending, and a spend ledger.
- **Goals:** Set goals across 7 investment categories (stocks, bonds, mutual funds, ETFs, real estate, commodities, cash equivalents). Supports monthly or lump-sum options, robust validation against invalid/zero-amount goals, milestone progress tracking, and celebratory goal-completion handling.
- **Quests:** Dynamic, AI-generated quests tailored to your real spending data. Includes a robust 16-quest fallback pool if the Gemini API is rate-limited or unavailable.
- **Skill Tree:** A visual, zone-based journey map that unlocks dynamically based on the player's level.
- **Avatar Chat:** A Gemini-powered conversational guide that stays in character. Includes graceful rate-limit handling with in-character canned replies and a local keyword-matched knowledge base.
- **Celebration Animations:** Engaging visual flair for level-ups, zone unlocks, and goal completions.

## Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <your-repo-url>
   cd wealth-quest
   npm install
   ```

2. **Configure Firebase:**
   - Create a project in the [Firebase Console](https://console.firebase.google.com/).
   - Upgrade to the Spark (free) tier or Blaze tier (if needed for heavy usage).
   - In **Authentication**, enable the **Anonymous** and **Google** sign-in providers.
   - Create a **Firestore** database and set basic security rules (test mode is fine for local dev).

3. **Set up Environment Variables:**
   Create a `.env` file in the root directory based on `.env.example` and populate it with your Firebase config and Gemini API key:
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```

4. **Run the local development server:**
   ```bash
   npm run dev
   ```

## Project Structure

- `src/pages/` - Top-level route components (Dashboard, Onboarding, AvatarChat, Quests, Goals, SkillTree).
- `src/components/` - Reusable UI elements (NavBar, XPBar, Modals, Goal/Quest cards).
- `src/lib/` - Core logic, services, and API integrations (Firebase setup, Gemini prompts, userService, questService, goalService).
- `src/data/` - Static JSON data and configuration (e.g., fallback knowledge base, mock transaction seeds).

## Known Limitations & Notes

- **Gemini Rate Limits:** The free tier of the Google Gemini API has strict rate limits that reset at midnight Pacific Time. If hit, the app gracefully falls back to local data and canned in-character responses.
- **Anonymous Auth:** Data created in the default anonymous session is device-local. It will be lost if the browser data is cleared or if opened on a different device unless the account is explicitly linked to Google.

## Deployment

Wealth Quest can be easily deployed for free on platforms like **Vercel** or **Netlify**. Simply connect your Git repository, set the build command to `npm run build`, the publish directory to `dist`, and copy over your `.env` variables into the platform's environment settings.
