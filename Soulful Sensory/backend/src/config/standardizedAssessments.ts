/**
 * Standardized clinical assessments with validated questions.
 * These are fixed and should not be edited by admins.
 */

import {
  SWLS_QUESTIONS,
  DASS21_QUESTIONS,
  SCOFF_QUESTIONS,
  AUDITC_QUESTIONS,
  CAGE_QUESTIONS,
  STOPBANG_QUESTIONS,
  CESD20_QUESTIONS,
  TIPI_QUESTIONS,
  PCPTSD5_QUESTIONS,
  AUDIT10_QUESTIONS,
  MINIPIP20_QUESTIONS,
  PHQ15_QUESTIONS,
  PSS10_QUESTIONS,
} from './integrativeAssessments';
import { SPQ35_QUESTIONS } from './spq35Assessments';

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

// AQ-10: 0-3 scale (Definitely disagree, Slightly disagree, Slightly agree, Definitely agree). Score 1 for "autistic" response.
const AQ10_SCALE = ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'];

export const AQ10_QUESTIONS: StandardizedQuestion[] = [
  { id: 'aq10_q1', questionText: 'I often notice small sounds when others do not', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q2', questionText: "When I'm reading a story, I find it difficult to work out the characters' intentions", scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q3', questionText: 'I find it easy to "read between the lines" when someone is talking to me', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q4', questionText: 'I usually concentrate more on the whole picture, rather than the small details', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q5', questionText: 'I know how to tell if someone listening to me is getting bored', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q6', questionText: 'I find it easy to do more than one thing at once', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q7', questionText: 'I find it easy to work out what someone is thinking or feeling just by looking at their face', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q8', questionText: 'If there is an interruption, I can switch back to what I was doing very quickly', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q9', questionText: 'I like to collect information about categories of things', scale: AQ10_SCALE, min: 0, max: 3 },
  { id: 'aq10_q10', questionText: "I find it difficult to work out people's intentions", scale: AQ10_SCALE, min: 0, max: 3 },
];

// ISI (Insomnia Severity Index): 0-4 scale (None, Mild, Moderate, Severe, Very Severe)
const ISI_SCALE = ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'];

export const ISI_QUESTIONS: StandardizedQuestion[] = [
  { id: 'isi_q1', questionText: 'Difficulty falling asleep', scale: ISI_SCALE, min: 0, max: 4 },
  { id: 'isi_q2', questionText: 'Difficulty staying asleep', scale: ISI_SCALE, min: 0, max: 4 },
  { id: 'isi_q3', questionText: 'Problem waking up too early', scale: ISI_SCALE, min: 0, max: 4 },
  { id: 'isi_q4', questionText: 'How satisfied are you with your current sleep pattern?', scale: ['Very satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very dissatisfied'], min: 0, max: 4 },
  { id: 'isi_q5', questionText: 'How noticeable to others is your sleep problem in terms of impairing quality of life?', scale: ISI_SCALE, min: 0, max: 4 },
  { id: 'isi_q6', questionText: 'How worried/distressed are you about your current sleep problem?', scale: ISI_SCALE, min: 0, max: 4 },
  { id: 'isi_q7', questionText: 'To what extent does your sleep problem interfere with daily functioning?', scale: ISI_SCALE, min: 0, max: 4 },
];

// PHQ-2: 2 items, same scale as PHQ-9 (items 1 and 2)
export const PHQ2_QUESTIONS: StandardizedQuestion[] = [
  { id: 'phq2_q1', questionText: 'Little interest or pleasure in doing things', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'phq2_q2', questionText: 'Feeling down, depressed, or hopeless', scale: PHQ9_SCALE, min: 0, max: 3 },
];

// GAD-2: 2 items, same scale as GAD-7 (items 1 and 2)
export const GAD2_QUESTIONS: StandardizedQuestion[] = [
  { id: 'gad2_q1', questionText: 'Feeling nervous, anxious, or on edge', scale: PHQ9_SCALE, min: 0, max: 3 },
  { id: 'gad2_q2', questionText: 'Not being able to stop or control worrying', scale: PHQ9_SCALE, min: 0, max: 3 },
];

