// Day 12: avatar reactions tied to real events — streak and spending behavior.
// Day 20: the emoji/label stays rule-based (needs to be deterministic), but the
// message itself is now AI-generated per user (see moodService.js) — these
// fallbackMessage strings only get used if the AI call fails, so the avatar
// never goes silent.

const MOODS = {
    concerned: {
        emoji: '😟',
        label: 'concerned',
        fallbackMessage: "Your spending is close to what you've earned this month — worth checking your budget.",
    },
    happy: {
        emoji: '😊',
        label: 'happy',
        fallbackMessage: "You're doing great — keep that streak going, adventurer!",
    },
    neutral: {
        emoji: '🙂',
        label: 'neutral',
        fallbackMessage: 'Steady progress. Every small step still counts toward your quest.',
    },
}

export function getAvatarMood({ streak = 0, spendRatio = null }) {
    if (spendRatio !== null && spendRatio > 0.8) return MOODS.concerned
    if (streak >= 3) return MOODS.happy
    return MOODS.neutral
}