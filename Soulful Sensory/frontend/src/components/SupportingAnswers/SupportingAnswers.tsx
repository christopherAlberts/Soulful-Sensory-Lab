import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SupportingAnswers.module.css';

export interface SupportingAnswerRow {
  questionText: string;
  answerLabel: string;
  meta?: string;
  rationale?: string;
}

export default function SupportingAnswers({ rows }: { rows: SupportingAnswerRow[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  if (!rows.length) return null;

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? t('report.hideSupportingAnswers') : t('report.showSupportingAnswers')}
      </button>
      {open ? (
        <ul className={styles.list}>
          {rows.map((row, i) => (
            <li key={i} className={styles.item}>
              <p className={styles.question}>{row.questionText}</p>
              {row.meta ? (
                <p className={styles.meta}>
                  <span className={styles.metaLabel}>{row.meta}</span>
                </p>
              ) : null}
              <p className={styles.answer}>
                <span className={styles.answerLabel}>{t('report.selectedAnswer')}:</span> {row.answerLabel}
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
      ) : null}
    </div>
  );
}
