import { useState } from 'react';
import {
  ASSESSMENT_TYPES,
  ASSESSMENT_IDS,
  CORE_ASSESSMENT_IDS,
  STANDARDIZED_ASSESSMENT_MENU_GROUPS,
  STANDARDIZED_ASSESSMENT_IDS,
  type AssessmentId,
} from '../../config/assessments';
import { getQuestionCountForAssessment, getStandardizedQuestionsForDisplay } from '../../config/standardizedAssessments';
import Modal from '../Modal';
import styles from './AssessmentBatteryPicker.module.css';

export type BatteryQuestionPreviewItem = {
  questionText: string;
  scale?: string[];
  indent?: boolean;
};

function assessmentDescription(id: AssessmentId): string {
  const a = ASSESSMENT_TYPES[id];
  return (a as { detailedDescription?: string; description: string }).detailedDescription ?? a.description;
}

type Props = {
  selected: AssessmentId[];
  onChange: (next: AssessmentId[]) => void;
  sensoryCount?: number;
  moodCount?: number;
  /** Active sensory questions in questionnaire order (parents then subs). Enables “View questions” for sensory. */
  sensoryQuestionPreviewItems?: BatteryQuestionPreviewItem[];
  /** Active mood items in order. Enables “View questions” for sentiment. */
  moodQuestionPreviewItems?: BatteryQuestionPreviewItem[];
};

/**
 * Pick assessments via dropdown (add one at a time) + vertical list with remove.
 * Avoids long horizontal rows of checkboxes.
 */
export default function AssessmentBatteryPicker({
  selected,
  onChange,
  sensoryCount,
  moodCount,
  sensoryQuestionPreviewItems,
  moodQuestionPreviewItems,
}: Props) {
  const [previewAssessmentId, setPreviewAssessmentId] = useState<AssessmentId | null>(null);
  const countOpts = { sensoryCount, moodCount };
  const addable = ASSESSMENT_IDS.filter((id) => !selected.includes(id));

  const canPreviewQuestions = (id: AssessmentId): boolean => {
    if (id === 'sensory') return sensoryQuestionPreviewItems !== undefined;
    if (id === 'sentiment') return moodQuestionPreviewItems !== undefined;
    return getStandardizedQuestionsForDisplay(id).length > 0;
  };

  const previewItemsFor = (id: AssessmentId): BatteryQuestionPreviewItem[] => {
    if (id === 'sensory') return sensoryQuestionPreviewItems ?? [];
    if (id === 'sentiment') return moodQuestionPreviewItems ?? [];
    return getStandardizedQuestionsForDisplay(id).map((q) => ({
      questionText: q.questionText,
      scale: q.scale,
    }));
  };

  const add = (raw: string) => {
    if (!raw) return;
    const id = raw as AssessmentId;
    if (!ASSESSMENT_IDS.includes(id) || selected.includes(id)) return;
    onChange([...selected, id]);
  };

  const remove = (id: AssessmentId) => {
    const next = selected.filter((x) => x !== id);
    if (next.length > 0) onChange(next);
  };

  const coreAddable = addable.filter((id) => CORE_ASSESSMENT_IDS.includes(id));
  const standardizedSet = new Set(STANDARDIZED_ASSESSMENT_IDS);
  const otherAddable = addable.filter((id) => !CORE_ASSESSMENT_IDS.includes(id) && !standardizedSet.has(id));

  return (
    <div className={styles.root}>
      <p className={styles.hint}>
        Add assessments from the menu below. Remove any row you don’t want. At least one must stay in the list.
      </p>
      <ul className={styles.selectedList}>
        {selected.map((id) => {
          const a = ASSESSMENT_TYPES[id];
          const n = getQuestionCountForAssessment(id, countOpts);
          return (
            <li key={id} className={styles.item}>
              <div className={styles.itemHeader}>
                <span className={styles.itemTitle}>
                  {a.label}
                  <span className={styles.itemCount}>({n} questions)</span>
                </span>
                <div className={styles.itemActions}>
                  {canPreviewQuestions(id) ? (
                    <button
                      type="button"
                      className={styles.viewQuestionsBtn}
                      onClick={() => setPreviewAssessmentId(id)}
                    >
                      View questions
                    </button>
                  ) : null}
                  <button type="button" className={styles.removeBtn} onClick={() => remove(id)} aria-label={`Remove ${a.label}`}>
                    Remove
                  </button>
                </div>
              </div>
              <p className={styles.itemDesc}>{assessmentDescription(id)}</p>
            </li>
          );
        })}
      </ul>

      {addable.length > 0 ? (
        <label className={styles.addBlock}>
          <span className={styles.addLabel}>Add assessment</span>
          <select
            className={styles.addSelect}
            value=""
            onChange={(e) => {
              add(e.target.value);
              e.target.selectedIndex = 0;
            }}
            aria-label="Add assessment to battery"
          >
            <option value="">Choose an assessment to add…</option>
            {coreAddable.length > 0 && (
              <optgroup label="Core">
                {coreAddable.map((id) => (
                  <option key={id} value={id}>
                    {ASSESSMENT_TYPES[id].label}
                  </option>
                ))}
              </optgroup>
            )}
            {STANDARDIZED_ASSESSMENT_MENU_GROUPS.map((group) => {
              const opts = group.ids.filter((id) => addable.includes(id));
              if (opts.length === 0) return null;
              return (
                <optgroup key={group.label} label={group.label}>
                  {opts.map((id) => (
                    <option key={id} value={id}>
                      {ASSESSMENT_TYPES[id].label}
                    </option>
                  ))}
                </optgroup>
              );
            })}
            {otherAddable.length > 0 && (
              <optgroup label="Other">
                {otherAddable.map((id) => (
                  <option key={id} value={id}>
                    {ASSESSMENT_TYPES[id].label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      ) : (
        <p className={styles.allIncluded}>All available assessments are included.</p>
      )}

      <Modal
        isOpen={previewAssessmentId !== null}
        onClose={() => setPreviewAssessmentId(null)}
        title={
          previewAssessmentId
            ? `${ASSESSMENT_TYPES[previewAssessmentId].label} — questions`
            : ''
        }
        wide
      >
        {previewAssessmentId ? (
          (() => {
            const items = previewItemsFor(previewAssessmentId);
            if (items.length === 0) {
              return <p className={styles.previewEmpty}>No questions to show.</p>;
            }
            return (
              <ol className={styles.previewList}>
                {items.map((item, idx) => (
                  <li
                    key={`${previewAssessmentId}-${idx}`}
                    className={item.indent ? styles.previewItemSub : styles.previewItem}
                  >
                    <p className={styles.previewQuestionText}>{item.questionText}</p>
                    {item.scale && item.scale.length > 0 ? (
                      <p className={styles.previewScale}>{item.scale.join(' · ')}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            );
          })()
        ) : null}
      </Modal>
    </div>
  );
}
