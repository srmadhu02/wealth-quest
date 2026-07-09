// Day 18: weekly/daily AI insight, cached in Firestore so it only regenerates
// once per day per user — not on every Dashboard load. Keeps the app fast and
// respects Gemini's free-tier daily request limit.

import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import { generateWeeklyInsight } from './gemini.js'

function todayString() {
    return new Date().toISOString().split('T')[0]
}

const FALLBACK_INSIGHT = "Your guide is still getting to know your habits — check back after a bit more activity."

export async function getOrGenerateInsight(uid, context, dataHash) {
    const userRef = doc(db, 'users', uid)
    const snap = await getDoc(userRef)
    if (!snap.exists()) return ''

    const data = snap.data()
    const today = todayString()

    if (data.insightText && data.insightGeneratedAt === today && data.insightDataHash === dataHash) {
        return data.insightText
    }

    try {
        const insight = await generateWeeklyInsight(context)
        await updateDoc(userRef, {
            insightText: insight,
            insightGeneratedAt: today,
            insightDataHash: dataHash,
        })
        return insight
    } catch (err) {
        console.error('Insight generation failed:', err)
        return data.insightText || FALLBACK_INSIGHT
    }
}