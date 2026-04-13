import { PrismaClient, Role, SensoryCategory, ScoringType, PatientLifeStage } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SAMPLE_QUESTIONS = [
  { text: 'I enjoy bright, colorful environments', category: SensoryCategory.VISUAL, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I avoid fluorescent lights', category: SensoryCategory.VISUAL, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I like listening to music at high volume', category: SensoryCategory.AUDITORY, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'Loud noises bother me easily', category: SensoryCategory.AUDITORY, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I seek out hugs and physical touch', category: SensoryCategory.TACTILE, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I avoid certain textures of clothing', category: SensoryCategory.TACTILE, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I enjoy jumping and rough play', category: SensoryCategory.PROPRIOCEPTIVE, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I prefer gentle movement', category: SensoryCategory.PROPRIOCEPTIVE, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: true },
  { text: 'I love spinning and swinging', category: SensoryCategory.VESTIBULAR, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I get motion sickness easily', category: SensoryCategory.VESTIBULAR, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I enjoy strong smells', category: SensoryCategory.OLFACTORY, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I am sensitive to perfumes and scents', category: SensoryCategory.OLFACTORY, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I like trying new and bold flavors', category: SensoryCategory.GUSTATORY, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'I avoid spicy or strong-tasting foods', category: SensoryCategory.GUSTATORY, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
  { text: 'I seek combined sensory activities (e.g., music + movement + touch)', category: SensoryCategory.COMBINED_SENSORY_INPUT, scoringType: ScoringType.SEEKING, weight: 1, reverse: false },
  { text: 'Too many sensory inputs at once quickly overwhelm me', category: SensoryCategory.COMBINED_SENSORY_INPUT, scoringType: ScoringType.SENSITIVE, weight: 1, reverse: false },
];

async function main() {
  const hash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@soulfulsensory.com' },
    update: {},
    create: {
      email: 'admin@soulfulsensory.com',
      passwordHash: hash,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
    },
  });

  const therapist = await prisma.user.upsert({
    where: { email: 'therapist@soulfulsensory.com' },
    update: {},
    create: {
      email: 'therapist@soulfulsensory.com',
      passwordHash: hash,
      firstName: 'Therapist',
      lastName: 'Demo',
      role: Role.THERAPIST,
    },
  });

  await prisma.therapistProfile.upsert({
    where: { userId: therapist.id },
    update: {},
    create: { userId: therapist.id },
  });

  const patient = await prisma.user.upsert({
    where: { email: 'patient@soulfulsensory.com' },
    update: {},
    create: {
      email: 'patient@soulfulsensory.com',
      passwordHash: hash,
      firstName: 'Patient',
      lastName: 'Demo',
      role: Role.PATIENT,
    },
  });

  const demoDob = new Date('1992-06-01T12:00:00.000Z');
  await prisma.patientProfile.upsert({
    where: { userId: patient.id },
    update: {
      dateOfBirth: demoDob,
      phone: '+1 555 0101',
      lifeStage: PatientLifeStage.STUDYING,
    },
    create: {
      userId: patient.id,
      therapistId: (await prisma.therapistProfile.findUnique({ where: { userId: therapist.id } }))!.id,
      dateOfBirth: demoDob,
      phone: '+1 555 0101',
      lifeStage: PatientLifeStage.STUDYING,
    },
  });

  const existingCount = await prisma.question.count();
  if (existingCount === 0) {
    for (let i = 0; i < SAMPLE_QUESTIONS.length; i++) {
      const q = SAMPLE_QUESTIONS[i];
      await prisma.question.create({
        data: {
          questionText: q.text,
          category: q.category,
          scoringType: q.scoringType,
          weight: q.weight,
          reverseScoring: q.reverse,
          orderIndex: i,
        },
      });
    }
  }

  await prisma.systemSettings.upsert({
    where: { key: 'payments_enabled' },
    update: {},
    create: { key: 'payments_enabled', value: 'true' },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'default_price_cents' },
    update: {},
    create: { key: 'default_price_cents', value: '29999' },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'payment_currency' },
    update: {},
    create: { key: 'payment_currency', value: 'zar' },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'therapist_discount' },
    update: {},
    create: { key: 'therapist_discount', value: '20' },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'default_assessments' },
    update: {},
    create: { key: 'default_assessments', value: JSON.stringify(['sensory', 'sentiment']) },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'questionnaire_order' },
    update: {},
    create: { key: 'questionnaire_order', value: 'specific' },
  });

  const moodQuestionCount = await prisma.moodQuestion.count();
  if (moodQuestionCount === 0) {
    await prisma.moodQuestion.createMany({
      data: [
        { questionText: 'Over the past 2 weeks, how often have you felt down, depressed, or hopeless?', scaleLabels: JSON.stringify(['Not at all', 'Several days', 'More than half the days', 'Nearly every day']), scoringKey: 'moodDepression', orderIndex: 0 },
        { questionText: 'Over the past 2 weeks, how often have you felt little interest or pleasure in doing things?', scaleLabels: JSON.stringify(['Not at all', 'Several days', 'More than half the days', 'Nearly every day']), scoringKey: 'moodInterest', orderIndex: 1 },
        { questionText: 'Right now, how would you rate your overall mood?', scaleLabels: JSON.stringify(['Very low', 'Low', 'Neutral', 'Good', 'Very good']), scoringKey: 'moodOverall', orderIndex: 2 },
      ],
    });
  }

  // Create demo access code for patient
  const demoCode = 'DEMO-1234';
  const existingCode = await prisma.accessCode.findUnique({ where: { code: demoCode } });
  if (!existingCode) {
    await prisma.accessCode.create({
      data: { code: demoCode, userId: patient.id, assessmentsJson: JSON.stringify(['sensory', 'sentiment']) },
    });
    console.log('Demo code for patient: DEMO-1234');
  }

  console.log('Seed complete. Demo accounts:');
  console.log('  Admin:    admin@soulfulsensory.com / password123');
  console.log('  Therapist: therapist@soulfulsensory.com / password123');
  console.log('  Patient:  patient@soulfulsensory.com / password123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