// CAT-Q (Camouflaging Autistic Traits Questionnaire): 1-7 scale (Strongly disagree to Strongly agree). Hull et al.
const CATQ_SCALE = ['Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neither agree nor disagree', 'Somewhat agree', 'Agree', 'Strongly agree'];

export const CATQ_QUESTIONS: StandardizedQuestion[] = [
  { id: 'catq_q1', questionText: 'When I am interacting with someone, I deliberately copy their body language or facial expressions', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q2', questionText: 'I monitor my body language or facial expressions so that I appear relaxed', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q3', questionText: 'I rarely feel the need to put on an act in order to get through a social situation', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q4', questionText: 'I have developed a script to follow in social situations (for example, a list of questions or topics of conversation)', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q5', questionText: 'I will repeat phrases that I have heard others say in the exact same way that I first heard them', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q6', questionText: 'I adjust my body language or facial expressions so that I appear interested by the person I am interacting with', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q7', questionText: "In social situations, I feel like I'm 'performing' rather than being myself", scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q8', questionText: 'In my own social interactions, I use behaviours that I have learned from watching other people interacting', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q9', questionText: 'I always think about the impression I make on other people', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q10', questionText: 'I need the support of other people in order to socialise', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q11', questionText: 'I practice my facial expressions and body language to make sure they look natural', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q12', questionText: "I don't feel the need to make eye contact with other people if I don't want to", scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q13', questionText: 'I have to force myself to interact with people when I am in social situations', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q14', questionText: 'I have tried to improve my understanding of social skills by watching other people', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q15', questionText: 'I monitor my body language or facial expressions so that I appear interested by the person I am interacting with', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q16', questionText: 'When in social situations, I try to find ways to avoid interacting with others', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q17', questionText: 'I have researched the rules of social interactions (for example, by studying psychology or reading books on human behaviour) to improve my own social skills', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q18', questionText: 'I am always aware of the impression I make on other people', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q19', questionText: 'I feel free to be myself when I am with other people', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q20', questionText: 'I learn how people use their bodies and faces to interact by watching television or films, or by reading fiction', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q21', questionText: 'I adjust my body language or facial expressions so that I appear relaxed', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q22', questionText: 'When talking to other people, I feel like the conversation flows naturally', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q23', questionText: 'I have spent time learning social skills from television shows and films, and try to use these in my interactions', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q24', questionText: 'In social interactions, I do not pay attention to what my face or body are doing', scale: CATQ_SCALE, min: 1, max: 7 },
  { id: 'catq_q25', questionText: "In social situations, I feel like I am pretending to be 'normal'", scale: CATQ_SCALE, min: 1, max: 7 },
];

// RAADS-14: 0-3 scale (True now and when young, True only now, True only when I was younger, Never true)
const RAADS14_SCALE = ['True now and when young', 'True only now', 'True only when I was younger', 'Never true'];

export const RAADS14_QUESTIONS: StandardizedQuestion[] = [
  { id: 'raads14_q1', questionText: 'It is difficult for me to understand how other people are feeling when we are talking', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q2', questionText: 'Some ordinary textures that do not bother others feel very offensive when they touch my skin', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q3', questionText: 'It is very difficult for me to work and function in groups', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q4', questionText: 'It is difficult to figure out what other people expect of me', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q5', questionText: "I often don't know how to act in social situations", scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q6', questionText: 'I can chat and make small talk with people', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q7', questionText: 'When I feel overwhelmed by my senses, I have to isolate myself to shut them down', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q8', questionText: 'How to make friends and socialize is a mystery to me', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q9', questionText: 'When talking to someone, I have a hard time telling when it is my turn to talk or to listen', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q10', questionText: 'Sometimes I have to cover my ears to block out painful noises (like vacuum cleaners or people talking too much or too loudly)', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q11', questionText: 'It can be very hard to read someone\'s face, hand, and body movements when we are talking', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q12', questionText: 'I focus on details rather than the overall idea', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q13', questionText: 'I take things too literally, so I often miss what people are trying to say', scale: RAADS14_SCALE, min: 0, max: 3 },
  { id: 'raads14_q14', questionText: 'I get extremely upset when the way I like to do things is suddenly changed', scale: RAADS14_SCALE, min: 0, max: 3 },
];

// SPSQ-10: 10-item brief sensory sensitivity scale, 0-6 scale
const SPSQ10_SCALE = ['Not at all', 'Slightly', 'A little', 'Moderately', 'Quite a bit', 'Very much', 'Extremely'];

export const SPSQ10_QUESTIONS: StandardizedQuestion[] = [
  { id: 'spsq10_q1', questionText: 'I notice subtle sensory stimuli that others seem to miss', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q2', questionText: 'Sensory input (sounds, lights, textures) affects my emotional state strongly', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q3', questionText: 'I experience discomfort from certain textures, sounds, or lights', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q4', questionText: 'I feel overwhelmed when there is a lot of sensory input at once', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q5', questionText: 'I am more sensitive to sensory stimuli than most people I know', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q6', questionText: 'Unexpected or sudden sensory input can startle or distress me', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q7', questionText: 'I need to limit my exposure to certain environments due to sensory sensitivity', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q8', questionText: 'Sensory experiences can make me feel irritable or anxious', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q9', questionText: 'I am easily overstimulated by busy or noisy environments', scale: SPSQ10_SCALE, min: 0, max: 6 },
  { id: 'spsq10_q10', questionText: 'After intense sensory experiences, I need time to recover', scale: SPSQ10_SCALE, min: 0, max: 6 },
];

// Sensory overload brief: 5 items, custom scale (0-4 or similar)
const OVERLOAD_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];

