import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ASSESSMENT_TYPES } from '../../config/assessments';
import { sensoryScoringTypeLabel } from '../../utils/sensoryScoringTypeLabel';
import type {
  MoodAnswerEvidence,
  ReportResponseEvidence,
  SensoryAnswerEvidence,
  StandardizedAnswerEvidence,
} from '../ReportEvidencePanel/ReportEvidencePanel';
import styles from './QuestionnaireResponsesExplorer.module.css';

const SENSORY_CATEGORY_ORDER = [
  'VISUAL',
  'AUDITORY',
  'TACTILE',
  'PROPRIOCEPTIVE',
  'VESTIBULAR',
  'OLFACTORY',
  'GUSTATORY',
  'COMBINED_SENSORY_INPUT',
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

export function reportResponseEvidenceHasContent(evidence: ReportResponseEvidence): boolean {
  const sensory = Object.values(evidence.sensoryByCategory).some((a) => a && a.length > 0);
  return sensory || evidence.moodAnswers.length > 0 || Object.keys(evidence.standardizedByAssessment).length > 0;
}

function assessmentTitle(id: string): string {
  const x = ASSESSMENT_TYPES[id as keyof typeof ASSESSMENT_TYPES];
  return x?.label ?? id.toUpperCase();
}

type FilterValue = string;
const CLINICAL_SIGNAL_RE = /\b(suicide|self-harm|risk|positive|severe|high|critical|trauma|ptsd|ace|flag|urgent|follow-up|safety)\b/i;

export default function QuestionnaireResponsesExplorer({
  evidence,
  initialFilter,
}: {
  evidence: ReportResponseEvidence;
  /** When set (e.g. from URL hash), selects that filter if it exists for this report */
  initialFilter?: string;
}) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<FilterValue>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const options = useMemo(() => {
    const opts: { value: string; label: string }[] = [{ value: 'all', label: t('report.responsesFilterAll') }];
    for (const cat of SENSORY_CATEGORY_ORDER) {
      const items = evidence.sensoryByCategory[cat];
      if (items?.length) {
        opts.push({
          value: `sensory:${cat}`,
          label: t('report.responsesFilterSensory', { category: CATEGORY_LABELS[cat] || cat }),
        });
      }
    }
    if (evidence.moodAnswers.length) {
      opts.push({ value: 'mood', label: t('report.responsesFilterMood') });
    }
    for (const aid of Object.keys(evidence.standardizedByAssessment)) {
      const rows = evidence.standardizedByAssessment[aid];
      if (rows?.length) {
        opts.push({ value: `std:${aid}`, label: assessmentTitle(aid) });
      }
    }
    return opts;
  }, [evidence, t]);

  useEffect(() => {
    if (!initialFilter) return;
    const ok = options.some((o) => o.value === initialFilter);
    if (ok) setFilter(initialFilter as FilterValue);
  }, [initialFilter, options]);

  if (!reportResponseEvidenceHasContent(evidence)) return null;

  const showSensory = (cat: string) => filter === 'all' || filter === `sensory:${cat}`;
  const showMood = filter === 'all' || filter === 'mood';
  const showStd = (aid: string) => filter === 'all' || filter === `std:${aid}`;
  const query = searchTerm.trim().toLowerCase();

  const rowMatchesSearch = (...parts: Array<string | number | undefined>) =>
    !query || parts.some((part) => String(part ?? '').toLowerCase().includes(query));

  const rowMatchesClinicalFlag = (...parts: Array<string | number | undefined>) =>
    CLINICAL_SIGNAL_RE.test(parts.map((part) => String(part ?? '')).join(' '));

  const rowVisible = (parts: Array<string | number | undefined>) => {
    if (!rowMatchesSearch(...parts)) return false;
    if (!flaggedOnly) return true;
    return rowMatchesClinicalFlag(...parts);
  };

  function renderSensoryItem(row: SensoryAnswerEvidence) {
    return (
      <li key={row.questionId} className={styles.item}>
        <p className={styles.question}>{row.questionText}</p>
        <p className={styles.meta}>
          {sensoryScoringTypeLabel(row.scoringType, t)}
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
    );
  }

  function renderMoodItem(row: MoodAnswerEvidence) {
    return (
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
    );
  }

  function renderStdItem(row: StandardizedAnswerEvidence) {
    return (
      <li key={row.questionId} className={styles.item}>
        <p className={styles.question}>{row.questionText}</p>
        <p className={styles.answer}>
          <span className={styles.answerLabel}>{t('report.selectedAnswer')}:</span> {row.valueLabel}{' '}
          <span className={styles.meta}>({t('report.rawValue')}: {row.value})</span>
        </p>
        {row.rationale ? (
          <p className={styles.rationale}>
            <span className={styles.rationaleLabel}>{t('report.responseWhyLabel')}</span>
            {row.rationale}
          </p>
        ) : null}
      </li>
    );
  }

  const visibleSensory = SENSORY_CATEGORY_ORDER.map((cat) => {
    if (!showSensory(cat)) return { cat, rows: [] as SensoryAnswerEvidence[] };
    const rows = (evidence.sensoryByCategory[cat] ?? []).filter((row) =>
      rowVisible([row.questionText, row.responseLabel, row.scoringType, row.rationale]),
    );
    return { cat, rows };
  }).filter((entry) => entry.rows.length > 0);

  const visibleMood = showMood
    ? evidence.moodAnswers.filter((row) => rowVisible([row.questionText, row.valueLabel, row.value, row.rationale]))
    : [];

  const visibleStandardized = Object.entries(evidence.standardizedByAssessment)
    .map(([aid, rows]) => {
      if (!showStd(aid)) return { aid, rows: [] as StandardizedAnswerEvidence[] };
      const filteredRows = rows.filter((row) =>
        rowVisible([assessmentTitle(aid), row.questionText, row.valueLabel, row.value, row.rationale]),
      );
      return { aid, rows: filteredRows };
    })
    .filter((entry) => entry.rows.length > 0);

  const visibleCount =
    visibleSensory.reduce((sum, entry) => sum + entry.rows.length, 0) +
    visibleMood.length +
    visibleStandardized.reduce((sum, entry) => sum + entry.rows.length, 0);
  const hasVisible = visibleCount > 0;

  return (
    <div className={styles.root}>
      <h2 className={styles.title}>{t('report.responsesTrailTitle')}</h2>
      <p className={styles.intro}>{t('report.responsesTrailIntro')}</p>

      <div className={styles.filterRow}>
        <label htmlFor="report-responses-filter" className={styles.filterLabel}>
          {t('report.responsesFilterLabel')}
        </label>
        <select
          id="report-responses-filter"
          className={styles.select}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <input
          type="search"
          className={styles.searchInput}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('report.responsesSearchPlaceholder')}
          aria-label={t('report.responsesSearchPlaceholder')}
        />
        <label className={styles.toggleOnly}>
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
          />
          <span>{t('report.responsesFlaggedOnly')}</span>
        </label>
      </div>
      <p className={styles.resultCount}>{t('report.responsesVisibleCount', { count: visibleCount })}</p>

      <div className={styles.panel}>
        {!hasVisible ? (
          <p className={styles.empty}>{t('report.responsesFilterEmpty')}</p>
        ) : (
          <>
            {visibleSensory.map(({ cat, rows: items }) => {
              return (
                <section key={cat} className={styles.block}>
                  <h3 className={styles.blockTitle}>{CATEGORY_LABELS[cat] || cat}</h3>
                  <ul className={styles.list}>{items.map((row) => renderSensoryItem(row))}</ul>
                </section>
              );
            })}

            {visibleMood.length > 0 ? (
              <section className={styles.block}>
                <h3 className={styles.blockTitle}>{t('report.moodAssessment')}</h3>
                <ul className={styles.list}>{visibleMood.map((row) => renderMoodItem(row))}</ul>
              </section>
            ) : null}

            {visibleStandardized.map(({ aid, rows: items }) => {
              return (
                <section key={aid} className={styles.block}>
                  <h3 className={styles.blockTitle}>{assessmentTitle(aid)}</h3>
                  <ul className={styles.list}>{items.map((row) => renderStdItem(row))}</ul>
                </section>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
