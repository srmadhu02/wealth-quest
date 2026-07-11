// Day 11: daily streak tracker.
//
// Logic: each time the Dashboard loads, check the date the user was last active.
// - Same as today -> already counted, do nothing
// - Exactly yesterday -> streak continues, +1
// - Any bigger gap (or first time) -> streak resets to 1
//
// This mirrors how apps like Duolingo count streaks: missing even one day breaks it.

import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase.js'

const toLocalString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function todayString() {
    return toLocalString(new Date())
}

function yesterdayString() {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return toLocalString(d)
}

export async function updateDailyStreak(uid) {
    const userRef = doc(db, 'users', uid)
    const snap = await getDoc(userRef)
    if (!snap.exists()) return null

    const data = snap.data()
    const today = todayString()

    if (data.lastActiveDate === today) {
        return { streak: data.streak, changed: false }
    }

    const newStreak = data.lastActiveDate === yesterdayString() ? (data.streak || 0) + 1 : 1

    await updateDoc(userRef, { streak: newStreak, lastActiveDate: today })
    return { streak: newStreak, changed: true }
}