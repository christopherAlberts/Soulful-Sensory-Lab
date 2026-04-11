import { useTranslation } from 'react-i18next';
import { sensoryCategoryDisplayLabel } from '../../config/sensoryCategoryLabels';
import { SENSORY_SCALE_PRESET_LABELS } from '../../config/sensoryScalePresets';
import qStyles from '../../pages/Questionnaire.module.css';
import styles from './QuestionnaireQuestionPreview.module.css';

export interface QuestionnaireQuestionPreviewProps {
  questionText: string;
  helpText?: string | null;
  category: string;
  scalePreset?: string | null;
  allowNotApplicable?: boolean;
  allowFollowUp?: boolean;
}

export default function QuestionnaireQuestionPreview({
  questionText,
  helpText,
  category,
  scalePreset,
  allowNotApplicable,
  allowFollowUp,
}: QuestionnaireQuestionPreviewProps) {
  const { t } = useTranslation();
  const categoryLabel = sensoryCategoryDisplayLabel(t, category);
  const scaleLabels =
    SENSORY_SCALE_PRESET_LABELS[scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
  const options = allowNotApplicable ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  return (
    <div className={styles.previewChrome} aria-hidden="true">
      <div className={`${qStyles.card} ${styles.previewCard}`}>
        <div className={qStyles.sectionHeader}>
          <span className={qStyles.sectionLabel}>{categoryLabel}</span>
        </div>
        <h2 className={qStyles.question} style={{ fontSize: '1.1rem' }}>
          {questionText}
        </h2>
        {helpText ? <p className={qStyles.helpText}>{helpText}</p> : null}
        <p className={qStyles.category}>{categoryLabel}</p>

        <div className={qStyles.scale}>
          {options.map((n) => (
            <label key={n} className={qStyles.option}>
              <input type="radio" name="_adminSensoryQuestionPreview" value={n} disabled tabIndex={-1} />
              <span className={qStyles.optionNum}>{n}</span>
              <span className={qStyles.optionLabel}>
                {n === 6 ? 'Not applicable' : scaleLabels[n - 1]}
              </span>
            </label>
          ))}
        </div>

        {allowFollowUp ? (
          <div className={qStyles.followUp}>
            <label htmlFor="_adminSensoryPreviewFollowUp">Optional: Add any additional context or examples</label>
            <textarea
              id="_adminSensoryPreviewFollowUp"
              rows={3}
              placeholder="e.g. In crowded spaces I often feel..."
              readOnly
              disabled
              tabIndex={-1}
              className={qStyles.followUpInput}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
