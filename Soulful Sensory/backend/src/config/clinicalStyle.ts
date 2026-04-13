export const CLINICAL_STYLE_VALUES = [
  'conservative',
  'balanced',
  'strengths_based',
  'plain_language',
  'professional',
] as const;

export type ClinicalStyle = (typeof CLINICAL_STYLE_VALUES)[number];

export function isClinicalStyle(value: string): value is ClinicalStyle {
  return (CLINICAL_STYLE_VALUES as readonly string[]).includes(value);
}

export function normalizeClinicalStyle(value: string | null | undefined): ClinicalStyle {
  if (!value) return 'balanced';
  return isClinicalStyle(value) ? value : 'balanced';
}
