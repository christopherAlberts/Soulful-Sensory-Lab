import type { TFunction } from 'i18next';

/** Labels sensory question scoring types for reports and explorers (legacy AVOIDANCE → sensitive). */
export function sensoryScoringTypeLabel(scoringType: string, t: TFunction): string {
  switch (scoringType) {
    case 'SEEKING':
      return t('report.scoringSeeking');
    case 'NEUTRAL':
      return t('report.scoringNeutral');
    case 'SENSITIVE':
    case 'AVOIDANCE':
      return t('report.scoringSensitive');
    default:
      return scoringType;
  }
}
