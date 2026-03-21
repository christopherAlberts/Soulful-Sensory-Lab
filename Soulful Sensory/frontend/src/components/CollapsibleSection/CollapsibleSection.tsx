import { useCallback, useState } from 'react';
import styles from './CollapsibleSection.module.css';

interface CollapsibleSectionProps {
  title: string;
  id: string;
  defaultExpanded?: boolean;
  children: React.ReactNode;
  intro?: string;
  sectionClassName?: string;
  contentClassName?: string;
  /** When set, expanded state is persisted in localStorage under ss:collapsible:{namespace}:{id} */
  persistNamespace?: string;
}

export default function CollapsibleSection({
  title,
  id,
  defaultExpanded = false,
  children,
  intro,
  sectionClassName,
  contentClassName,
  persistNamespace,
}: CollapsibleSectionProps) {
  const storageKey = persistNamespace ? `ss:collapsible:${persistNamespace}:${id}` : null;
  const [expanded, setExpanded] = useState(() => {
    if (storageKey) {
      try {
        const v = localStorage.getItem(storageKey);
        if (v === '1') return true;
        if (v === '0') return false;
      } catch {
        /* ignore */
      }
    }
    return defaultExpanded;
  });

  const toggle = useCallback(() => {
    setExpanded((e) => {
      const next = !e;
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, next ? '1' : '0');
        } catch {
          /* ignore */
        }
      }
      return next;
    });
  }, [storageKey]);

  return (
    <section id={id} className={`${styles.section} ${sectionClassName ?? ''}`.trim()}>
      <button
        type="button"
        className={styles.header}
        onClick={toggle}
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