export const OVERLOAD_QUESTIONS: StandardizedQuestion[] = [
  { id: 'overload_q1', questionText: 'I feel overwhelmed by sensory input (sounds, lights, textures) often', scale: OVERLOAD_SCALE, min: 0, max: 4 },
  { id: 'overload_q2', questionText: 'I need to avoid certain environments due to sensory overload', scale: OVERLOAD_SCALE, min: 0, max: 4 },
  { id: 'overload_q3', questionText: 'After busy environments I need significant recovery time', scale: OVERLOAD_SCALE, min: 0, max: 4 },
  { id: 'overload_q4', questionText: 'Sensory input affects my ability to concentrate', scale: OVERLOAD_SCALE, min: 0, max: 4 },
  { id: 'overload_q5', questionText: 'I experience sensory overload at least weekly', scale: OVERLOAD_SCALE, min: 0, max: 4 },
];

const GSQ30_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];
export const GSQ30_QUESTIONS: StandardizedQuestion[] = [
  { id: 'gsq30_q1', questionText: 'I am unusually bothered by background noise in busy places', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q2', questionText: 'I can miss important sounds unless they are very strong', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q3', questionText: 'Bright or flickering lights can quickly overwhelm me', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q4', questionText: 'I may not notice visual changes that others pick up quickly', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q5', questionText: 'Certain clothing textures feel unbearable to me', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q6', questionText: 'I may not notice minor injuries or physical discomfort right away', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q7', questionText: 'Strong smells can trigger stress or nausea for me', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q8', questionText: 'I may not notice subtle odors that others detect', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q9', questionText: 'Food textures can be more intense for me than for most people', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q10', questionText: 'I often need very strong flavor before I can taste it clearly', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q11', questionText: 'Light touch can feel distracting or painful', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q12', questionText: 'I may miss gentle touch unless it is repeated', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q13', questionText: 'Unexpected movement (e.g., elevators, escalators) can dysregulate me', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q14', questionText: 'I may not notice movement cues until they become strong', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q15', questionText: 'I feel overloaded in crowded social environments', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q16', questionText: 'I can seem disconnected from social sensory cues in groups', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q17', questionText: 'Multiple simultaneous sounds make it hard for me to function', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q18', questionText: 'I need stronger-than-average volume to register speech clearly', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q19', questionText: 'Busy visual scenes tire me quickly', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q20', questionText: 'I may overlook details in my environment unless prompted', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q21', questionText: 'I avoid some environments because of sensory overload risk', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q22', questionText: 'I can need very strong sensory input to stay alert', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q23', questionText: 'Sudden sensory changes can trigger shutdown or irritability', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q24', questionText: 'I may appear under-responsive until sensory intensity increases', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q25', questionText: 'After high sensory demand, I need significant recovery time', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q26', questionText: 'I often seek extra sensory input (movement, pressure, sound) to regulate', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q27', questionText: 'I am strongly affected by competing sensory channels', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q28', questionText: 'I can miss body cues (e.g., hunger, thirst, fatigue) until they are intense', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q29', questionText: 'Daily routines are influenced by trying to manage sensory load', scale: GSQ30_SCALE, min: 0, max: 4 },
  { id: 'gsq30_q30', questionText: 'Sensory differences significantly affect my day-to-day functioning', scale: GSQ30_SCALE, min: 0, max: 4 },
];

