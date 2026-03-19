/**
 * Standardized clinical assessments with validated questions.
 * These are fixed and should not be edited by admins.
 */

export interface StandardizedQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
}

// PHQ-9: 0-3 scale (Not at all, Several days, More than half the days, Nearly every day)
const PHQ9_SCALE = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];

export const PHQ9_QUESTIONS: StandardizedQuestion[] = [
  { id: 'phq9_q1', questionText: 'Little interest or pleasure in doing things', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q2', questionText: 'Feeling down, depressed, or hopeless', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q3', questionText: 'Trouble falling or staying asleep, or sleeping too much', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q4', questionText: 'Feeling tired or having little energy', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q5', questionText: 'Poor appetite or overeating', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q6', questionText: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q7', questionText: 'Trouble concentrating on things, such as reading the newspaper or watching television', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q8', questionText: 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq9_q9', questionText: 'Thoughts that you would be better off dead or of hurting yourself in some way', scale: PHQ9_SCALE, min: 0, max: 3 },
];

// GAD-7: 0-3 scale (Same as PHQ-9)
export const GAD7_QUESTIONS: StandardizedQuestion[] = [
  { id: 'gad7_q1', questionText: 'Feeling nervous, anxious, or on edge', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q2', questionText: 'Not being able to stop or control worrying', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q3', questionText: 'Worrying too much about different things', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q4', questionText: 'Trouble relaxing', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q5', questionText: 'Being so restless that it\'s hard to sit still', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q6', questionText: 'Becoming easily annoyed or irritable', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad7_q7', questionText: 'Feeling afraid as if something awful might happen', scale: PHQ9_SCALE, min: 0, max: 3 },
];

// PSS-4: 0-4 scale (Never, Almost never, Sometimes, Fairly often, Very often)
const PSS4_SCALE = ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'];

