import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { PrismaClient, Role, PatientLifeStage } from '@prisma/client';
import { authenticate, AuthPayload } from '../middleware/auth';
import { PATIENT_LIFE_STAGES, parseDateOnly, isReasonableDob } from '../utils/patientProfile';

const router = Router();
const prisma = new PrismaClient();

function generateToken(payload: AuthPayload): string {
  const secret = process.env.JWT_SECRET || 'fallback_secret';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

router.post('/register',
  body('accountType').isIn(['PATIENT', 'THERAPIST']),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty(),
  body('phone')
    .if(body('accountType').equals('PATIENT'))
    .trim()
    .notEmpty()
    .isLength({ min: 5, max: 40 }),
  body('dateOfBirth').if(body('accountType').equals('PATIENT')).trim().notEmpty(),
  body('lifeStage').if(body('accountType').equals('PATIENT')).isIn(PATIENT_LIFE_STAGES),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { accountType, email, password, firstName, lastName, phone, dateOfBirth, lifeStage } = req.body as {
      accountType: 'PATIENT' | 'THERAPIST';
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone?: string;
      dateOfBirth?: string;
      lifeStage?: PatientLifeStage;
    };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    if (accountType === 'THERAPIST') {
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          role: Role.THERAPIST,
        },
      });

      await prisma.therapistProfile.create({
        data: { userId: user.id },
      });

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const full = await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          profileImageUrl: true,
          updatedAt: true,
          patientProfile: {
            select: {
              id: true,
              therapistId: true,
              dateOfBirth: true,
              phone: true,
              lifeStage: true,
            },
          },
          therapistProfile: { select: { id: true } },
        },
      });

      return res.status(201).json({
        user: full,
        token,
      });
    }

    const dob = parseDateOnly(String(dateOfBirth).slice(0, 10));
    if (!dob || !isReasonableDob(dob)) {
      return res.status(400).json({ error: 'Invalid date of birth' });
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: Role.PATIENT,
      },
    });

    await prisma.patientProfile.create({
      data: {
        userId: user.id,
        phone: String(phone).trim(),
        dateOfBirth: dob,
        lifeStage: lifeStage!,
      },
    });

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const full = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImageUrl: true,
        updatedAt: true,
        patientProfile: {
          select: {
            id: true,
            therapistId: true,
            dateOfBirth: true,
            phone: true,
            lifeStage: true,
          },
        },
        therapistProfile: { select: { id: true } },
      },
    });

    res.status(201).json({
      user: full,
      token,
    });
  }
);

router.post('/login',
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const me = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImageUrl: true,
        updatedAt: true,
        patientProfile: {
          select: {
            id: true,
            therapistId: true,
            dateOfBirth: true,
            phone: true,
            lifeStage: true,
          },
        },
        therapistProfile: { select: { id: true } },
      },
    });

    res.json({
      user: me,
      token,
    });
  }
);

router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      profileImageUrl: true,
      updatedAt: true,
      patientProfile: {
        select: {
          id: true,
          therapistId: true,
          dateOfBirth: true,
          phone: true,
          lifeStage: true,
        },
      },
      therapistProfile: { select: { id: true } },
    },
  });

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
});

export { router as authRouter };
