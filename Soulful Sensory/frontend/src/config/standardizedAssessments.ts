/**
 * Standardized assessment questions for admin display (read-only).
 * Actual questions and scoring are in the backend.
 */

export interface StandardizedQuestionDisplay {
  id: string;
  questionText: string;
  scale: string[];
}

export const PHQ9_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'phq9_q1', questionText: 'Little interest or pleasure in doing things', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q2', questionText: 'Feeling down, depressed, or hopeless', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q3', questionText: 'Trouble falling or staying asleep, or sleeping too much', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q4', questionText: 'Feeling tired or having little energy', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q5', questionText: 'Poor appetite or overeating', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q6', questionText: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q7', questionText: 'Trouble concentrating on things, such as reading the newspaper or watching television', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q8', questionText: 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq9_q9', questionText: 'Thoughts that you would be better off dead or of hurting yourself in some way', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
];

export const GAD7_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'gad7_q1', questionText: 'Feeling nervous, anxious, or on edge', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q2', questionText: 'Not being able to stop or control worrying', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q3', questionText: 'Worrying too much about different things', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q4', questionText: 'Trouble relaxing', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q5', questionText: "Being so restless that it's hard to sit still", scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q6', questionText: 'Becoming easily annoyed or irritable', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad7_q7', questionText: 'Feeling afraid as if something awful might happen', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
];

