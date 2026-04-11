import { Router, type Request, type Response, type NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import path from 'path';
import { existsSync } from 'fs';
import fs from 'fs/promises';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth';
import { PrismaClient, PatientLifeStage } from '@prisma/client';
import { PATIENT_LIFE_STAGES, parseDateOnly, isReasonableDob } from '../utils/patientProfile';
import {
  getProfilesDir,
  profileImageUpload,
  removeOtherProfileImages,
} from '../utils/profileImageUpload';
import {
  normalizeProfileImageJpeg,
  PROFILE_IMAGE_OUTPUT_MAX_BYTES,
} from '../utils/profileImageNormalize';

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
      profileImageUrl: true,
      updatedAt: true,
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

function requireAdminOrTherapist(req: Request, res: Response, next: NextFunction) {
  const role = req.user!.role as string;
  if (role !== 'ADMIN' && role !== 'THERAPIST') {
    return res.status(403).json({ error: 'Only admins and therapists can manage a profile photo' });
  }
  next();
}

/** Authed download for <img> (browser cannot send Bearer token on static /api/uploads). */
router.get('/profile-image', authenticate, requireAdminOrTherapist, async (req, res) => {
  const row = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { profileImageUrl: true },
  });
  if (!row?.profileImageUrl) {
    return res.status(404).json({ error: 'No profile image' });
  }
  const basename = path.basename(row.profileImageUrl);
  const profilesDir = path.resolve(getProfilesDir());
  const abs = path.resolve(path.join(profilesDir, basename));
  const rel = path.relative(profilesDir, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return res.status(400).json({ error: 'Invalid path' });
  }
  if (!existsSync(abs)) {
    return res.status(404).json({ error: 'Profile image file is missing' });
  }
  const ext = path.extname(basename).toLowerCase();
  const ctype =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : 'image/jpeg';
  res.setHeader('Content-Type', ctype);
  res.setHeader('Cache-Control', 'private, no-cache');
  res.sendFile(abs, (err) => {
    if (err && !res.headersSent) {
      res.status(500).json({ error: 'Could not read profile image' });
    }
  });
});

router.post(
  '/profile-image',
  authenticate,
  requireAdminOrTherapist,
  (req, res, next) => {
    profileImageUpload.single('image')(req, res, (err) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        return res.status(400).json({ error: msg });
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    try {
      let jpeg: Buffer;
      try {
        jpeg = await normalizeProfileImageJpeg(req.file.buffer, PROFILE_IMAGE_OUTPUT_MAX_BYTES);
      } catch (imgErr) {
        console.error('profile image decode failed', imgErr);
        return res.status(400).json({ error: 'Could not read this image. Try JPEG or PNG.' });
      }
      if (jpeg.length > PROFILE_IMAGE_OUTPUT_MAX_BYTES) {
        return res.status(500).json({ error: 'Could not compress image small enough. Try a different photo.' });
      }
      const filename = `${req.user!.userId}.jpg`;
      const profilesDir = getProfilesDir();
      await removeOtherProfileImages(profilesDir, req.user!.userId, '.jpg');
      await fs.writeFile(path.join(profilesDir, filename), jpeg);
      const publicPath = `/api/uploads/profiles/${filename}`;
      await prisma.user.update({
        where: { id: req.user!.userId },
        data: { profileImageUrl: publicPath },
      });
      res.json({
        profileImageUrl: publicPath,
        compressedFromOriginal: req.file.size > PROFILE_IMAGE_OUTPUT_MAX_BYTES,
      });
    } catch (e) {
      console.error('profile-image upload save failed', e);
      res.status(500).json({ error: 'Could not save profile image. Is the database up to date?' });
    }
  }
);

router.delete('/profile-image', authenticate, requireAdminOrTherapist, async (req, res) => {
  const userId = req.user!.userId;
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { profileImageUrl: true },
  });
  if (existing?.profileImageUrl) {
    const basename = path.basename(existing.profileImageUrl);
    await fs.unlink(path.join(getProfilesDir(), basename)).catch(() => {});
  }
  await prisma.user.update({
    where: { id: userId },
    data: { profileImageUrl: null },
  });
  res.json({ profileImageUrl: null });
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
