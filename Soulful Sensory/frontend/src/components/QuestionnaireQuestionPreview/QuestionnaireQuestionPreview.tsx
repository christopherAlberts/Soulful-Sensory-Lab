import { useTranslation } from 'react-i18next';
import { sensoryCategoryDisplayLabel } from '../../config/sensoryCategoryLabels';
import { SENSORY_SCALE_PRESET_LABELS } from '../../config/sensoryScalePresets';
import { resolveApiAssetUrl } from '../../api/client';
import qStyles from '../../pages/Questionnaire.module.css';
import styles from './QuestionnaireQuestionPreview.module.css';

export interface QuestionnaireQuestionPreviewProps {
  questionText: string;
  helpText?: string | null;
  category: string;
  scalePreset?: string | null;
  scaleType?: string | null;
  scaleLabels?: string | null;
  allowNotApplicable?: boolean;
  allowFollowUp?: boolean;
}

export default function QuestionnaireQuestionPreview({
  questionText,
  helpText,
  category,
  scalePreset,
  scaleType,
  scaleLabels: rawScaleLabels,
  allowNotApplicable,
  allowFollowUp,
}: QuestionnaireQuestionPreviewProps) {
  const { t } = useTranslation();
  const categoryLabel = sensoryCategoryDisplayLabel(t, category);
  const presetScaleLabels =
    SENSORY_SCALE_PRESET_LABELS[scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
  const options = allowNotApplicable ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  const imageOptions = (() => {
    if (!rawScaleLabels) return [] as { label: string; imageUrl: string }[];
    try {
      const parsed = JSON.parse(rawScaleLabels) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((row) => (row && typeof row === 'object' ? row as Record<string, unknown> : null))
        .filter((row): row is Record<string, unknown> => !!row && typeof row.label === 'string' && typeof row.imageUrl === 'string')
        .map((row) => ({ label: String(row.label), imageUrl: String(row.imageUrl) }));
    } catch {
      return [];
    }
  })();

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

        {scaleType === 'FreeText' ? (
          <div className={qStyles.followUp}>
            <label htmlFor="_adminSensoryPreviewFollowUp">Write your answer</label>
            <textarea
              id="_adminSensoryPreviewFollowUp"
              rows={3}
              placeholder="Type your response here..."
              readOnly
              disabled
              tabIndex={-1}
              className={qStyles.followUpInput}
            />
          </div>
        ) : scaleType === 'ImageChoice' ? (
          <div className={qStyles.scale}>
            {(imageOptions.length > 0 ? imageOptions : [{ label: 'Option 1', imageUrl: '' }, { label: 'Option 2', imageUrl: '' }]).map((opt, i) => (
              <label key={`${opt.label}-${i}`} className={qStyles.option}>
                <input type="radio" name="_adminSensoryQuestionPreview" value={i + 1} disabled tabIndex={-1} />
                <span className={qStyles.optionNum}>{i + 1}</span>
                <span className={qStyles.optionLabel}>{opt.label}</span>
                {opt.imageUrl ? (
                  <img
                    src={resolveApiAssetUrl(opt.imageUrl) ?? opt.imageUrl}
                    alt={opt.label}
                    className={qStyles.imageChoiceThumb}
                    loading="lazy"
                  />
                ) : null}
              </label>
            ))}
          </div>
        ) : (
          <>
            <div className={qStyles.scale}>
              {options.map((n) => (
                <label key={n} className={qStyles.option}>
                  <input type="radio" name="_adminSensoryQuestionPreview" value={n} disabled tabIndex={-1} />
                  <span className={qStyles.optionNum}>{n}</span>
                  <span className={qStyles.optionLabel}>
                    {n === 6 ? 'Not applicable' : presetScaleLabels[n - 1]}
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
          </>
        )}
      </div>
    </div>
  );
}
