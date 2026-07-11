// Day 18: weekly/daily AI insight, cached in Firestore so it only regenerates
// once per day per user — not on every Dashboard load. Keeps the app fast and
// respects Gemini's free-tier daily request limit.

import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import { generateWeeklyInsight } from './gemini.js'

const toLocalString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function todayString() {
    return toLocalString(new Date())
}

// Simple djb2-style hash of a string — fast, dependency-free, good enough for
// cache-invalidation. Returns a base-36 string so it's always a defined, safe
// Firestore field value. Falls back to '' if the input is empty/null.
function hashContext(str) {
    if (!str) return ''
    let h = 5381
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) + h) ^ str.charCodeAt(i)
        h = h >>> 0 // keep as unsigned 32-bit
    }
    return h.toString(36)
}

const FALLBACK_INSIGHT = "Your guide is still getting to know your habits — check back after a bit more activity."

// dataHash is now computed internally from `context` — callers no longer need
// to pass it as a third argument (Dashboard.jsx was not passing it at all,
// which caused `insightDataHash: undefined` to reach Firestore and throw).
export async function getOrGenerateInsight(uid, context) {
    const userRef = doc(db, 'users', uid)
    const snap = await getDoc(userRef)
    if (!snap.exists()) return ''

    const data = snap.data()
    const today = todayString()
    const dataHash = hashContext(context)

    if (data.insightText && data.insightGeneratedAt === today && data.insightDataHash === dataHash) {
        return data.insightText
    }

    try {
        const insight = await generateWeeklyInsight(context)

        // Only include insightDataHash when we have a valid value — Firestore
        // rejects undefined field values outright, and an empty string is
        // meaningless as a cache key so we skip it too.
        const update = {
            insightText: insight,
            insightGeneratedAt: today,
            ...(dataHash ? { insightDataHash: dataHash } : {}),
        }

        await updateDoc(userRef, update)
        return insight
    } catch (err) {
        console.error('Insight generation failed:', err)
        return data.insightText || FALLBACK_INSIGHT
    }
}