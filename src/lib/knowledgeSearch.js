import fallbackKnowledge from '../data/fallbackKnowledge.json'

/**
 * Searches the local fallback knowledge base for an answer based on keyword matching.
 * Scores each entry by the number of its keywords found in the user's message.
 * 
 * @param {string} userMessage - The text input from the user
 * @returns {string|null} - The matched answer string, or null if no match meets the threshold
 */
export function searchFallbackKnowledge(userMessage) {
  if (!userMessage) return null

  const normalizedMessage = userMessage.toLowerCase()
  let bestMatch = null
  let highestScore = 0
  const MIN_THRESHOLD = 1 // Minimum matches required

  for (const entry of fallbackKnowledge) {
    let score = 0
    
    // Count how many keywords for this entry appear in the user's message
    for (const keyword of entry.keywords) {
      // Use regex to match whole words to avoid partial matches (e.g. "sip" inside "gossip")
      const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'i')
      if (regex.test(normalizedMessage)) {
        score++
      }
    }

    if (score >= MIN_THRESHOLD && score > highestScore) {
      highestScore = score
      bestMatch = entry
    }
  }

  return bestMatch ? bestMatch.answer : null
}
