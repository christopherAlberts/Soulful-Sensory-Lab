import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ASSESSMENT_TYPES } from '../../config/assessments';
import styles from './ReportEvidencePanel.module.css';

const SENSORY_CATEGORY_ORDER = [
  'VISUAL',
  'AUDITORY',
  'TACTILE',
  'PROPRIOCEPTIVE',
  'VESTIBULAR',
  'OLFACTORY',
  'GUSTATORY',
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
};

export interface SensoryAnswerEvidence {
  questionId: string;
  questionText: string;
  scoringType: string;
  response: number;
  responseLabel: string;
  rationale?: string;
}

export interface MoodAnswerEvidence {
  questionId: string;
  questionText: string;
  value: number;
  valueLabel: string;
  rationale?: string;
}

export interface StandardizedAnswerEvidence {
  questionId: string;
  questionText: string;
  value: number;
  valueLabel: string;
  rationale?: string;
}

export interface ReportResponseEvidence {
  sensoryByCategory: Partial<Record<string, SensoryAnswerEvidence[]>>;
  moodAnswers: MoodAnswerEvidence[];
  standardizedByAssessment: Record<string, StandardizedAnswerEvidence[]>;
}

function assessmentTitle(id: string): string {
  const t = ASSESSMENT_TYPES[id as keyof typeof ASSESSMENT_TYPES];
  return t?.label ?? id.toUpperCase();
}

export default function ReportEvidencePanel({ evidence }: { evidence: ReportResponseEvidence }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const hasAnything = useMemo(() => {
    const sensory = Object.values(evidence.sensoryByCategory).some((a) => a && a.length > 0);
    return sensory || evidence.moodAnswers.length > 0 || Object.keys(evidence.standardizedByAssessment).length > 0;
  }, [evidence]);

  if (!hasAnything) return null;

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? t('report.hideSupportingAnswers') : t('report.showAllResponses')}
      </button>
      {open && (
        <div className={styles.panel}>
          {SENSORY_CATEGORY_ORDER.map((cat) => {
            const items = evidence.sensoryByCategory[cat];
            if (!items?.length) return null;
            return (
              <section key={cat} className={styles.block}>
                <h4 className={styles.blockTitle}>{CATEGORY_LABELS[cat] || cat}</h4>
                <ul className={styles.list}>
                  {items.map((row) => (
                    <li key={row.questionId} className={styles.item}>
                      <p className={styles.question}>{row.questionText}</p>
                      <p className={styles.meta}>
                        <span>
                          {row.scoringType === 'SEEKING'
                            ? t('report.scoringSeeking')
                            : row.scoringType === 'AVOIDANCE'
                              ? t('report.scoringAvoidance')
                              : row.scoringType}
                        </span>
                      </p>
                      <p className={styles.answer}>
                        <span className={styles.answerLabel}>{t('report.selectedAnswer')}:</span> {row.responseLabel}
                      </p>
                      {row.rationale ? (
                        <p className={styles.rationale}>
                          <span className={styles.rationaleLabel}>{t('report.responseWhyLabel')}</span>
                          {row.rationale}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {evidence.moodAnswers.length > 0 ? (
            <section className={styles.block}>
              <h4 className={styles.blockTitle}>{t('report.moodAssessment')}</h4>
              <ul className={styles.list}>
                {evidence.moodAnswers.map((row) => (
                  <li key={row.questionId} className={styles.item}>
                    <p className={styles.question}>{row.questionText}</p>
                    <p className={styles.answer}>
                      <span className={styles.answerLabel}>{t('report.selectedAnswer')}:</span> {row.valueLabel}
                    </p>
                    {row.rationale ? (
                      <p className={styles.rationale}>
                        <span className={styles.rationaleLabel}>{t('report.responseWhyLabel')}</span>
                        {row.rationale}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {Object.entries(evidence.standardizedByAssessment).map(([aid, items]) =>
            items.length ? (
              <section key={aid} className={styles.block}>
                <h4 className={styles.blockTitle}>{assessmentTitle(aid)}</h4>
                <ul className={styles.list}>
                  {items.map((row) => (
                    <li key={row.questionId} className={styles.item}>
                      <p className={styles.question}>{row.questionText}</p>
                      <p className={styles.answer}>
                        <span className={styles.answerLabel}>{t('report.selectedAnswer')}:</span> {row.valueLabel}{' '}
                        <span className={styles.rawValue}>({t('report.rawValue')}: {row.value})</span>
                      </p>
                      {row.rationale ? (
                        <p className={styles.rationale}>
                          <span className={styles.rationaleLabel}>{t('report.responseWhyLabel')}</span>
                          {row.rationale}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
