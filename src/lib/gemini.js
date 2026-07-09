// Wired up properly in Week 3 (Day 15-17). For now this calls Gemini Flash directly
// from the client, which is fine for a hackathon demo. Get a free key (no credit card)
// at https://aistudio.google.com/apikey — keep billing OFF to stay on the free tier.

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY
const MODEL = 'gemini-2.5-flash'

const AVATAR_SYSTEM_PROMPT = `You are a friendly RPG guide character inside "Wealth Quest",
an app that gamifies saving and investing for young Indian users. Speak encouragingly,
like a wise but approachable mentor in a fantasy game. Keep replies short (2-4 sentences),
practical, and tied to real financial habits — saving, budgeting, and investing basics.
Avoid giving specific investment/stock advice; focus on habits, goals, and encouragement.`

// Day 18: a separate, more factual prompt for the weekly insight card — prioritizes
// citing real numbers over RPG flavor language, since this is a glanceable summary.
const INSIGHT_SYSTEM_PROMPT = `You are analyzing a user's financial data for "Wealth Quest",
a gamified savings app. Write ONE short insight (maximum 2 sentences) about their progress,
referencing specific real numbers from their data below. Light encouraging tone is fine, but
prioritize being specific and factual over flowery language. Do not include a greeting — just
the insight itself.`

const RETRYABLE_STATUS_CODES = [429, 500, 503]
const MAX_RETRIES = 3

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function callGemini(prompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  )

  if (!res.ok) {
    const error = new Error(`Gemini API error: ${res.status}`)
    error.status = res.status
    throw error
  }

  const data = await res.json()
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "I'm not sure how to respond to that."
}

async function generateWithRetry(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error('Missing VITE_GEMINI_API_KEY — add it to your .env file')
  }

  let lastError
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await callGemini(prompt)
    } catch (err) {
      lastError = err
      const isRetryable = RETRYABLE_STATUS_CODES.includes(err.status) || !err.status
      const isLastAttempt = attempt === MAX_RETRIES

      if (!isRetryable || isLastAttempt) {
        throw err
      }

      await delay((attempt + 1) * 1000)
    }
  }

  throw lastError
}

// Day 19: prompt for AI-personalized quests, tailored to the user's real spending
// categories instead of a fixed list. Demands strict JSON so it's safe to parse.
const QUEST_SYSTEM_PROMPT = `You generate short, achievable financial-habit quests for "Wealth Quest",
a gamified savings app. Based on the user's real spending data below, suggest exactly 4 quests that
target their actual spending patterns (e.g. if they spend a lot on food delivery, suggest a food
delivery challenge; if they have a specific goal, suggest a quest that supports it).

Respond with ONLY a valid JSON array — no markdown formatting, no code fences, no extra text before
or after. Each object must have exactly these fields:
"title" (short string), "description" (one sentence string), "xpReward" (integer between 10 and 50),
"type" (one of: "saving", "budgeting", "investing", "learning").`

const MOOD_SYSTEM_PROMPT = `You are the RPG guide avatar for "Wealth Quest". Write ONE short,
in-character reaction (one sentence only) to the user's situation below. Match the tone to
the given mood label: "concerned" (gently urge caution about spending), "happy" (celebrate
their streak/progress), or "neutral" (steady, low-key encouragement). Speak like a fantasy
RPG mentor, briefly, and reference their real data naturally where relevant. Do not include
a greeting — just the reaction itself.`

export async function askAvatar(userMessage, userContext = '') {
  const prompt = `${AVATAR_SYSTEM_PROMPT}\n\nUser context: ${userContext || 'none yet'}\n\nUser says: ${userMessage}`
  return generateWithRetry(prompt)
}

export async function generateWeeklyInsight(userContext) {
  const prompt = `${INSIGHT_SYSTEM_PROMPT}\n\nUser data:\n${userContext}`
  return generateWithRetry(prompt)
}

export async function generateMoodMessage(userContext, moodLabel) {
  const prompt = `${MOOD_SYSTEM_PROMPT}\n\nMood: ${moodLabel}\n\nUser data:\n${userContext}`
  return generateWithRetry(prompt)
}

export async function generateQuestSuggestions(userContext) {
  const prompt = `${QUEST_SYSTEM_PROMPT}\n\nUser data:\n${userContext}`
  const raw = await generateWithRetry(prompt)

  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim()
  const quests = JSON.parse(cleaned)

  if (!Array.isArray(quests) || quests.length === 0) {
    throw new Error('AI did not return a valid quest array')
  }

  return quests
}
export function isRateLimitError(err) {
  return err?.status === 429
}