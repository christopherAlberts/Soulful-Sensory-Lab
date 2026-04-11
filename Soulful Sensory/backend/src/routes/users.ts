import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth';
import { PrismaClient, PatientLifeStage } from '@prisma/client';
import { PATIENT_LIFE_STAGES, parseDateOnly, isReasonableDob } from '../utils/patientProfile';

const router = Router();
const prisma = new PrismaClient();

router.get('/profile', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      patientProfile: {
        select: {
          id: true,
          therapistId: true,
          dateOfBirth: true,
          phone: true,
          lifeStage: true,
          reports: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              createdAt: true,
              scoresJson: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
});

router.patch('/profile', authenticate, async (req, res) => {
  const { firstName, lastName, dateOfBirth, phone, lifeStage } = req.body as {
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    phone?: string;
    lifeStage?: string;
  };

  const userId = req.user!.userId;
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { patientProfile: true },
  });
  if (!existing) {
    return res.status(404).json({ error: 'User not found' });
  }

  const userData: { firstName?: string; lastName?: string } = {};
  if (firstName != null && String(firstName).trim() !== '') {
    userData.firstName = String(firstName).trim();
  }
  if (lastName != null && String(lastName).trim() !== '') {
    userData.lastName = String(lastName).trim();
  }

  const profileData: {
    dateOfBirth?: Date | null;
    phone?: string | null;
    lifeStage?: PatientLifeStage;
  } = {};

  if (existing.patientProfile) {
    if (dateOfBirth != null) {
      const raw = String(dateOfBirth).slice(0, 10);
      if (raw === '') {
        profileData.dateOfBirth = null;
      } else {
        const dob = parseDateOnly(raw);
        if (!dob || !isReasonableDob(dob)) {
          return res.status(400).json({ error: 'Invalid date of birth' });
        }
        profileData.dateOfBirth = dob;
      }
    }
    if (phone != null) {
      const p = String(phone).trim();
      if (p.length > 0 && (p.length < 5 || p.length > 40)) {
        return res.status(400).json({ error: 'Phone must be 5–40 characters' });
      }
      profileData.phone = p.length > 0 ? p : null;
    }
    if (lifeStage != null && lifeStage !== '') {
      if (!PATIENT_LIFE_STAGES.includes(lifeStage as PatientLifeStage)) {
        return res.status(400).json({ error: 'Invalid life stage' });
      }
      profileData.lifeStage = lifeStage as PatientLifeStage;
    }
  }

  if (
    Object.keys(userData).length === 0 &&
    Object.keys(profileData).length === 0
  ) {
    return res.status(400).json({ error: 'No valid updates' });
  }

  await prisma.$transaction(async (tx) => {
    if (Object.keys(userData).length > 0) {
      await tx.user.update({ where: { id: userId }, data: userData });
    }
    if (Object.keys(profileData).length > 0 && existing.patientProfile) {
      await tx.patientProfile.update({
        where: { userId },
        data: profileData,
      });
    }
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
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
  res.json(user);
});

router.patch('/password',
  authenticate,
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { passwordHash },
    });
    res.json({ success: true });
  }
);

export { router as usersRouter };
