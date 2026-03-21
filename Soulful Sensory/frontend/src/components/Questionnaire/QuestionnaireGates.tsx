import styles from './QuestionnaireGates.module.css';

export function RiskAcknowledgmentModal({
  title,
  body,
  resources,
  acknowledgeLabel,
  continueLabel,
  onContinue,
  onCancel,
}: {
  title: string;
  body: string;
  resources: string;
  acknowledgeLabel: string;
  continueLabel: string;
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="risk-gate-title">
      <div className={styles.modal}>
        <h2 id="risk-gate-title" className={styles.modalTitle}>
          {title}
        </h2>
        <p className={styles.modalBody}>{body}</p>
        <p className={styles.resources}>{resources}</p>
        <label className={styles.check}>
          <input type="checkbox" id="risk-ack" />
          <span>{acknowledgeLabel}</span>
        </label>
        <div className={styles.modalActions}>
          <button type="button" className={styles.secondary} onClick={onCancel}>
            Back
          </button>
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              const el = document.getElementById('risk-ack') as HTMLInputElement | null;
              if (el && !el.checked) return;
              onContinue();
            }}
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CompletionFeedbackModal({
  title,
  intro,
  noteLabel,
  sectionLabel,
  sectionPlaceholder,
  skipLabel,
  submitLabel,
  sections,
  onSubmit: onSubmitProp,
  onSkip,
}: {
  title: string;
  intro: string;
  noteLabel: string;
  sectionLabel: string;
  sectionPlaceholder: string;
  skipLabel: string;
  submitLabel: string;
  sections: { value: string; label: string }[];
  onSubmit: (payload: { note?: string; confusingSection?: string }) => void;
  onSkip: () => void;
}) {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="fb-gate-title">
      <div className={styles.modal}>
        <h2 id="fb-gate-title" className={styles.modalTitle}>
          {title}
        </h2>
        <p className={styles.modalBody}>{intro}</p>
        <label className={styles.fieldLabel}>
          {sectionLabel}
          <select id="fb-section" className={styles.select} defaultValue="">
            <option value="">{sectionPlaceholder}</option>
            {sections.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.fieldLabel}>
          {noteLabel}
          <textarea id="fb-note" className={styles.textarea} rows={3} maxLength={2000} />
        </label>
        <div className={styles.modalActions}>
          <button type="button" className={styles.secondary} onClick={onSkip}>
            {skipLabel}
          </button>
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              const note = (document.getElementById('fb-note') as HTMLTextAreaElement)?.value?.trim();
              const confusingSection = (document.getElementById('fb-section') as HTMLSelectElement)?.value || undefined;
              onSubmitProp({ note: note || undefined, confusingSection });
            }}
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
