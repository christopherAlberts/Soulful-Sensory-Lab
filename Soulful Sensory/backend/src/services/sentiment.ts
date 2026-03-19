/**
 * Sentiment / mood assessment scoring.
 * Uses a simple scale to infer emotional state from questionnaire responses.
 */

export interface SentimentResponses {
  moodDepression: number;   // 1-4: Not at all → Nearly every day
  moodInterest: number;     // 1-4: Not at all → Nearly every day
  moodOverall: number;     // 1-5: Very low → Very good
}

export interface SentimentResult {
  depressionScore: number;   // 0-6 (PHQ-2 style: sum of first two)
  overallMood: number;      // 1-5
  interpretation: 'low' | 'moderate' | 'elevated' | 'high';
  moodLabel: 'sad' | 'low' | 'neutral' | 'content' | 'happy';
  summary: string;
}

const MOOD_LABELS: Record<number, string> = {
  1: 'Very low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Very good',
};

export function calculateSentiment(responses: Partial<SentimentResponses>): SentimentResult | null {
  const moodDepression = responses.moodDepression ?? 1;
  const moodInterest = responses.moodInterest ?? 1;
  const moodOverall = responses.moodOverall ?? 3;
  const depressionScore = moodDepression + moodInterest; // 2-8

  let interpretation: SentimentResult['interpretation'] = 'low';
  if (depressionScore >= 6) interpretation = 'high';
  else if (depressionScore >= 4) interpretation = 'elevated';
  else if (depressionScore >= 2) interpretation = 'moderate';

  let moodLabel: SentimentResult['moodLabel'] = 'neutral';
  if (moodOverall <= 2) moodLabel = moodOverall === 1 ? 'sad' : 'low';
  else if (moodOverall >= 4) moodLabel = moodOverall === 5 ? 'happy' : 'content';

  let summary = `Overall mood: ${MOOD_LABELS[moodOverall] || 'Unknown'}. `;
  if (interpretation === 'high' || interpretation === 'elevated') {
    summary += 'Screening suggests possible low mood. Consider follow-up discussion.';
  } else if (interpretation === 'moderate') {
    summary += 'Some mood indicators present. May be worth monitoring.';
  } else {
    summary += 'Mood indicators within typical range.';
  }

  return {
    depressionScore,
    overallMood: moodOverall,
    interpretation,
    moodLabel,
    summary,
  };
}

