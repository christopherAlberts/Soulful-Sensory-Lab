"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
const SAMPLE_QUESTIONS = [
    { text: 'I enjoy bright, colorful environments', category: client_1.SensoryCategory.VISUAL, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I avoid fluorescent lights', category: client_1.SensoryCategory.VISUAL, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I like listening to music at high volume', category: client_1.SensoryCategory.AUDITORY, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'Loud noises bother me easily', category: client_1.SensoryCategory.AUDITORY, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I seek out hugs and physical touch', category: client_1.SensoryCategory.TACTILE, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I avoid certain textures of clothing', category: client_1.SensoryCategory.TACTILE, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I enjoy jumping and rough play', category: client_1.SensoryCategory.PROPRIOCEPTIVE, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I prefer gentle movement', category: client_1.SensoryCategory.PROPRIOCEPTIVE, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: true },
    { text: 'I love spinning and swinging', category: client_1.SensoryCategory.VESTIBULAR, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I get motion sickness easily', category: client_1.SensoryCategory.VESTIBULAR, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I enjoy strong smells', category: client_1.SensoryCategory.OLFACTORY, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I am sensitive to perfumes and scents', category: client_1.SensoryCategory.OLFACTORY, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I like trying new and bold flavors', category: client_1.SensoryCategory.GUSTATORY, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'I avoid spicy or strong-tasting foods', category: client_1.SensoryCategory.GUSTATORY, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
    { text: 'I seek combined sensory activities (e.g., music + movement + touch)', category: client_1.SensoryCategory.COMBINED_SENSORY_INPUT, scoringType: client_1.ScoringType.SEEKING, weight: 1, reverse: false },
    { text: 'Too many sensory inputs at once quickly overwhelm me', category: client_1.SensoryCategory.COMBINED_SENSORY_INPUT, scoringType: client_1.ScoringType.SENSITIVE, weight: 1, reverse: false },
];
async function main() {
    const hash = await bcryptjs_1.default.hash('password123', 12);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@soulfulsensory.com' },
        update: {},
        create: {
            email: 'admin@soulfulsensory.com',
            passwordHash: hash,
            firstName: 'Admin',
            lastName: 'User',
            role: client_1.Role.ADMIN,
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
            role: client_1.Role.THERAPIST,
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
            role: client_1.Role.PATIENT,
        },
    });
    await prisma.patientProfile.upsert({
        where: { userId: patient.id },
        update: {},
        create: { userId: patient.id, therapistId: (await prisma.therapistProfile.findUnique({ where: { userId: therapist.id } })).id },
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
    // Create demo access code for patient
    const demoCode = 'DEMO-1234';
    const existingCode = await prisma.accessCode.findUnique({ where: { code: demoCode } });
    if (!existingCode) {
        await prisma.accessCode.create({
            data: { code: demoCode, userId: patient.id },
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