export const PSS4_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'pss4_q1', questionText: 'In the last month, how often have you felt that you were unable to control the important things in your life?', scale: ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'] },
  { id: 'pss4_q2', questionText: 'In the last month, how often have you felt confident about your ability to handle your personal problems?', scale: ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'] },
  { id: 'pss4_q3', questionText: 'In the last month, how often have you felt that things were going your way?', scale: ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'] },
  { id: 'pss4_q4', questionText: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?', scale: ['Never', 'Almost never', 'Sometimes', 'Fairly often', 'Very often'] },
];

export const WHO5_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'who5_q1', questionText: 'I have felt cheerful and in good spirits', scale: ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'] },
  { id: 'who5_q2', questionText: 'I have felt calm and relaxed', scale: ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'] },
  { id: 'who5_q3', questionText: 'I have felt active and vigorous', scale: ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'] },
  { id: 'who5_q4', questionText: 'I woke up feeling fresh and rested', scale: ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'] },
  { id: 'who5_q5', questionText: 'My daily life has been filled with things that interest me', scale: ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'] },
];

export const K10_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'k10_q1', questionText: 'In the past 30 days, how often did you feel tired out for no good reason?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q2', questionText: 'In the past 30 days, how often did you feel nervous?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q3', questionText: 'In the past 30 days, how often did you feel so nervous that nothing could calm you down?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q4', questionText: 'In the past 30 days, how often did you feel hopeless?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q5', questionText: 'In the past 30 days, how often did you feel restless or fidgety?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q6', questionText: 'In the past 30 days, how often did you feel so restless you could not sit still?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q7', questionText: 'In the past 30 days, how often did you feel depressed?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q8', questionText: 'In the past 30 days, how often did you feel that everything was an effort?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q9', questionText: 'In the past 30 days, how often did you feel so sad that nothing could cheer you up?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
  { id: 'k10_q10', questionText: 'In the past 30 days, how often did you feel worthless?', scale: ['None of the time', 'A little', 'Some', 'Most', 'All of the time'] },
];

export const CDRISC10_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'cdrisc_q1', questionText: 'I am able to adapt when changes occur', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q2', questionText: 'I can deal with whatever comes', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q3', questionText: 'I try to see the humorous side of things when I am faced with problems', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q4', questionText: 'Having to cope with stress can make me stronger', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q5', questionText: 'I tend to bounce back after illness, injury, or other hardships', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q6', questionText: 'I believe I can achieve my goals even when there are obstacles', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q7', questionText: 'Under pressure, I stay focused and think clearly', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q8', questionText: 'I am not easily discouraged by failure', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q9', questionText: "I think of myself as a strong person when dealing with life's challenges", scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
  { id: 'cdrisc_q10', questionText: 'I am able to handle unpleasant or painful feelings like sadness, fear, and anger', scale: ['Not true at all', 'Rarely true', 'Sometimes true', 'Often true', 'True nearly all the time'] },
];

export const ROSENBERG_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'rosenberg_q1', questionText: 'On the whole, I am satisfied with myself', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q2', questionText: 'At times, I think I am no good at all', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q3', questionText: 'I feel that I have a number of good qualities', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q4', questionText: 'I am able to do things as well as most other people', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q5', questionText: 'I feel I do not have much to be proud of', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q6', questionText: 'I certainly feel useless at times', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q7', questionText: "I feel that I'm a person of worth, at least on an equal plane with others", scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q8', questionText: 'I wish I could have more respect for myself', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q9', questionText: 'All in all, I am inclined to feel that I am a failure', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
  { id: 'rosenberg_q10', questionText: 'I take a positive attitude toward myself', scale: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'] },
];

export const PCL5_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'pcl5_q1', questionText: 'Repeated, disturbing, and unwanted memories of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q2', questionText: 'Repeated, disturbing dreams of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q3', questionText: 'Suddenly feeling or acting as if the stressful experience were actually happening again?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q4', questionText: 'Feeling very upset when something reminded you of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q5', questionText: 'Having strong physical reactions when something reminded you of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q6', questionText: 'Avoiding memories, thoughts, or feelings related to the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q7', questionText: 'Avoiding external reminders of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q8', questionText: 'Trouble remembering important parts of the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q9', questionText: 'Having strong negative beliefs about yourself, other people, or the world?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q10', questionText: 'Blaming yourself or someone else for the stressful experience?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q11', questionText: 'Having strong negative feelings such as fear, horror, anger, guilt, or shame?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q12', questionText: 'Loss of interest in activities that you used to enjoy?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q13', questionText: 'Feeling distant or cut off from other people?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q14', questionText: 'Trouble experiencing positive feelings?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q15', questionText: 'Irritable behavior, angry outbursts, or acting aggressively?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q16', questionText: 'Taking too many risks or doing things that could cause you harm?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q17', questionText: 'Being "super-alert" or watchful or on guard?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q18', questionText: 'Feeling jumpy or easily startled?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q19', questionText: 'Having difficulty concentrating?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
  { id: 'pcl5_q20', questionText: 'Trouble falling or staying asleep?', scale: ['Not at all', 'A little bit', 'Moderately', 'Quite a bit', 'Extremely'] },
];

export const ACE_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'ace_q1', questionText: 'Did a parent or adult swear at you, insult you, put you down, or act in a way that made you afraid of being physically hurt?', scale: ['No', 'Yes'] },
  { id: 'ace_q2', questionText: 'Did a parent or adult push, grab, slap, throw something at you, or hit you hard enough to leave marks?', scale: ['No', 'Yes'] },
  { id: 'ace_q3', questionText: 'Did an adult or person at least 5 years older touch or fondle you sexually, or attempt or have sexual intercourse with you?', scale: ['No', 'Yes'] },
  { id: 'ace_q4', questionText: 'Did you feel that no one in your family loved you or thought you were special?', scale: ['No', 'Yes'] },
  { id: 'ace_q5', questionText: 'Did you lack enough food, have to wear dirty clothes, have no one to protect you, or have parents too drunk or high to care for you?', scale: ['No', 'Yes'] },
  { id: 'ace_q6', questionText: 'Were your parents ever separated or divorced?', scale: ['No', 'Yes'] },
  { id: 'ace_q7', questionText: 'Was your mother or stepmother pushed, grabbed, slapped, kicked, hit, or threatened with a weapon?', scale: ['No', 'Yes'] },
  { id: 'ace_q8', questionText: 'Did you live with a problem drinker, alcoholic, or drug user?', scale: ['No', 'Yes'] },
  { id: 'ace_q9', questionText: 'Was a household member depressed, mentally ill, or did anyone attempt suicide?', scale: ['No', 'Yes'] },
  { id: 'ace_q10', questionText: 'Did a household member go to prison?', scale: ['No', 'Yes'] },
];

export const EQ5D_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'eq5d_q1', questionText: 'Mobility: Walking about', scale: ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'] },
  { id: 'eq5d_q2', questionText: 'Self-care: Washing or dressing yourself', scale: ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'] },
  { id: 'eq5d_q3', questionText: 'Usual activities: Work, study, housework, family or leisure', scale: ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'] },
  { id: 'eq5d_q4', questionText: 'Pain/Discomfort', scale: ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'] },
  { id: 'eq5d_q5', questionText: 'Anxiety/Depression', scale: ['No problems', 'Slight problems', 'Moderate problems', 'Severe problems', 'Unable / Extreme problems'] },
];

export const STANDARDIZED_QUESTIONS = {
  phq9: PHQ9_QUESTIONS,
  gad7: GAD7_QUESTIONS,
  pss4: PSS4_QUESTIONS,
  who5: WHO5_QUESTIONS,
  k10: K10_QUESTIONS,
  cdrisc10: CDRISC10_QUESTIONS,
  rosenberg: ROSENBERG_QUESTIONS,
  pcl5: PCL5_QUESTIONS,
  ace: ACE_QUESTIONS,
  eq5d: EQ5D_QUESTIONS,
} as const;
