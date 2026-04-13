import type { TFunction } from 'i18next';
import i18n from '../i18n';

const FALLBACK_EN: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Smell',
  GUSTATORY: 'Taste',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

const FALLBACK_ES: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditivo',
  TACTILE: 'Táctil',
  PROPRIOCEPTIVE: 'Propioceptivo',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfato',
  GUSTATORY: 'Gusto',
  COMBINED_SENSORY_INPUT: 'Entrada sensorial combinada',
};

/** Display label for sensory questionnaire sections (API sends SensoryCategory enum strings). */
export function sensoryCategoryDisplayLabel(t: TFunction, category: string): string {
  const cat = String(category || '').toUpperCase();
  if (!cat) return '';
  const key = `questionnaire.sensoryCategory.${cat}`;
  const translated = t(key);
  if (translated && translated !== key) return translated;
  const lang = (i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
  const table = lang.startsWith('es') ? FALLBACK_ES : FALLBACK_EN;
  return table[cat] ?? category;
}
