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

export const AQ10_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'aq10_q1', questionText: 'I often notice small sounds when others do not', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q2', questionText: "When I'm reading a story, I find it difficult to work out the characters' intentions", scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q3', questionText: 'I find it easy to "read between the lines" when someone is talking to me', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q4', questionText: 'I usually concentrate more on the whole picture, rather than the small details', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q5', questionText: 'I know how to tell if someone listening to me is getting bored', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q6', questionText: 'I find it easy to do more than one thing at once', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q7', questionText: 'I find it easy to work out what someone is thinking or feeling just by looking at their face', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q8', questionText: 'If there is an interruption, I can switch back to what I was doing very quickly', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q9', questionText: 'I like to collect information about categories of things', scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
  { id: 'aq10_q10', questionText: "I find it difficult to work out people's intentions", scale: ['Definitely disagree', 'Slightly disagree', 'Slightly agree', 'Definitely agree'] },
];

export const ISI_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'isi_q1', questionText: 'Difficulty falling asleep', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
  { id: 'isi_q2', questionText: 'Difficulty staying asleep', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
  { id: 'isi_q3', questionText: 'Problem waking up too early', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
  { id: 'isi_q4', questionText: 'How satisfied are you with your current sleep pattern?', scale: ['Very satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very dissatisfied'] },
  { id: 'isi_q5', questionText: 'How noticeable to others is your sleep problem?', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
  { id: 'isi_q6', questionText: 'How worried/distressed are you about your sleep problem?', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
  { id: 'isi_q7', questionText: 'To what extent does your sleep problem interfere with daily functioning?', scale: ['None', 'Mild', 'Moderate', 'Severe', 'Very Severe'] },
];
export const PHQ2_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'phq2_q1', questionText: 'Little interest or pleasure in doing things', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'phq2_q2', questionText: 'Feeling down, depressed, or hopeless', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
];
export const GAD2_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'gad2_q1', questionText: 'Feeling nervous, anxious, or on edge', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
  { id: 'gad2_q2', questionText: 'Not being able to stop or control worrying', scale: ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] },
];
const CATQ_SCALE = ['Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neither agree nor disagree', 'Somewhat agree', 'Agree', 'Strongly agree'];
export const CATQ_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'catq_q1', questionText: 'When I am interacting with someone, I deliberately copy their body language or facial expressions', scale: CATQ_SCALE },
  { id: 'catq_q2', questionText: 'I monitor my body language or facial expressions so that I appear relaxed', scale: CATQ_SCALE },
  { id: 'catq_q3', questionText: 'I rarely feel the need to put on an act in order to get through a social situation', scale: CATQ_SCALE },
  { id: 'catq_q4', questionText: 'I have developed a script to follow in social situations', scale: CATQ_SCALE },
  { id: 'catq_q5', questionText: 'I will repeat phrases that I have heard others say in the exact same way', scale: CATQ_SCALE },
  { id: 'catq_q6', questionText: 'I adjust my body language or facial expressions so that I appear interested', scale: CATQ_SCALE },
  { id: 'catq_q7', questionText: "In social situations, I feel like I'm 'performing' rather than being myself", scale: CATQ_SCALE },
  { id: 'catq_q8', questionText: 'I use behaviours that I have learned from watching other people interacting', scale: CATQ_SCALE },
  { id: 'catq_q9', questionText: 'I always think about the impression I make on other people', scale: CATQ_SCALE },
  { id: 'catq_q10', questionText: 'I need the support of other people in order to socialise', scale: CATQ_SCALE },
  { id: 'catq_q11', questionText: 'I practice my facial expressions and body language to make sure they look natural', scale: CATQ_SCALE },
  { id: 'catq_q12', questionText: "I don't feel the need to make eye contact with other people if I don't want to", scale: CATQ_SCALE },
  { id: 'catq_q13', questionText: 'I have to force myself to interact with people when I am in social situations', scale: CATQ_SCALE },
  { id: 'catq_q14', questionText: 'I have tried to improve my understanding of social skills by watching other people', scale: CATQ_SCALE },
  { id: 'catq_q15', questionText: 'I monitor my body language or facial expressions so that I appear interested', scale: CATQ_SCALE },
  { id: 'catq_q16', questionText: 'When in social situations, I try to find ways to avoid interacting with others', scale: CATQ_SCALE },
  { id: 'catq_q17', questionText: 'I have researched the rules of social interactions to improve my own social skills', scale: CATQ_SCALE },
  { id: 'catq_q18', questionText: 'I am always aware of the impression I make on other people', scale: CATQ_SCALE },
  { id: 'catq_q19', questionText: 'I feel free to be myself when I am with other people', scale: CATQ_SCALE },
  { id: 'catq_q20', questionText: 'I learn how people use their bodies and faces to interact by watching television or films', scale: CATQ_SCALE },
  { id: 'catq_q21', questionText: 'I adjust my body language or facial expressions so that I appear relaxed', scale: CATQ_SCALE },
  { id: 'catq_q22', questionText: 'When talking to other people, I feel like the conversation flows naturally', scale: CATQ_SCALE },
  { id: 'catq_q23', questionText: 'I have spent time learning social skills from television shows and films', scale: CATQ_SCALE },
  { id: 'catq_q24', questionText: 'In social interactions, I do not pay attention to what my face or body are doing', scale: CATQ_SCALE },
  { id: 'catq_q25', questionText: "In social situations, I feel like I am pretending to be 'normal'", scale: CATQ_SCALE },
];
const RAADS14_SCALE = ['True now and when young', 'True only now', 'True only when I was younger', 'Never true'];
export const RAADS14_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'raads14_q1', questionText: 'It is difficult for me to understand how other people are feeling when we are talking', scale: RAADS14_SCALE },
  { id: 'raads14_q2', questionText: 'Some ordinary textures feel very offensive when they touch my skin', scale: RAADS14_SCALE },
  { id: 'raads14_q3', questionText: 'It is very difficult for me to work and function in groups', scale: RAADS14_SCALE },
  { id: 'raads14_q4', questionText: 'It is difficult to figure out what other people expect of me', scale: RAADS14_SCALE },
  { id: 'raads14_q5', questionText: "I often don't know how to act in social situations", scale: RAADS14_SCALE },
  { id: 'raads14_q6', questionText: 'I can chat and make small talk with people', scale: RAADS14_SCALE },
  { id: 'raads14_q7', questionText: 'When I feel overwhelmed by my senses, I have to isolate myself to shut them down', scale: RAADS14_SCALE },
  { id: 'raads14_q8', questionText: 'How to make friends and socialize is a mystery to me', scale: RAADS14_SCALE },
  { id: 'raads14_q9', questionText: 'When talking to someone, I have a hard time telling when it is my turn to talk or to listen', scale: RAADS14_SCALE },
  { id: 'raads14_q10', questionText: 'Sometimes I have to cover my ears to block out painful noises', scale: RAADS14_SCALE },
  { id: 'raads14_q11', questionText: "It can be very hard to read someone's face, hand, and body movements when we are talking", scale: RAADS14_SCALE },
  { id: 'raads14_q12', questionText: 'I focus on details rather than the overall idea', scale: RAADS14_SCALE },
  { id: 'raads14_q13', questionText: 'I take things too literally, so I often miss what people are trying to say', scale: RAADS14_SCALE },
  { id: 'raads14_q14', questionText: 'I get extremely upset when the way I like to do things is suddenly changed', scale: RAADS14_SCALE },
];
const SPSQ10_SCALE = ['Not at all', 'Slightly', 'A little', 'Moderately', 'Quite a bit', 'Very much', 'Extremely'];
export const SPSQ10_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'spsq10_q1', questionText: 'I notice subtle sensory stimuli that others seem to miss', scale: SPSQ10_SCALE },
  { id: 'spsq10_q2', questionText: 'Sensory input affects my emotional state strongly', scale: SPSQ10_SCALE },
  { id: 'spsq10_q3', questionText: 'I experience discomfort from certain textures, sounds, or lights', scale: SPSQ10_SCALE },
  { id: 'spsq10_q4', questionText: 'I feel overwhelmed when there is a lot of sensory input at once', scale: SPSQ10_SCALE },
  { id: 'spsq10_q5', questionText: 'I am more sensitive to sensory stimuli than most people I know', scale: SPSQ10_SCALE },
  { id: 'spsq10_q6', questionText: 'Unexpected or sudden sensory input can startle or distress me', scale: SPSQ10_SCALE },
  { id: 'spsq10_q7', questionText: 'I need to limit my exposure to certain environments due to sensory sensitivity', scale: SPSQ10_SCALE },
  { id: 'spsq10_q8', questionText: 'Sensory experiences can make me feel irritable or anxious', scale: SPSQ10_SCALE },
  { id: 'spsq10_q9', questionText: 'I am easily overstimulated by busy or noisy environments', scale: SPSQ10_SCALE },
  { id: 'spsq10_q10', questionText: 'After intense sensory experiences, I need time to recover', scale: SPSQ10_SCALE },
];
const OVERLOAD_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];
export const OVERLOAD_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'overload_q1', questionText: 'I feel overwhelmed by sensory input (sounds, lights, textures) often', scale: OVERLOAD_SCALE },
  { id: 'overload_q2', questionText: 'I need to avoid certain environments due to sensory overload', scale: OVERLOAD_SCALE },
  { id: 'overload_q3', questionText: 'After busy environments I need significant recovery time', scale: OVERLOAD_SCALE },
  { id: 'overload_q4', questionText: 'Sensory input affects my ability to concentrate', scale: OVERLOAD_SCALE },
  { id: 'overload_q5', questionText: 'I experience sensory overload at least weekly', scale: OVERLOAD_SCALE },
];
const INTERO_SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Very often', 'Always'];
export const INTERO_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'intero_q1', questionText: 'I notice body sensations when I am relaxed or calm', scale: INTERO_SCALE },
  { id: 'intero_q2', questionText: 'I notice when my body feels tense or relaxed', scale: INTERO_SCALE },
  { id: 'intero_q3', questionText: 'I notice how my body changes when I feel different emotions', scale: INTERO_SCALE },
  { id: 'intero_q4', questionText: 'I can pay attention to my breathing or heartbeat without being distracted', scale: INTERO_SCALE },
  { id: 'intero_q5', questionText: 'I am aware of how my body feels when I am stressed', scale: INTERO_SCALE },
  { id: 'intero_q6', questionText: 'I notice the connection between my physical sensations and my emotional state', scale: INTERO_SCALE },
];
const BURNOUT_SCALE = ['Never', 'A few times a year', 'Once a month', 'A few times a month', 'Once a week', 'A few times a week', 'Every day'];
export const BURNOUT_QUESTIONS: StandardizedQuestionDisplay[] = [
  { id: 'burnout_q1', questionText: 'I feel emotionally drained by my work (or daily responsibilities)', scale: BURNOUT_SCALE },
  { id: 'burnout_q2', questionText: 'I feel used up at the end of the day', scale: BURNOUT_SCALE },
  { id: 'burnout_q3', questionText: 'I have become less interested in my work (or daily activities)', scale: BURNOUT_SCALE },
  { id: 'burnout_q4', questionText: 'I have become less enthusiastic about my work (or daily activities)', scale: BURNOUT_SCALE },
  { id: 'burnout_q5', questionText: 'I can effectively solve the problems that arise in my work (or daily life)', scale: BURNOUT_SCALE },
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
  aq10: AQ10_QUESTIONS,
  isi: ISI_QUESTIONS,
  phq2: PHQ2_QUESTIONS,
  gad2: GAD2_QUESTIONS,
  catq: CATQ_QUESTIONS,
  raads14: RAADS14_QUESTIONS,
  spsq10: SPSQ10_QUESTIONS,
  overload: OVERLOAD_QUESTIONS,
  intero: INTERO_QUESTIONS,
  burnout: BURNOUT_QUESTIONS,
} as const;
