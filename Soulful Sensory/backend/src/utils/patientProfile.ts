import { PatientLifeStage } from '@prisma/client';

export const PATIENT_LIFE_STAGES: PatientLifeStage[] = [
  'PROFESSIONAL',
  'IN_SCHOOL',
  'STUDYING',
  'OTHER',
];

export function parseDateOnly(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T12:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isReasonableDob(d: Date): boolean {
  const now = new Date();
  if (d > now) return false;
  const min = new Date();
  min.setUTCFullYear(min.getUTCFullYear() - 120);
  return d >= min;
}

export function isPatientLifeStage(v: string): v is PatientLifeStage {
  return PATIENT_LIFE_STAGES.includes(v as PatientLifeStage);
}
