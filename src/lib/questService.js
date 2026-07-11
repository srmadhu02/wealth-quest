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
    // --- Saving ---
    {
        title: 'No food delivery for 3 days',
        description: 'Skip food delivery apps for 3 days straight and cook at home instead.',
        xpReward: 30,
        type: 'saving',
    },
    {
        title: 'Set a second savings goal',
        description: 'Add another goal to your quest board — every journey needs more than one destination.',
        xpReward: 25,
        type: 'saving',
    },
    {
        title: 'Pack your lunch for 5 days',
        description: 'Bring lunch from home for a full work week instead of ordering out.',
        xpReward: 40,
        type: 'saving',
    },
    {
        title: 'Go one weekend without shopping',
        description: 'Skip non-essential shopping for an entire weekend — put the saved amount into your goal.',
        xpReward: 50,
        type: 'saving',
    },
    // --- Budgeting ---
    {
        title: 'Log every expense this week',
        description: 'Track every rupee you spend for 7 days — awareness is the first weapon against overspending.',
        xpReward: 20,
        type: 'budgeting',
    },
    {
        title: 'Audit your subscriptions',
        description: 'List all recurring subscriptions and cancel at least one you no longer use.',
        xpReward: 35,
        type: 'budgeting',
    },
    {
        title: 'Set a weekly spending limit',
        description: 'Decide on a spending cap for this week and stick to it without going over.',
        xpReward: 25,
        type: 'budgeting',
    },
    {
        title: 'Review last month\'s top expense category',
        description: 'Find your biggest spending category and identify one place you could trim 10%.',
        xpReward: 20,
        type: 'budgeting',
    },
    // --- Learning ---
    {
        title: 'Learn what a SIP is',
        description: 'Ask your guide to explain SIP investing and how it can grow your money over time.',
        xpReward: 15,
        type: 'learning',
    },
    {
        title: 'Learn what an ETF is',
        description: 'Ask your guide about Exchange-Traded Funds and why they\'re popular with long-term investors.',
        xpReward: 15,
        type: 'learning',
    },
    {
        title: 'Understand the power of compounding',
        description: 'Ask your guide to explain compound interest and calculate how it applies to one of your goals.',
        xpReward: 20,
        type: 'learning',
    },
    {
        title: 'Read about emergency funds',
        description: 'Learn how much you should keep in an emergency fund and whether yours is on track.',
        xpReward: 15,
        type: 'learning',
    },
    // --- Investment exploration ---
    {
        title: 'Research one mutual fund option',
        description: 'Explore one mutual fund category (e.g. large-cap, index) — knowledge is XP earned.',
        xpReward: 60,
        type: 'learning',
    },
    {
        title: 'Learn the difference between stocks and bonds',
        description: 'Ask your guide to explain how stocks and bonds differ in risk and return.',
        xpReward: 20,
        type: 'learning',
    },
    {
        title: 'Start an emergency fund',
        description: 'Move any amount — even ₹500 — into a dedicated emergency savings account this week.',
        xpReward: 75,
        type: 'saving',
    },
    {
        title: 'Calculate your savings rate',
        description: 'Work out what percentage of your monthly income you\'re saving — aim for at least 10%.',
        xpReward: 100,
        type: 'budgeting',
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
        // Shuffle the full pool and pick 4 random quests — so each fallback
        // session shows a different combination rather than the same static set.
        const shuffled = [...DEFAULT_QUESTS].sort(() => Math.random() - 0.5)
        quests = shuffled.slice(0, 4)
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