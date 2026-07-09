// Day 10: the real quest engine — replaces the mock quest array in QuestBoard.
//
// Quests are still manually completed by the user (clicking "Mark complete"), same
// pattern as goal progress logging. Fully automatic quest detection (e.g. actually
// checking 3 days of transactions for "no food delivery") is a good Week 3 AI upgrade
// once Gemini is reading real transaction context — flagged as a TODO below.

import {
    collection,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    query,
    where,
    onSnapshot,
    getDocs,
    serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase.js'
import { generateQuestSuggestions } from './gemini.js'

const DEFAULT_QUESTS = [
    {
        title: 'No food delivery for 3 days',
        description: 'Skip food delivery apps for 3 days straight.',
        xpReward: 30,
        type: 'saving',
    },
    {
        title: 'Log every expense this week',
        description: 'Track every rupee you spend for 7 days.',
        xpReward: 20,
        type: 'budgeting',
    },
    {
        title: 'Set a second savings goal',
        description: 'Add another goal to your quest board.',
        xpReward: 25,
        type: 'saving',
    },
    {
        title: 'Learn what a SIP is',
        description: 'Ask your guide to explain SIP investing.',
        xpReward: 15,
        type: 'learning',
    },
]

export async function seedDefaultQuests(uid) {
    await Promise.all(
        DEFAULT_QUESTS.map((q) =>
            addDoc(collection(db, 'quests'), {
                ...q,
                userId: uid,
                status: 'active',
                createdAt: serverTimestamp(),
            })
        )
    )
}

export async function seedAIQuests(uid, context) {
    let quests

    try {
        const aiQuests = await generateQuestSuggestions(context)
        quests = aiQuests.map((q) => ({
            title: q.title,
            description: q.description,
            xpReward: Number(q.xpReward) || 20,
            type: q.type || 'saving',
        }))
    } catch (err) {
        console.error('AI quest generation failed, falling back to default quests:', err)
        quests = DEFAULT_QUESTS
    }

    await Promise.all(
        quests.map((q) =>
            addDoc(collection(db, 'quests'), {
                ...q,
                userId: uid,
                status: 'active',
                createdAt: serverTimestamp(),
            })
        )
    )
}
export function watchUserQuests(uid, callback, onError) {
    const q = query(collection(db, 'quests'), where('userId', '==', uid))
    return onSnapshot(
        q,
        (snapshot) => {
            const quests = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
            callback(quests)
        },
        (err) => {
            console.error('watchUserQuests error:', err)
            if (onError) onError(err)
        }
    )
}

export async function completeQuest(questId) {
    await updateDoc(doc(db, 'quests', questId), { status: 'completed' })
}

export async function deleteCompletedQuests(uid) {
    const q = query(
        collection(db, 'quests'),
        where('userId', '==', uid),
        where('status', '==', 'completed')
    )
    const snapshot = await getDocs(q)
    await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)))
}