export const PSS4_QUESTIONS: StandardizedQuestion[] = [
  { id: 'pss4_q1', questionText: 'In the last month, how often have you felt that you were unable to control the important things in your life?', scale: PSS4_SCALE, min: 0, max: 4 },
  { id: 'pss4_q2', questionText: 'In the last month, how often have you felt confident about your ability to handle your personal problems?', scale: PSS4_SCALE, min: 0, max: 4 },
  { id: 'pss4_q3', questionText: 'In the last month, how often have you felt that things were going your way?', scale: PSS4_SCALE, min: 0, max: 4 },
  { id: 'pss4_q4', questionText: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?', scale: PSS4_SCALE, min: 0, max: 4 },
];

// WHO-5: 0-5 scale. Index 0 = At no time (worst), Index 5 = All of the time (best)
const WHO5_SCALE = ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'];

export const WHO5_QUESTIONS: StandardizedQuestion[] = [
  { id: 'who5_q1', questionText: 'I have felt cheerful and in good spirits', scale: WHO5_SCALE, min: 0, max: 5 },
  { id: 'who5_q2', questionText: 'I have felt calm and relaxed', scale: WHO5_SCALE, min: 0, max: 5 },
  { id: 'who5_q3', questionText: 'I have felt active and vigorous', scale: WHO5_SCALE, min: 0, max: 5 },
  { id: 'who5_q4', questionText: 'I woke up feeling fresh and rested', scale: WHO5_SCALE, min: 0, max: 5 },
  { id: 'who5_q5', questionText: 'My daily life has been filled with things that interest me', scale: WHO5_SCALE, min: 0, max: 5 },
];

// K10: 1-5 scale (None of the time, A little, Some, Most, All of the time)
const K10_SCALE = ['None of the time', 'A little of the time', 'Some of the time', 'Most of the time', 'All of the time'];

export const K10_QUESTIONS: StandardizedQuestion[] = [
  { id: 'k10_q1', questionText: 'In the past 30 days, how often did you feel tired out for no good reason?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q2', questionText: 'In the past 30 days, how often did you feel nervous?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q3', questionText: 'In the past 30 days, how often did you feel so nervous that nothing could calm you down?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q4', questionText: 'In the past 30 days, how often did you feel hopeless?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q5', questionText: 'In the past 30 days, how often did you feel restless or fidgety?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q6', questionText: 'In the past 30 days, how often did you feel so restless you could not sit still?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q7', questionText: 'In the past 30 days, how often did you feel depressed?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q8', questionText: 'In the past 30 days, how often did you feel that everything was an effort?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q9', questionText: 'In the past 30 days, how often did you feel so sad that nothing could cheer you up?', scale: K10_SCALE, min: 1, max: 5 },
  { id: 'k10_q10', questionText: 'In the past 30 days, how often did you feel worthless?', scale: K10_SCALE, min: 1, max: 5 },
];

// CD-RISC-10: 0-4 scale (Not true at all → True nearly all the time)
const CDRISC_SCALE = ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'];

export const CDRISC10_QUESTIONS: StandardizedQuestion[] = [
  { id: 'cdrisc_q1', questionText: 'I am able to adapt when changes occur', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q2', questionText: 'I can deal with whatever comes', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q3', questionText: 'I try to see the humorous side of things when I am faced with problems', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q4', questionText: 'Having to cope with stress can make me stronger', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q5', questionText: 'I tend to bounce back after illness, injury, or other hardships', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q6', questionText: 'I believe I can achieve my goals even when there are obstacles', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q7', questionText: 'Under pressure, I stay focused and think clearly', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q8', questionText: 'I am not easily discouraged by failure', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q9', questionText: 'I think of myself as a strong person when dealing with life\'s challenges', scale: CDRISC_SCALE, min: 0, max: 4 },
  { id: 'cdrisc_q10', questionText: 'I am able to handle unpleasant or painful feelings like sadness, fear, and anger', scale: CDRISC_SCALE, min: 0, max: 4 },
];

// Rosenberg: 0-3 scale (Strongly disagree → Strongly agree)
const ROSENBERG_SCALE = ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'];

export const ROSENBERG_QUESTIONS: StandardizedQuestion[] = [
  { id: 'rosenberg_q1', questionText: 'On the whole, I am satisfied with myself', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q2', questionText: 'At times, I think I am no good at all', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q3', questionText: 'I feel that I have a number of good qualities', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q4', questionText: 'I am able to do things as well as most other people', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q5', questionText: 'I feel I do not have much to be proud of', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q6', questionText: 'I certainly feel useless at times', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q7', questionText: 'I feel that I\'m a person of worth, at least on an equal plane with others', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q8', questionText: 'I wish I could have more respect for myself', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q9', questionText: 'All in all, I am inclined to feel that I am a failure', scale: ROSENBERG_SCALE, min: 0, max: 3 },
  { id: 'rosenberg_q10', questionText: 'I take a positive attitude toward myself', scale: ROSENBERG_SCALE, min: 0, max: 3 },
];

// PCL-5: 0-4 scale (Not at all → Extremely)
const PCL5_SCALE = ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'];

export const PCL5_QUESTIONS: StandardizedQuestion[] = [
  { id: 'pcl5_q1', questionText: 'Repeated, disturbing, and unwanted memories of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q2', questionText: 'Repeated, disturbing dreams of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q3', questionText: 'Suddenly feeling or acting as if the stressful experience were actually happening again?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q4', questionText: 'Feeling very upset when something reminded you of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q5', questionText: 'Having strong physical reactions when something reminded you of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q6', questionText: 'Avoiding memories, thoughts, or feelings related to the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q7', questionText: 'Avoiding external reminders of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q8', questionText: 'Trouble remembering important parts of the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q9', questionText: 'Having strong negative beliefs about yourself, other people, or the world?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q10', questionText: 'Blaming yourself or someone else for the stressful experience?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q11', questionText: 'Having strong negative feelings such as fear, horror, anger, guilt, or shame?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q12', questionText: 'Loss of interest in activities that you used to enjoy?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q13', questionText: 'Feeling distant or cut off from other people?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q14', questionText: 'Trouble experiencing positive feelings?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q15', questionText: 'Irritable behavior, angry outbursts, or acting aggressively?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q16', questionText: 'Taking too many risks or doing things that could cause you harm?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q17', questionText: 'Being "super-alert" or watchful or on guard?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q18', questionText: 'Feeling jumpy or easily startled?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q19', questionText: 'Having difficulty concentrating?', scale: PCL5_SCALE, min: 0, max: 4 },
  { id: 'pcl5_q20', questionText: 'Trouble falling or staying asleep?', scale: PCL5_SCALE, min: 0, max: 4 },
];

// ACE: 0-1 scale (No, Yes)
const ACE_SCALE = ['No', 'Yes'];

export const ACE_QUESTIONS: StandardizedQuestion[] = [
  { id: 'ace_q1', questionText: 'Did a parent or adult in your household swear at you, insult you, put you down, or act in a way that made you afraid of being physically hurt?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q2', questionText: 'Did a parent or adult push, grab, slap, throw something at you, or hit you hard enough to leave marks or cause injury?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q3', questionText: 'Did an adult or person at least 5 years older touch or fondle you sexually, or attempt or have sexual intercourse with you?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q4', questionText: 'Did you feel that no one in your family loved you or thought you were special, or that your family didn\'t support each other?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q5', questionText: 'Did you lack enough food, have to wear dirty clothes, have no one to protect you, or have parents too drunk or high to care for you?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q6', questionText: 'Were your parents ever separated or divorced?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q7', questionText: 'Was your mother or stepmother pushed, grabbed, slapped, kicked, hit, or threatened with a weapon?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q8', questionText: 'Did you live with a problem drinker, alcoholic, or drug user?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q9', questionText: 'Was a household member depressed, mentally ill, or did anyone attempt suicide?', scale: ACE_SCALE, min: 0, max: 1 },
  { id: 'ace_q10', questionText: 'Did a household member go to prison?', scale: ACE_SCALE, min: 0, max: 1 },
];

// EQ-5D-5L: 1-5 scale (No problems → Extreme problems / Unable)
const EQ5D_SCALE = ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'];

export const EQ5D_QUESTIONS: StandardizedQuestion[] = [
  { id: 'eq5d_q1', questionText: 'Mobility: Walking about', scale: EQ5D_SCALE, min: 1, max: 5 },
  { id: 'eq5d_q2', questionText: 'Self-care: Washing or dressing yourself', scale: EQ5D_SCALE, min: 1, max: 5 },
  { id: 'eq5d_q3', questionText: 'Usual activities: Work, study, housework, family or leisure', scale: EQ5D_SCALE, min: 1, max: 5 },
  { id: 'eq5d_q4', questionText: 'Pain/Discomfort', scale: EQ5D_SCALE, min: 1, max: 5 },
  { id: 'eq5d_q5', questionText: 'Anxiety/Depression', scale: EQ5D_SCALE, min: 1, max: 5 },
];

export function getQuestionsForAssessment(assessmentId: string): StandardizedQuestion[] {
  switch (assessmentId) {
    case 'phq9': return PHQ9_QUESTIONS;
    case 'gad7': return GAD7_QUESTIONS;
    case 'pss4': return PSS4_QUESTIONS;
    case 'who5': return WHO5_QUESTIONS;
    case 'k10': return K10_QUESTIONS;
    case 'cdrisc10': return CDRISC10_QUESTIONS;
    case 'rosenberg': return ROSENBERG_QUESTIONS;
    case 'pcl5': return PCL5_QUESTIONS;
    case 'ace': return ACE_QUESTIONS;
    case 'eq5d': return EQ5D_QUESTIONS;
    default: return [];
  }
}
