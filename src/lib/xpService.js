// Day 9: the real XP/level engine.
//
// Uses a Firestore transaction (not a plain update) so XP awards are safe even if
// multiple actions happen close together — it always reads the latest value before
// writing, avoiding lost updates.
//
// Leveling formula: each level needs (level * 100) XP to clear. Level 1 needs 100 XP,
// level 2 needs 200 XP, level 3 needs 300 XP, and so on — a simple, readable RPG curve.
// Coins are awarded alongside XP at half the rate, giving a secondary currency for
// later shop/reward features if you want to add them.

import { doc, runTransaction } from 'firebase/firestore'
import { db } from './firebase.js'

export async function awardXP(uid, amount) {
    const userRef = doc(db, 'users', uid)

    return runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef)
        if (!snap.exists()) throw new Error('User profile not found')

        let { xp, level, xpToNextLevel, coins = 0 } = snap.data()
        const oldLevel = level
        xp += amount
        coins += Math.floor(amount / 2)

        let leveledUp = false
        while (xp >= xpToNextLevel) {
            xp -= xpToNextLevel
            level += 1
            xpToNextLevel = level * 100
            leveledUp = true
        }

        tx.update(userRef, { xp, level, xpToNextLevel, coins, moodGeneratedAt: null, insightGeneratedAt: null })

        return { xp, level, oldLevel, xpToNextLevel, coins, leveledUp }
    })
}