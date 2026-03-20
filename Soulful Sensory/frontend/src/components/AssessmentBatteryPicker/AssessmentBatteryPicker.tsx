import { ASSESSMENT_TYPES, ASSESSMENT_IDS, type AssessmentId } from '../../config/assessments';
import { getQuestionCountForAssessment } from '../../config/standardizedAssessments';
import styles from './AssessmentBatteryPicker.module.css';

const CORE_IDS: AssessmentId[] = ['sensory', 'sentiment'];

function assessmentDescription(id: AssessmentId): string {
  const a = ASSESSMENT_TYPES[id];
  return (a as { detailedDescription?: string; description: string }).detailedDescription ?? a.description;
}

type Props = {
  selected: AssessmentId[];
  onChange: (next: AssessmentId[]) => void;
  sensoryCount?: number;
  moodCount?: number;
};

/**
 * Pick assessments via dropdown (add one at a time) + vertical list with remove.
 * Avoids long horizontal rows of checkboxes.
 */
export default function AssessmentBatteryPicker({ selected, onChange, sensoryCount, moodCount }: Props) {
  const countOpts = { sensoryCount, moodCount };
  const addable = ASSESSMENT_IDS.filter((id) => !selected.includes(id));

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

  const coreAddable = addable.filter((id) => CORE_IDS.includes(id));
  const restAddable = addable.filter((id) => !CORE_IDS.includes(id));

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
                <button type="button" className={styles.removeBtn} onClick={() => remove(id)} aria-label={`Remove ${a.label}`}>
                  Remove
                </button>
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
            {restAddable.length > 0 && (
              <optgroup label="Standardized &amp; additional">
                {restAddable.map((id) => (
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
    </div>
  );
}
