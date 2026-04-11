/**
 * Additional screening instruments that are commonly used without a paid instrument license.
 * Includes: CES-D (NIMH/public domain), TIPI, Mini-IPIP (IPIP/Donnellan et al.), PHQ-15, PSS-10,
 * PC-PTSD-5 (VA), full AUDIT (WHO), SWLS, DASS-21, SCOFF, AUDIT-C, CAGE, STOP-BANG.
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

// --- CES-D (Center for Epidemiologic Studies Depression Scale, 20 items): 0–3, past week ---
const CESD_SCALE = [
  'Rarely or none of the time (less than 1 day)',
  'Some or a little of the time (1–2 days)',
  'Occasionally or a moderate amount of time (3–4 days)',
  'Most or all of the time (5–7 days)',
];

export const CESD20_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'cesd20_q1', questionText: "During the past week, I was bothered by things that usually don't bother me", scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q2', questionText: 'During the past week, I did not feel like eating; my appetite was poor', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q3', questionText: 'During the past week, I felt that I could not shake off the blues even with help from my family or friends', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q4', questionText: 'During the past week, I felt that I was just as good as other people', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q5', questionText: 'During the past week, I had trouble keeping my mind on what I was doing', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q6', questionText: 'During the past week, I felt depressed', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q7', questionText: 'During the past week, I felt that everything I did was an effort', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q8', questionText: 'During the past week, I felt hopeful about the future', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q9', questionText: 'During the past week, I thought my life had been a failure', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q10', questionText: 'During the past week, I felt fearful', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q11', questionText: 'During the past week, my sleep was restless', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q12', questionText: 'During the past week, I was happy', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q13', questionText: 'During the past week, I talked less than usual', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q14', questionText: 'During the past week, I felt lonely', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q15', questionText: 'During the past week, people were unfriendly', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q16', questionText: 'During the past week, I enjoyed life', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q17', questionText: 'During the past week, I had crying spells', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q18', questionText: 'During the past week, I felt sad', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q19', questionText: 'During the past week, I felt that people disliked me', scale: CESD_SCALE, min: 0, max: 3 },
  { id: 'cesd20_q20', questionText: 'During the past week, I could not get "going"', scale: CESD_SCALE, min: 0, max: 3 },
];

// --- TIPI (Ten-Item Personality Inventory): 1–7 ---
const TIPI_SCALE = [
  'Disagree strongly',
  'Disagree moderately',
  'Disagree a little',
  'Neither agree nor disagree',
  'Agree a little',
  'Agree moderately',
  'Agree strongly',
];

export const TIPI_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'tipi_q1', questionText: 'I see myself as: Extraverted, enthusiastic', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q2', questionText: 'I see myself as: Critical, quarrelsome', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q3', questionText: 'I see myself as: Dependable, self-disciplined', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q4', questionText: 'I see myself as: Anxious, easily upset', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q5', questionText: 'I see myself as: Open to new experiences, complex', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q6', questionText: 'I see myself as: Reserved, quiet', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q7', questionText: 'I see myself as: Sympathetic, warm', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q8', questionText: 'I see myself as: Disorganized, careless', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q9', questionText: 'I see myself as: Calm, emotionally stable', scale: TIPI_SCALE, min: 1, max: 7 },
  { id: 'tipi_q10', questionText: 'I see myself as: Conventional, uncreative', scale: TIPI_SCALE, min: 1, max: 7 },
];

// --- PC-PTSD-5: trauma gate + 5 symptom items (past month), 0–4 ---
const PCPTSD5_SYMPTOM_SCALE = ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'];

export const PCPTSD5_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  {
    id: 'pcptsd5_q0',
    questionText:
      'Have you ever experienced a very stressful event (or learned about one happening to someone close to you) — for example, serious accident, assault, disaster, combat, or sudden violent death?',
    scale: YES_NO,
    min: 0,
    max: 1,
  },
  {
    id: 'pcptsd5_q1',
    questionText: 'In the past month, how much have you been bothered by repeated, disturbing memories of the stressful experience?',
    scale: PCPTSD5_SYMPTOM_SCALE,
    min: 0,
    max: 4,
  },
  {
    id: 'pcptsd5_q2',
    questionText: 'In the past month, how much have you been bothered by repeated, disturbing dreams of the stressful experience?',
    scale: PCPTSD5_SYMPTOM_SCALE,
    min: 0,
    max: 4,
  },
  {
    id: 'pcptsd5_q3',
    questionText: 'In the past month, how much have you been bothered by suddenly feeling or acting as if the stressful experience were happening again?',
    scale: PCPTSD5_SYMPTOM_SCALE,
    min: 0,
    max: 4,
  },
  {
    id: 'pcptsd5_q4',
    questionText: 'In the past month, how much have you been bothered by feeling very upset when something reminded you of the stressful experience?',
    scale: PCPTSD5_SYMPTOM_SCALE,
    min: 0,
    max: 4,
  },
  {
    id: 'pcptsd5_q5',
    questionText: 'In the past month, how much have you been bothered by strong physical reactions when something reminded you of the stressful experience?',
    scale: PCPTSD5_SYMPTOM_SCALE,
    min: 0,
    max: 4,
  },
];

// --- AUDIT (10 items, WHO): Q1–8 same 0–4 style as consumption; Q9–Q10 scored 0 / 2 / 4 ---
const AUDIT_LASTYR = ['Never', 'Less than monthly', 'Monthly', 'Weekly', 'Daily or almost daily'];
const AUDIT_HARM = ['No', 'Yes, but not in the past year', 'Yes, during the past year'];

export const AUDIT10_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'audit10_q1', questionText: 'How often do you have a drink containing alcohol?', scale: AUDITC_FREQ, min: 0, max: 4 },
  { id: 'audit10_q2', questionText: 'How many drinks containing alcohol do you have on a typical day when you drink?', scale: AUDITC_DRINKS, min: 0, max: 4 },
  { id: 'audit10_q3', questionText: 'How often do you have six or more drinks on one occasion?', scale: AUDITC_BINGE, min: 0, max: 4 },
  { id: 'audit10_q4', questionText: 'During the past year, how often have you found that you were not able to stop drinking once you had started?', scale: AUDIT_LASTYR, min: 0, max: 4 },
  { id: 'audit10_q5', questionText: 'During the past year, how often have you failed to do what was normally expected of you because of drinking?', scale: AUDIT_LASTYR, min: 0, max: 4 },
  { id: 'audit10_q6', questionText: 'During the past year, how often have you needed a first drink in the morning to get yourself going after heavy drinking?', scale: AUDIT_LASTYR, min: 0, max: 4 },
  { id: 'audit10_q7', questionText: 'During the past year, how often have you had a feeling of guilt or remorse after drinking?', scale: AUDIT_LASTYR, min: 0, max: 4 },
  { id: 'audit10_q8', questionText: 'During the past year, how often have you been unable to remember what happened the night before because you had been drinking?', scale: AUDIT_LASTYR, min: 0, max: 4 },
  { id: 'audit10_q9', questionText: 'Have you or someone else been injured as a result of your drinking?', scale: AUDIT_HARM, min: 0, max: 2 },
  { id: 'audit10_q10', questionText: 'Has a relative, friend, doctor, or other health worker been concerned about your drinking or suggested you cut down?', scale: AUDIT_HARM, min: 0, max: 2 },
];

// --- Mini-IPIP (Donnellan et al., 2006): 20 items, 1–5, IPIP-based Big Five ---
const MINIPIP_SCALE = [
  'Very inaccurate',
  'Moderately inaccurate',
  'Neither inaccurate nor accurate',
  'Moderately accurate',
  'Very accurate',
];

export const MINIPIP20_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'minipip20_q1', questionText: 'I see myself as someone who is the life of the party', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q2', questionText: 'I see myself as someone who sympathizes with others\' feelings', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q3', questionText: 'I see myself as someone who gets chores done right away', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q4', questionText: 'I see myself as someone who has frequent mood swings', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q5', questionText: 'I see myself as someone who has a vivid imagination', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q6', questionText: 'I see myself as someone who doesn\'t talk a lot', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q7', questionText: 'I see myself as someone who is not interested in other people\'s problems', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q8', questionText: 'I see myself as someone who often forgets to put things back in their proper place', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q9', questionText: 'I see myself as someone who is relaxed most of the time', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q10', questionText: 'I see myself as someone who is not interested in abstract ideas', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q11', questionText: 'I see myself as someone who talks to a lot of different people at parties', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q12', questionText: 'I see myself as someone who feels others\' emotions', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q13', questionText: 'I see myself as someone who likes order', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q14', questionText: 'I see myself as someone who gets upset easily', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q15', questionText: 'I see myself as someone who has difficulty understanding abstract ideas', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q16', questionText: 'I see myself as someone who keeps in the background', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q17', questionText: 'I see myself as someone who is not really interested in others', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q18', questionText: 'I see myself as someone who makes a mess of things', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q19', questionText: 'I see myself as someone who seldom feels blue', scale: MINIPIP_SCALE, min: 1, max: 5 },
  { id: 'minipip20_q20', questionText: 'I see myself as someone who has excellent ideas', scale: MINIPIP_SCALE, min: 1, max: 5 },
];

// --- PHQ-15 somatic (Kroenke et al.): past 4 weeks, 0–2 ---
const PHQ15_SCALE = ['Not bothered at all', 'Bothered a little', 'Bothered a lot'];

export const PHQ15_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'phq15_q1', questionText: 'Over the last 4 weeks, how much have you been bothered by stomach pain?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q2', questionText: 'Over the last 4 weeks, how much have you been bothered by back pain?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q3', questionText: 'Over the last 4 weeks, how much have you been bothered by pain in your arms, legs, or joints (knees, hips, etc.)?', scale: PHQ15_SCALE, min: 0, max: 2 },
  {
    id: 'phq15_q4',
    questionText:
      'Over the last 4 weeks, how much have you been bothered by menstrual cramps or other problems with your periods? (Choose Not bothered at all if not applicable.)',
    scale: PHQ15_SCALE,
    min: 0,
    max: 2,
  },
  { id: 'phq15_q5', questionText: 'Over the last 4 weeks, how much have you been bothered by headaches?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q6', questionText: 'Over the last 4 weeks, how much have you been bothered by chest pain?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q7', questionText: 'Over the last 4 weeks, how much have you been bothered by dizziness?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q8', questionText: 'Over the last 4 weeks, how much have you been bothered by fainting spells?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q9', questionText: 'Over the last 4 weeks, how much have you been bothered by feeling your heart pound or race?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q10', questionText: 'Over the last 4 weeks, how much have you been bothered by shortness of breath?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q11', questionText: 'Over the last 4 weeks, how much have you been bothered by constipation, loose bowels, or diarrhea?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q12', questionText: 'Over the last 4 weeks, how much have you been bothered by nausea, gas, or indigestion?', scale: PHQ15_SCALE, min: 0, max: 2 },
  {
    id: 'phq15_q13',
    questionText:
      'Over the last 4 weeks, how much have you been bothered by pain or problems during sexual intercourse or lack of sexual interest? (Choose Not bothered at all if not applicable.)',
    scale: PHQ15_SCALE,
    min: 0,
    max: 2,
  },
  { id: 'phq15_q14', questionText: 'Over the last 4 weeks, how much have you been bothered by feeling tired or having low energy?', scale: PHQ15_SCALE, min: 0, max: 2 },
  { id: 'phq15_q15', questionText: 'Over the last 4 weeks, how much have you been bothered by trouble sleeping?', scale: PHQ15_SCALE, min: 0, max: 2 },
];

// --- PSS-10 (Cohen et al.): past month, 0–4; items 4,5,7,8 reversed ---
const PSS10_SCALE = ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'];

export const PSS10_QUESTIONS: IntegrativeStandardizedQuestion[] = [
  { id: 'pss10_q1', questionText: 'In the last month, how often have you been upset because of something that happened unexpectedly?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q2', questionText: 'In the last month, how often have you felt that you were unable to control the important things in your life?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q3', questionText: 'In the last month, how often have you felt nervous and stressed?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q4', questionText: 'In the last month, how often have you felt confident about your ability to handle your personal problems?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q5', questionText: 'In the last month, how often have you felt that things were going your way?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q6', questionText: 'In the last month, how often have you found that you could not cope with all the things you had to do?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q7', questionText: 'In the last month, how often have you been able to control irritations in your life?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q8', questionText: 'In the last month, how often have you felt that you were on top of things?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q9', questionText: 'In the last month, how often have you been angered because of things that happened outside your control?', scale: PSS10_SCALE, min: 0, max: 4 },
  { id: 'pss10_q10', questionText: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?', scale: PSS10_SCALE, min: 0, max: 4 },
];
