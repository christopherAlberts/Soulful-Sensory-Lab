import { useState } from 'react';
import styles from './CollapsibleSection.module.css';

interface CollapsibleSectionProps {
  title: string;
  id: string;
  defaultExpanded?: boolean;
  children: React.ReactNode;
  intro?: string;
  sectionClassName?: string;
  contentClassName?: string;
}

export default function CollapsibleSection({
  title,
  id,
  defaultExpanded = false,
  children,
  intro,
  sectionClassName,
  contentClassName,
}: CollapsibleSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <section id={id} className={`${styles.section} ${sectionClassName ?? ''}`.trim()}>
      <button
        type="button"
        className={styles.header}
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={`${id}-content`}
      >
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.chevron} aria-hidden>
          {expanded ? '▼' : '▶'}
        </span>
      </button>
      <div
        id={`${id}-content`}
        className={`${styles.content} ${contentClassName ?? ''} ${expanded ? styles.contentExpanded : ''}`.trim()}
        hidden={!expanded}
      >
        {intro && <p className={styles.intro}>{intro}</p>}
        {children}
      </div>
    </section>
  );
}
