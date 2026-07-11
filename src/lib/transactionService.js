// Day 8: real transaction data — imports mock transactions into Firestore under
// the logged-in user, then computes spending insights from real Firestore reads
// instead of a static local JSON file.

import {
    collection,
    doc,
    writeBatch,
    query,
    where,
    onSnapshot,
    serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase.js'

const CATEGORIES = [
    { name: 'Salary', type: 'credit', min: 35000, max: 60000, frequency: 'monthly' },
    { name: 'Food delivery', type: 'debit', min: 150, max: 600 },
    { name: 'Groceries', type: 'debit', min: 300, max: 2000 },
    { name: 'Subscriptions', type: 'debit', min: 99, max: 999 },
    { name: 'Transport', type: 'debit', min: 50, max: 400 },
    { name: 'Shopping', type: 'debit', min: 500, max: 5000 },
    { name: 'Rent', type: 'debit', min: 8000, max: 15000, frequency: 'monthly' },
    { name: 'Entertainment', type: 'debit', min: 200, max: 1500 },
    { name: 'Utilities', type: 'debit', min: 500, max: 2500, frequency: 'monthly' },
    { name: 'Savings transfer', type: 'debit', min: 1000, max: 8000 },
]

function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

const toLocalString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function randomDateWithinLastDays(days) {
    const now = new Date()
    const past = new Date(now - randomBetween(0, days) * 24 * 60 * 60 * 1000)
    return toLocalString(past)
}

function generateMockTransactions(count = 60) {
    const transactions = []

    const monthlyCats = CATEGORIES.filter((c) => c.frequency === 'monthly')
    for (let m = 0; m < 3; m++) {
        monthlyCats.forEach((cat) => {
            const date = new Date()
            date.setMonth(date.getMonth() - m)
            transactions.push({
                category: cat.name,
                type: cat.type,
                amount: randomBetween(cat.min, cat.max),
                date: toLocalString(date),
            })
        })
    }

    const dailyCats = CATEGORIES.filter((c) => c.frequency !== 'monthly')
    while (transactions.length < count) {
        const cat = dailyCats[randomBetween(0, dailyCats.length - 1)]
        transactions.push({
            category: cat.name,
            type: cat.type,
            amount: randomBetween(cat.min, cat.max),
            date: randomDateWithinLastDays(90),
        })
    }

    return transactions
}

// One-time import — call this once per demo user (button on Dashboard triggers it).
export async function importMockTransactionsForUser(uid) {
    const transactions = generateMockTransactions(60)
    const batch = writeBatch(db)

    transactions.forEach((t) => {
        const ref = doc(collection(db, 'transactions'))
        batch.set(ref, { ...t, userId: uid, createdAt: serverTimestamp() })
    })

    await batch.commit()
}

// Live-updates as transactions change. Sorts client-side (newest first) to avoid
// needing a Firestore composite index for a where + orderBy combo.
export function watchUserTransactions(uid, callback, onError) {
    const q = query(collection(db, 'transactions'), where('userId', '==', uid))
    return onSnapshot(
        q,
        (snapshot) => {
            const transactions = snapshot.docs
                .map((d) => ({ id: d.id, ...d.data() }))
                .sort((a, b) => new Date(b.date) - new Date(a.date))
            callback(transactions)
        },
        (err) => {
            console.error('watchUserTransactions error:', err)
            if (onError) onError(err)
        }
    )
}


// Total spent (debits only) in the current calendar month.
export function getMonthlySpending(transactions) {
    const now = new Date()
    return transactions
        .filter((t) => {
            const d = new Date(t.date)
            return t.type === 'debit' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        })
        .reduce((sum, t) => sum + t.amount, 0)
}

export function getMonthlyIncome(transactions) {
    const now = new Date()
    return transactions
        .filter((t) => {
            const d = new Date(t.date)
            return t.type === 'credit' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        })
        .reduce((sum, t) => sum + t.amount, 0)
}

export function getSpendingByCategory(transactions) {
    const now = new Date()
    const categoryTotals = {}
    
    transactions.forEach((t) => {
        const d = new Date(t.date)
        if (t.type === 'debit' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount
        }
    })

    // Return as sorted array of { category, amount }
    return Object.entries(categoryTotals)
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount)
}