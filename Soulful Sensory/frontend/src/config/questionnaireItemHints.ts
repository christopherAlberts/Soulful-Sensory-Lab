/** Plain-language hints for standardized items (does not replace validated item text) */
export const QUESTIONNAIRE_ITEM_HINTS: Record<string, string> = {
  phq9_q9:
    'This asks about thoughts of self-harm or not wanting to be alive. Honest answers help your care team support you. If you are in immediate danger, use emergency services or a crisis line.',
  asq_q1: 'A “yes” here does not mean anything is wrong with you—it tells clinicians you may need a brief safety check-in.',
  asq_q2: 'Like the previous question, this helps staff know if you need extra support right now.',
  asq_q3: 'If you have been thinking about suicide, tell someone you trust or use a crisis line—you do not have to cope alone.',
  asq_q4: 'Past attempts are important for safety planning; your answers are confidential within your care team.',
  ace_1: 'ACE items ask about difficult experiences before age 18. Skip or answer only what you feel okay sharing.',
};

export function hintForStandardizedItem(questionId: string): string | undefined {
  return QUESTIONNAIRE_ITEM_HINTS[questionId];
}
