// Day 20: AI-generated avatar mood messages, cached in Firestore — keyed by both
// today's date AND the current mood label, so it only regenerates when either
// the day changes or the user's actual mood genuinely shifts (e.g. neutral ->
// concerned after a big expense), not on every Dashboard render.

import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import { generateMoodMessage } from './gemini.js'

const toLocalString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function todayString() {
    return toLocalString(new Date())
}

export async function getOrGenerateMoodMessage(uid, context, moodLabel) {
    const userRef = doc(db, 'users', uid)
    const snap = await getDoc(userRef)
    if (!snap.exists()) return null

    const data = snap.data()
    const today = todayString()

    if (data.moodMessage && data.moodGeneratedAt === today && data.moodLabelUsed === moodLabel) {
        return data.moodMessage
    }

    const message = await generateMoodMessage(context, moodLabel)
    await updateDoc(userRef, {
        moodMessage: message,
        moodGeneratedAt: today,
        moodLabelUsed: moodLabel,
    })
    return message
}