const AASP_SCALE = ['Almost never', 'Seldom', 'Occasionally', 'Frequently', 'Almost always'];
export const AASP_QUESTIONS: StandardizedQuestion[] = [
  { id: 'aasp_q1', questionText: 'I miss subtle sensory cues unless they are obvious', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q2', questionText: 'I seek extra movement or activity to stay focused', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q3', questionText: 'I am easily distracted by sensory input around me', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q4', questionText: 'I avoid places likely to have intense sensory stimulation', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q5', questionText: 'I do not notice sensory discomfort until it becomes intense', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q6', questionText: 'I prefer strong sensory experiences (e.g., deep pressure, loud music, strong flavors)', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q7', questionText: 'I react strongly to unexpected sounds, light, or touch', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q8', questionText: 'I structure my day to reduce sensory demands', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q9', questionText: 'I need repeated cues to notice sensory information', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q10', questionText: 'I use sensory tools or routines to stay regulated', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q11', questionText: 'I feel overloaded faster than others in busy settings', scale: AASP_SCALE, min: 1, max: 5 },
  { id: 'aasp_q12', questionText: 'I avoid activities mainly because of their sensory impact', scale: AASP_SCALE, min: 1, max: 5 },
];

const SPM2_SCALE = ['Never', 'Occasionally', 'Frequently', 'Always'];
export const SPM2_QUESTIONS: StandardizedQuestion[] = [
  { id: 'spm2_q1', questionText: 'Sensory input interferes with my participation in daily tasks', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q2', questionText: 'I have difficulty filtering non-essential sensory information', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q3', questionText: 'I avoid environments due to sensory discomfort', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q4', questionText: 'My sensory responses affect social participation', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q5', questionText: 'I need sensory supports to complete everyday routines', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q6', questionText: 'Unexpected touch, sound, or movement disrupts my functioning', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q7', questionText: 'I miss sensory information needed for planning actions', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q8', questionText: 'I become dysregulated in multisensory settings', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q9', questionText: 'Sensory issues affect my organization or task completion', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q10', questionText: 'I rely on predictable environments to function well', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q11', questionText: 'I need recovery breaks after sensory-heavy activities', scale: SPM2_SCALE, min: 0, max: 3 },
  { id: 'spm2_q12', questionText: 'Sensory differences limit my independence in some situations', scale: SPM2_SCALE, min: 0, max: 3 },
];

