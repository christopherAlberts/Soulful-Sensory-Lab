/**
 * Sensory Perception Quotient — 35-item short form (SPQ-35).
 * Items: Tavassoli T, Hoekstra RA, Baron-Cohen S. Molecular Autism 2014;5:29.
 * https://doi.org/10.1186/2040-2392-5-29 (CC BY 2.0)
 * Response scoring (Strongly agree → Strongly disagree): Autism Research Centre scoring key
 *   https://docs.autismresearchcentre.com/tests/SPQ_Adult_ScoringKey.pdf
 */

type Spq35Question = { id: string; questionText: string; scale: string[]; min: number; max: number };

const SPQ35_SCALE = ['Strongly agree', 'Agree', 'Disagree', 'Strongly disagree'] as const;

/** Per-item points for [Strongly agree, Agree, Disagree, Strongly disagree]; order matches SPQ-35 questions below. */
export const SPQ35_RESPONSE_SCORES: ReadonlyArray<readonly [number, number, number, number]> = [
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [0, 0, 1, 1],
  [1, 1, 0, 0],
];

export const SPQ35_QUESTIONS: Spq35Question[] = [
  { id: 'spq35_q1', questionText: 'I would be able to distinguish different people by their smell.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q2', questionText: 'I would be able to detect if a strawberry was ripe by smell alone.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q3', questionText: 'I would be able to visually detect the change in brightness of a light each time a dimmer control is moved one notch.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q4', questionText: 'I would notice if someone added 5 drops of lemon juice to my cup of water.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q5', questionText: 'I would be able to hear a leaf move if blown by the wind on a quiet street.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q6', questionText: 'I would be able to taste the difference between two brands of salty potato chips/crisps.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q7', questionText: 'I wouldn\'t be able to feel the label at the back of my shirt even if I thought about it.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q8', questionText: 'I notice the flickering of a desktop computer even when it is working properly.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q9', questionText: 'I would be able to notice a tiny change (e.g. 1 degree) in the temperature of the weather.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q10', questionText: 'I would be able to feel a one millimetre cut in my skin.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q11', questionText: 'I would be able to tell the weight difference between two different coin sizes on the palm of my hand, if my eyes were closed.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q12', questionText: 'I couldn\'t distinguish a familiar person and a stranger by their smell.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q13', questionText: 'I couldn\'t detect if bread is stale purely by its smell.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q14', questionText: 'I would be able to detect the sound of a vacuum cleaner from any room in a two-storey building.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q15', questionText: 'I would be able to notice if someone added 5 grains of sugar to my glass of water.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q16', questionText: 'I would be able to feel the elastic holding up my socks if I stop and thought about it.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q17', questionText: 'I would be able to taste the difference between apparently identical pieces of candy.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q18', questionText: 'I notice the weight and pressure of a hat on my head.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q19', questionText: 'I would feel if a single hair touched the back of my hand.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q20', questionText: 'If I was walking along, I would be able to feel a passing truck\'s vibrations even if my eyes were closed.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q21', questionText: 'I would be able to smell the smallest gas leak from anywhere in the house.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q22', questionText: 'I wouldn\'t notice if someone changed their perfume, by smell alone.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q23', questionText: 'I can\'t go out in bright sunlight without sunglasses.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q24', questionText: 'I would be able to feel a change in the temperature of a cup of coffee after it had sat for 1 minute.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q25', questionText: 'I would be the first to hear if there was a fly in the room.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q26', questionText: 'If I look at a pile of blue sweaters in a shop that are meant to be identical, I would be able to see differences between them.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q27', questionText: 'I wouldn\'t detect a new smell in my house instantly before anyone else.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q28', questionText: 'I would be able to smell the difference between most men and women.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q29', questionText: 'I would be able to hear each note in a chord even if there were 10 notes.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q30', questionText: 'I close curtains to avoid bright lights.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q31', questionText: 'I would be able to distinguish two brands of coffee by their smell, even with my eyes closed.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q32', questionText: 'I can see dust particles in the air in most environments.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q33', questionText: 'I wouldn\'t be able to taste the difference between two brands of tomato sauce if they had different concentrations of salt.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q34', questionText: 'I would be able to smell the smallest amount of burning from anywhere in the house.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
  { id: 'spq35_q35', questionText: 'If my mobile phone was vibrating in my pocket I would be quick to sense it.', scale: [...SPQ35_SCALE], min: 0, max: 3 },
];
