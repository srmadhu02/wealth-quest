// Generates ~90 realistic mock bank transactions and writes them to a JSON file
// you can import into Firestore (or read directly in the app for the demo).
// Run with: npm run seed:mock-data

import { writeFileSync } from 'fs'

const categories = [
  { name: 'Salary', type: 'credit', min: 35000, max: 500000, frequency: 'monthly' },
  { name: 'Food delivery', type: 'debit', min: 150, max: 2300 },
  { name: 'Groceries', type: 'debit', min: 300, max: 3000 },
  { name: 'Subscriptions', type: 'debit', min: 99, max: 999 },
  { name: 'Transport', type: 'debit', min: 50, max: 5400 },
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

function generateTransactions(count = 90) {
  const transactions = []
  let id = 1

  // Monthly recurring items for the last 3 months
  const monthlyCats = categories.filter((c) => c.frequency === 'monthly')
  for (let m = 0; m < 3; m++) {
    monthlyCats.forEach((cat) => {
      const date = new Date()
      date.setMonth(date.getMonth() - m)
      transactions.push({
        id: `txn_${id++}`,
        category: cat.name,
        type: cat.type,
        amount: randomBetween(cat.min, cat.max),
        date: toLocalString(date),
      })
    })
  }

  // Random day-to-day spending to fill up to `count`
  const dailyCats = categories.filter((c) => c.frequency !== 'monthly')
  while (transactions.length < count) {
    const cat = dailyCats[randomBetween(0, dailyCats.length - 1)]
    transactions.push({
      id: `txn_${id++}`,
      category: cat.name,
      type: cat.type,
      amount: randomBetween(cat.min, cat.max),
      date: randomDateWithinLastDays(90),
    })
  }

  return transactions.sort((a, b) => new Date(b.date) - new Date(a.date))
}

const mockUserId = 'demo_user_01'
const transactions = generateTransactions(90).map((t) => ({ ...t, userId: mockUserId }))

writeFileSync(
  new URL('./mockTransactions.json', import.meta.url),
  JSON.stringify(transactions, null, 2)
)

console.log(`Generated ${transactions.length} mock transactions -> src/data/mockTransactions.json`)
console.log('Next: import this JSON into Firestore, or read it directly in the app for your demo.')