const HSPS_SCALE = ['Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neither agree nor disagree', 'Somewhat agree', 'Agree', 'Strongly agree'];
export const HSPS_QUESTIONS: StandardizedQuestion[] = [
  { id: 'hsps_q1', questionText: 'I notice subtle changes in my environment that others miss', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q2', questionText: 'I become overwhelmed when too much happens at once', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q3', questionText: 'Strong sensory experiences affect me deeply', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q4', questionText: 'I need quiet recovery time after busy days', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q5', questionText: 'I am deeply moved by art, music, or nature', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q6', questionText: 'I am easily unsettled by loud noise or chaos', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q7', questionText: 'I tend to think deeply before acting', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q8', questionText: 'I pick up on others\' moods quickly', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q9', questionText: 'Time pressure reduces my performance more than it seems to for others', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q10', questionText: 'I startle easily with sudden changes', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q11', questionText: 'I avoid violent or intensely arousing media', scale: HSPS_SCALE, min: 1, max: 7 },
  { id: 'hsps_q12', questionText: 'My sensitivity influences major lifestyle choices', scale: HSPS_SCALE, min: 1, max: 7 },
];

// Interoception brief: 6 items, based on MAIA (body awareness, noticing sensations, emotional-body connection). 0-5 scale
const INTERO_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Very often', 'Always'];

export const INTERO_QUESTIONS: StandardizedQuestion[] = [
  { id: 'intero_q1', questionText: 'I notice body sensations when I am relaxed or calm', scale: INTERO_SCALE, min: 0, max: 5 },
  { id: 'intero_q2', questionText: 'I notice when my body feels tense or relaxed', scale: INTERO_SCALE, min: 0, max: 5 },
  { id: 'intero_q3', questionText: 'I notice how my body changes when I feel different emotions', scale: INTERO_SCALE, min: 0, max: 5 },
  { id: 'intero_q4', questionText: 'I can pay attention to my breathing or heartbeat without being distracted', scale: INTERO_SCALE, min: 0, max: 5 },
  { id: 'intero_q5', questionText: 'I am aware of how my body feels when I am stressed', scale: INTERO_SCALE, min: 0, max: 5 },
  { id: 'intero_q6', questionText: 'I notice the connection between my physical sensations and my emotional state', scale: INTERO_SCALE, min: 0, max: 5 },
];

// Burnout brief: 5 items, based on MBI-GS (emotional exhaustion, cynicism, efficacy). 0-6 scale
const BURNOUT_SCALE = ['Never', 'A few times a year', 'Once a month', 'A few times a month', 'Once a week', 'A few times a week', 'Every day'];

export const BURNOUT_QUESTIONS: StandardizedQuestion[] = [
  { id: 'burnout_q1', questionText: 'I feel emotionally drained by my work (or daily responsibilities)', scale: BURNOUT_SCALE, min: 0, max: 6 },
  { id: 'burnout_q2', questionText: 'I feel used up at the end of the day', scale: BURNOUT_SCALE, min: 0, max: 6 },
  { id: 'burnout_q3', questionText: 'I have become less interested in my work (or daily activities)', scale: BURNOUT_SCALE, min: 0, max: 6 },
  { id: 'burnout_q4', questionText: 'I have become less enthusiastic about my work (or daily activities)', scale: BURNOUT_SCALE, min: 0, max: 6 },
  { id: 'burnout_q5', questionText: 'I can effectively solve the problems that arise in my work (or daily life)', scale: BURNOUT_SCALE, min: 0, max: 6 },
];

// ASRS Part A (WHO Adult ADHD Self-Report Scale): 6 items, 0-4 scale (Never to Very often). Past 6 months.
const ASRS_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Very often'];

export const ASRS_QUESTIONS: StandardizedQuestion[] = [
  { id: 'asrs_q1', questionText: 'How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?', scale: ASRS_SCALE, min: 0, max: 4 },
  { id: 'asrs_q2', questionText: 'How often do you have difficulty getting things in order when you have to do a task that requires organization?', scale: ASRS_SCALE, min: 0, max: 4 },
  { id: 'asrs_q3', questionText: 'How often do you have problems remembering appointments or obligations?', scale: ASRS_SCALE, min: 0, max: 4 },
  { id: 'asrs_q4', questionText: 'When you have a task that requires a lot of thought, how often do you avoid or delay getting started?', scale: ASRS_SCALE, min: 0, max: 4 },
  { id: 'asrs_q5', questionText: 'How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?', scale: ASRS_SCALE, min: 0, max: 4 },
  { id: 'asrs_q6', questionText: 'How often do you feel overly active and compelled to do things, like you were driven by a motor?', scale: ASRS_SCALE, min: 0, max: 4 },
];

// TAS-20 (Toronto Alexithymia Scale): 20 items, 1-5 scale (Strongly disagree to Strongly agree)
const TAS20_SCALE = ['Strongly disagree', 'Disagree', 'Neither agree nor disagree', 'Agree', 'Strongly agree'];

export const TAS20_QUESTIONS: StandardizedQuestion[] = [
  { id: 'tas20_q1', questionText: 'I am often confused about what emotion I am feeling', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q2', questionText: 'It is difficult for me to find the right words for my feelings', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q3', questionText: 'I have physical sensations that even doctors don\'t understand', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q4', questionText: 'I am able to describe my feelings easily', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q5', questionText: 'I prefer to analyze problems rather than just describe them', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q6', questionText: 'When I am upset, I don\'t know if I am sad, frightened, or angry', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q7', questionText: 'I am often puzzled by sensations in my body', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q8', questionText: 'I prefer to just let things happen rather than to understand why they turned out that way', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q9', questionText: 'I have feelings that I can\'t quite identify', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q10', questionText: 'Being in touch with emotions is essential', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q11', questionText: 'I find it hard to describe how I feel about people', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q12', questionText: 'People tell me to describe my feelings more', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q13', questionText: 'I don\'t know what\'s going on inside me', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q14', questionText: 'I often don\'t know why I am angry', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q15', questionText: 'I prefer to talk to people about their daily activities rather than their feelings', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q16', questionText: 'I prefer to watch "light" entertainment shows rather than psychological dramas', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q17', questionText: 'It is difficult for me to reveal my innermost feelings, even to close friends', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q18', questionText: 'I can feel close to someone, even in moments of silence', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q19', questionText: 'I find examination of my feelings useful in solving personal problems', scale: TAS20_SCALE, min: 1, max: 5 },
  { id: 'tas20_q20', questionText: 'Looking for hidden meanings in movies or plays distracts from their enjoyment', scale: TAS20_SCALE, min: 1, max: 5 },
];

// DERS-16: 16 items, 1-5 scale (Almost never to Almost always)
const DERS16_SCALE = ['Almost never', 'Sometimes', 'About half the time', 'Most of the time', 'Almost always'];

export const DERS16_QUESTIONS: StandardizedQuestion[] = [
  { id: 'ders16_q1', questionText: 'I have difficulty making sense out of my feelings', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q2', questionText: 'When I\'m upset, I become embarrassed for feeling that way', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q3', questionText: 'I have difficulty thinking about anything other than what I\'m thinking about', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q4', questionText: 'When I\'m upset, I have difficulty getting work done', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q5', questionText: 'When I\'m upset, I become out of control', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q6', questionText: 'When I\'m upset, I believe that I will remain that way for a long time', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q7', questionText: 'When I\'m upset, I have difficulty focusing on other things', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q8', questionText: 'When I\'m upset, I feel ashamed at myself for feeling that way', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q9', questionText: 'When I\'m upset, I have difficulty controlling my behaviors', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q10', questionText: 'When I\'m upset, I feel like I can remain in control of my behaviors', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q11', questionText: 'When I\'m upset, I believe that I will end up feeling very depressed', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q12', questionText: 'When I\'m upset, I have difficulty thinking about anything else', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q13', questionText: 'When I\'m upset, I feel out of control', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q14', questionText: 'When I\'m upset, I believe that there is nothing I can do to make myself feel better', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q15', questionText: 'When I\'m upset, I have difficulty concentrating', scale: DERS16_SCALE, min: 1, max: 5 },
  { id: 'ders16_q16', questionText: 'When I\'m upset, I feel guilty for feeling that way', scale: DERS16_SCALE, min: 1, max: 5 },
];

// Mini-SPIN: 3 items, 0-4 scale (Not at all to Extremely)
const MINISPIN_SCALE = ['Not at all', 'A little bit', 'Somewhat', 'Very much', 'Extremely'];

export const MINISPIN_QUESTIONS: StandardizedQuestion[] = [
  { id: 'minispin_q1', questionText: 'Fear of embarrassment causes me to avoid doing things or speaking to people', scale: MINISPIN_SCALE, min: 0, max: 4 },
  { id: 'minispin_q2', questionText: 'I avoid activities in which I am the center of attention', scale: MINISPIN_SCALE, min: 0, max: 4 },
  { id: 'minispin_q3', questionText: 'Being embarrassed or looking stupid are among my worst fears', scale: MINISPIN_SCALE, min: 0, max: 4 },
];

// ASQ (Ask Suicide-Screening Questions): 4 items, Yes/No. Any "yes" = positive screen.
const ASQ_SCALE = ['No', 'Yes'];

export const ASQ_QUESTIONS: StandardizedQuestion[] = [
  { id: 'asq_q1', questionText: 'In the past few weeks, have you wished you were dead?', scale: ASQ_SCALE, min: 0, max: 1 },
  { id: 'asq_q2', questionText: 'In the past few weeks, have you felt that you or your family would be better off if you were dead?', scale: ASQ_SCALE, min: 0, max: 1 },
  { id: 'asq_q3', questionText: 'In the past week, have you been having thoughts about killing yourself?', scale: ASQ_SCALE, min: 0, max: 1 },
  { id: 'asq_q4', questionText: 'Have you ever tried to kill yourself?', scale: ASQ_SCALE, min: 0, max: 1 },
];

// Sheehan Disability Scale: 3 items, 0-10 scale
const SHEEHAN_SCALE = ['0 - Not at all', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10 - Extremely'];

export const SHEEHAN_QUESTIONS: StandardizedQuestion[] = [
  { id: 'sheehan_q1', questionText: 'Work/School: How much have your symptoms disrupted your work or school work?', scale: SHEEHAN_SCALE, min: 0, max: 10 },
  { id: 'sheehan_q2', questionText: 'Social Life: How much have your symptoms disrupted your social life or leisure activities?', scale: SHEEHAN_SCALE, min: 0, max: 10 },
  { id: 'sheehan_q3', questionText: 'Family Life: How much have your symptoms disrupted your family life or home responsibilities?', scale: SHEEHAN_SCALE, min: 0, max: 10 },
];

// DES-T (Dissociative Experiences Scale Taxon): 8 items, 0-100 percentage scale
const DEST_SCALE = ['0%', '10%', '20%', '30%', '40%', '50%', '60%', '70%', '80%', '90%', '100%'];

export const DEST_QUESTIONS: StandardizedQuestion[] = [
  { id: 'dest_q1', questionText: 'Some people have the experience of driving a car and suddenly realizing that they don\'t remember what has happened during all or part of the trip', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q2', questionText: 'Some people have the experience of finding themselves in a place and having no idea how they got there', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q3', questionText: 'Some people have the experience of finding themselves dressed in clothes that they don\'t remember putting on', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q4', questionText: 'Some people have the experience of finding new things among their belongings that they don\'t remember buying', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q5', questionText: 'Some people have the experience of being in a familiar place but finding it strange and unfamiliar', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q6', questionText: 'Some people have the experience of looking at a mirror and not recognizing themselves', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q7', questionText: 'Some people have the experience of feeling that other people, objects, and the world around them are not real', scale: DEST_SCALE, min: 0, max: 10 },
  { id: 'dest_q8', questionText: 'Some people have the experience of feeling that their body does not seem to belong to them', scale: DEST_SCALE, min: 0, max: 10 },
];

// Epworth Sleepiness Scale: 8 items, 0-3 scale. "How likely are you to doze off or fall asleep?"
const EPWORTH_SCALE = ['Would never doze', 'Slight chance', 'Moderate chance', 'High chance'];

export const EPWORTH_QUESTIONS: StandardizedQuestion[] = [
  { id: 'epworth_q1', questionText: 'Sitting and reading', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q2', questionText: 'Watching TV', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q3', questionText: 'Sitting inactive in a public place (e.g., theater or meeting)', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q4', questionText: 'As a passenger in a car for an hour without a break', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q5', questionText: 'Lying down to rest in the afternoon when circumstances permit', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q6', questionText: 'Sitting and talking to someone', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q7', questionText: 'Sitting quietly after a lunch without alcohol', scale: EPWORTH_SCALE, min: 0, max: 3 },
  { id: 'epworth_q8', questionText: 'In a car, while stopped for a few minutes in traffic', scale: EPWORTH_SCALE, min: 0, max: 3 },
];

// Brief Perfectionism Scale (BPS): 8 items, 1-7 scale
const BPS_SCALE = ['Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neither agree nor disagree', 'Somewhat agree', 'Agree', 'Strongly agree'];

export const BPS_QUESTIONS: StandardizedQuestion[] = [
  { id: 'bps_q1', questionText: 'I have high standards for my work', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q2', questionText: 'I am never satisfied with my accomplishments', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q3', questionText: 'I expect the best from myself', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q4', questionText: 'I often feel frustrated when I don\'t meet my high standards', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q5', questionText: 'I must work to my full potential at all times', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q6', questionText: 'I strive to be the best at everything I do', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q7', questionText: 'I feel that people are too demanding of me', scale: BPS_SCALE, min: 1, max: 7 },
  { id: 'bps_q8', questionText: 'I am not satisfied with my work unless it meets my highest standards', scale: BPS_SCALE, min: 1, max: 7 },
];

// RRS-10 (Ruminative Response Scale short form): 10 items, 1-4 scale. Treynor et al.
const RRS10_SCALE = ['Almost never', 'Sometimes', 'Often', 'Almost always'];

export const RRS10_QUESTIONS: StandardizedQuestion[] = [
  { id: 'rrs10_q1', questionText: 'I think "Why do I always react this way?"', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q2', questionText: 'I think about my feelings of fatigue and achiness', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q3', questionText: 'I think "I won\'t be able to get my work done if I don\'t snap out of this"', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q4', questionText: 'I think "Why can\'t I handle things better?"', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q5', questionText: 'I think "Why do I have problems other people don\'t have?"', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q6', questionText: 'I think "What am I doing to deserve this?"', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q7', questionText: 'I analyze my personality to try to understand why I feel depressed', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q8', questionText: 'I go away by myself and think about why I feel this way', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q9', questionText: 'I write down what I am thinking and analyze it', scale: RRS10_SCALE, min: 1, max: 4 },
  { id: 'rrs10_q10', questionText: 'I think about how hard it is to concentrate', scale: RRS10_SCALE, min: 1, max: 4 },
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
    case 'ace': return ACE_QUESTIONS;
    case 'aq10': return AQ10_QUESTIONS;
    case 'isi': return ISI_QUESTIONS;
    case 'phq2': return PHQ2_QUESTIONS;
    case 'gad2': return GAD2_QUESTIONS;
    case 'catq': return CATQ_QUESTIONS;
    case 'raads14': return RAADS14_QUESTIONS;
    case 'spsq10': return SPSQ10_QUESTIONS;
    case 'overload': return OVERLOAD_QUESTIONS;
    case 'spq35': return SPQ35_QUESTIONS as StandardizedQuestion[];
    case 'gsq30': return GSQ30_QUESTIONS;
    case 'aasp': return AASP_QUESTIONS;
    case 'spm2': return SPM2_QUESTIONS;
    case 'hsps': return HSPS_QUESTIONS;
    case 'intero': return INTERO_QUESTIONS;
    case 'burnout': return BURNOUT_QUESTIONS;
    case 'asrs': return ASRS_QUESTIONS;
    case 'tas20': return TAS20_QUESTIONS;
    case 'ders16': return DERS16_QUESTIONS;
    case 'minispin': return MINISPIN_QUESTIONS;
    case 'asq': return ASQ_QUESTIONS;
    case 'sheehan': return SHEEHAN_QUESTIONS;
    case 'dest': return DEST_QUESTIONS;
    case 'epworth': return EPWORTH_QUESTIONS;
    case 'bps': return BPS_QUESTIONS;
    case 'rrs10': return RRS10_QUESTIONS;
    case 'swls': return SWLS_QUESTIONS as StandardizedQuestion[];
    case 'dass21': return DASS21_QUESTIONS as StandardizedQuestion[];
    case 'scoff': return SCOFF_QUESTIONS as StandardizedQuestion[];
    case 'auditc': return AUDITC_QUESTIONS as StandardizedQuestion[];
    case 'cage': return CAGE_QUESTIONS as StandardizedQuestion[];
    case 'stopbang': return STOPBANG_QUESTIONS as StandardizedQuestion[];
    case 'cesd20': return CESD20_QUESTIONS as StandardizedQuestion[];
    case 'tipi': return TIPI_QUESTIONS as StandardizedQuestion[];
    case 'pcptsd5': return PCPTSD5_QUESTIONS as StandardizedQuestion[];
    case 'audit10': return AUDIT10_QUESTIONS as StandardizedQuestion[];
    case 'minipip20': return MINIPIP20_QUESTIONS as StandardizedQuestion[];
    case 'phq15': return PHQ15_QUESTIONS as StandardizedQuestion[];
    case 'pss10': return PSS10_QUESTIONS as StandardizedQuestion[];
    default: return [];
  }
}
