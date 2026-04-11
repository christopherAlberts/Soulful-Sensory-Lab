import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';

/** Accept large originals; output is normalized to ≤ PROFILE_IMAGE_OUTPUT_MAX_BYTES (see profileImageNormalize). */
export const PROFILE_RAW_UPLOAD_MAX_BYTES = 15 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/pjpeg': '.jpg',
  'image/png': '.png',
  'image/x-png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export function getProfilesDir(): string {
  return path.join(process.cwd(), 'uploads', 'profiles');
}

export async function removeOtherProfileImages(
  profilesDir: string,
  userId: string,
  keepExt: string
): Promise<void> {
  const entries = await fs.readdir(profilesDir).catch(() => [] as string[]);
  const keep = keepExt.toLowerCase();
  for (const name of entries) {
    if (!name.startsWith(`${userId}.`)) continue;
    const ext = path.extname(name).toLowerCase();
    if (ext === keep) continue;
    await fs.unlink(path.join(profilesDir, name)).catch(() => {});
  }
}

export const profileImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PROFILE_RAW_UPLOAD_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
      return;
    }
    if (MIME_TO_EXT[file.mimetype]) {
      cb(null, true);
      return;
    }
    cb(new Error('Only image files are allowed'));
  },
});
