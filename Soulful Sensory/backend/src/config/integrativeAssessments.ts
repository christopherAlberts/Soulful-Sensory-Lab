/**
 * Additional screening instruments that are commonly used without a paid instrument license.
 * (Licensed tools such as WEMWBS, EQ-5D, PCL-5, MDQ, HCL-32, OCI-R, C-SSRS are not included.)
 */

export interface IntegrativeStandardizedQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
}

const YES_NO = ['No', 'Yes'];

// --- SWLS (Satisfaction With Life Scale): 1–7 ---
const SWLS_SCALE = [
  'Strongly disagree',
  'Disagree',
  'Slightly disagree',
  'Neither agree nor disagree',
  'Slightly agree',
  'Agree',
  'Strongly agree',
];

export const SWLS_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'swls_q1', questionText: 'In most ways my life is close to my ideal', scale: SWLS_SCALE, min: 1, max: 7 },
  { id: 'swls_q2', questionText: 'The conditions of my life are excellent', scale: SWLS_SCALE, min: 1, max: 7 },
  { id: 'swls_q3', questionText: 'I am satisfied with my life', scale: SWLS_SCALE, min: 1, max: 7 },
  { id: 'swls_q4', questionText: 'So far I have gotten the important things I want in life', scale: SWLS_SCALE, min: 1, max: 7 },
  { id: 'swls_q5', questionText: 'If I could live my life over, I would change almost nothing', scale: SWLS_SCALE, min: 1, max: 7 },
];

// --- DASS-21: 0–3 ---
const DASS21_SCALE = [
  'Did not apply to me at all',
  'Applied to me to some degree, or some of the time',
  'Applied to me to a considerable degree, or a good part of the time',
  'Applied to me very much, or most of the time',
];

export const DASS21_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'dass21_q1', questionText: 'I found it hard to wind down', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q2', questionText: 'I was aware of dryness of my mouth', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q3', questionText: "I couldn't seem to experience any positive feeling at all", scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q4', questionText: 'I experienced breathing difficulty (e.g., excessively rapid breathing, breathlessness)', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q5', questionText: 'I found it difficult to work up the initiative to do things', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q6', questionText: 'I tended to over-react to situations', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q7', questionText: 'I experienced trembling (e.g., in the hands)', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q8', questionText: 'I felt that I was using a lot of nervous energy', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q9', questionText: 'I was worried about situations in which I might panic and make a fool of myself', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q10', questionText: 'I felt that I had nothing to look forward to', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q11', questionText: 'I found myself getting agitated', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q12', questionText: 'I found it difficult to relax', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q13', questionText: 'I felt down-hearted and blue', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q14', questionText: 'I was intolerant of anything that kept me from getting on with what I was doing', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q15', questionText: 'I felt I was close to panic', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q16', questionText: 'I was unable to become enthusiastic about anything', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q17', questionText: "I felt I wasn't worth much as a person", scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q18', questionText: 'I felt that I was rather touchy', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q19', questionText: 'I was aware of the action of my heart in the absence of physical exertion', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q20', questionText: 'I felt scared without any good reason', scale: DASS21_SCALE, min: 0, max: 3 },
  { id: 'dass21_q21', questionText: 'I felt that life was meaningless', scale: DASS21_SCALE, min: 0, max: 3 },
];

// --- SCOFF ---
export const SCOFF_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'scoff_q1', questionText: 'Do you make yourself Sick because you feel uncomfortably full?', scale: YES_NO, min: 0, max: 1 },
  { id: 'scoff_q2', questionText: 'Do you worry you have lost Control over how much you eat?', scale: YES_NO, min: 0, max: 1 },
  { id: 'scoff_q3', questionText: 'Have you recently lost more than One stone (≈6.35 kg) in a three-month period?', scale: YES_NO, min: 0, max: 1 },
  { id: 'scoff_q4', questionText: 'Do you believe yourself to be Fat when others say you are too thin?', scale: YES_NO, min: 0, max: 1 },
  { id: 'scoff_q5', questionText: 'Would you say that Food dominates your life?', scale: YES_NO, min: 0, max: 1 },
];

// --- AUDIT-C ---
const AUDITC_FREQ = ['Never', 'Monthly or less', '2–4 times a month', '2–3 times a week', '4 or more times a week'];
const AUDITC_DRINKS = ['1–2', '3–4', '5–6', '7–9', '10 or more'];
const AUDITC_BINGE = ['Never', 'Less than monthly', 'Monthly', 'Weekly', 'Daily or almost daily'];

export const AUDITC_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'auditc_q1', questionText: 'How often do you have a drink containing alcohol?', scale: AUDITC_FREQ, min: 0, max: 4 },
  { id: 'auditc_q2', questionText: 'How many drinks containing alcohol do you have on a typical day when you drink?', scale: AUDITC_DRINKS, min: 0, max: 4 },
  { id: 'auditc_q3', questionText: 'How often do you have six or more drinks on one occasion?', scale: AUDITC_BINGE, min: 0, max: 4 },
];

// --- CAGE ---
export const CAGE_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'cage_q1', questionText: 'Have you ever felt you ought to Cut down on your drinking?', scale: YES_NO, min: 0, max: 1 },
  { id: 'cage_q2', questionText: 'Have people Annoyed you by criticizing your drinking?', scale: YES_NO, min: 0, max: 1 },
  { id: 'cage_q3', questionText: 'Have you ever felt bad or Guilty about your drinking?', scale: YES_NO, min: 0, max: 1 },
  { id: 'cage_q4', questionText: 'Have you ever had a drink first thing in the morning (Eye-opener) to steady your nerves or get rid of a hangover?', scale: YES_NO, min: 0, max: 1 },
];

// --- STOP-BANG ---
export const STOPBANG_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'stopbang_q1', questionText: 'Do you Snore loudly (loud enough to be heard through closed doors)?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q2', questionText: 'Do you often feel Tired, fatigued, or sleepy during the daytime?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q3', questionText: 'Has anyone Observed you stop breathing or choke/gasp during your sleep?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q4', questionText: 'Do you have or are you being treated for high blood Pressure?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q5', questionText: 'Is your BMI more than 35 kg/m²? (or do you believe you would qualify)', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q6', questionText: 'Are you Age 50 or older?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q7', questionText: 'Is your neck circumference large (roughly >40 cm / 16 in for men, >35 cm / 14 in for women)?', scale: YES_NO, min: 0, max: 1 },
  { id: 'stopbang_q8', questionText: 'Gender: are you male?', scale: YES_NO, min: 0, max: 1 },
];
