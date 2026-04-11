export const PATIENT_LIFE_STAGE_OPTIONS = [
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'IN_SCHOOL', label: 'In school' },
  { value: 'STUDYING', label: 'Studying (e.g. university)' },
  { value: 'OTHER', label: 'Other' },
] as const;

export type PatientLifeStageValue = (typeof PATIENT_LIFE_STAGE_OPTIONS)[number]['value'];
