// Day 15-16: builds a plain-text summary of the user's real Firestore data to feed
// into the avatar's Gemini prompt, so its answers reference actual goals and
// spending instead of generic RPG flavor text.

export function buildAvatarContext({ profile, goals, monthlySpend, monthlyIncome, topCategories = [] }) {
    const goalLines = goals.length
        ? goals
            .map((g) => `- ${g.title}: ₹${g.currentAmount.toLocaleString('en-IN')} of ₹${g.targetAmount.toLocaleString('en-IN')} saved`)
            .join('\n')
        : 'No goals set yet.'

    const categoryLines = topCategories.length
        ? topCategories.slice(0, 5).map((c) => `- ${c.category}: ₹${c.amount.toLocaleString('en-IN')}`).join('\n')
        : 'No spending yet.'

    return `
User: ${profile.name}, Level ${profile.level}, ${profile.streak}-day streak, ${profile.coins} coins.
Goals:
${goalLines}
This month so far: spent ₹${monthlySpend.toLocaleString('en-IN')}, earned ₹${monthlyIncome.toLocaleString('en-IN')}.
Top Expenses this month:
${categoryLines}
`.trim()
}