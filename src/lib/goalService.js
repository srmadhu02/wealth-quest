// real goal data — replaces the mock goals array in GoalTracker.

import {
    collection,
    query,
    where,
    onSnapshot,
    addDoc,
    doc,
    updateDoc,
    increment,
    serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase.js'

// Live-updates whenever goals change (add, progress update) — no manual refresh needed.
export function watchUserGoals(uid, callback, onError) {
    const q = query(collection(db, 'goals'), where('userId', '==', uid))
    return onSnapshot(
        q,
        (snapshot) => {
            const goals = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
            callback(goals)
        },
        (err) => {
            console.error('watchUserGoals error:', err)
            if (onError) onError(err)
        }
    )
}
export async function addGoal(uid, { title, targetAmount, durationValue, durationUnit, investmentType }) {
    const parsedTarget = Number(targetAmount)
    if (isNaN(parsedTarget) || parsedTarget <= 0) {
        throw new Error('Target amount must be a valid number greater than 0.')
    }
    await addDoc(collection(db, 'goals'), {
        userId: uid,
        title,
        targetAmount: parsedTarget,
        currentAmount: 0,
        durationValue: Number(durationValue) || null,
        durationUnit: durationUnit || null,
        investmentType: investmentType || null,
        createdAt: serverTimestamp(),
    })
}

// Adds money toward a goal (simulates "logging progress" for now —
// replace manual logging with auto-progress from transactions).
export async function addProgressToGoal(goalId, amount) {
    await updateDoc(doc(db, 'goals', goalId), {
        currentAmount: increment(Number(amount) || 0),
    })
}