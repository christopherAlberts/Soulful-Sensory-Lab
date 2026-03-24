/**
 * Curated references for report narratives. Text is factual citation metadata only;
 * reports still do not constitute diagnosis.
 */
export type BibliographyEntry = { id: string; citation: string };

export const REPORT_ACADEMIC_REFERENCES: BibliographyEntry[] = [
  {
    id: 'dsm5tr',
    citation:
      'American Psychiatric Association. (2022). Diagnostic and statistical manual of mental disorders (5th ed., text rev.). American Psychiatric Association Publishing.',
  },
  {
    id: 'dunn1997',
    citation:
      'Dunn, W. (1997). The impact of sensory processing abilities on the daily lives of young children and their families. Infants & Young Children, 9(4), 23–35.',
  },
  {
    id: 'phq9',
    citation:
      'Kroenke, K., Spitzer, R. L., & Williams, J. B. W. (2001). The PHQ-9: Validity of a brief depression severity measure. Journal of General Internal Medicine, 16(9), 606–613.',
  },
  {
    id: 'gad7',
    citation:
      'Spitzer, R. L., Kroenke, K., Williams, J. B. W., & Löwe, B. (2006). A brief measure for assessing generalized anxiety disorder: The GAD-7. Archives of Internal Medicine, 166(10), 1092–1097.',
  },
  {
    id: 'who5',
    citation:
      'Topp, C. W., Østergaard, S. D., Søndergaard, S., & Bech, P. (2015). The WHO-5 Well-Being Index: A systematic review of the literature. Psychotherapy and Psychosomatics, 84(3), 167–176.',
  },
  {
    id: 'ace',
    citation:
      'Felitti, V. J., Anda, R. F., Nordenberg, D., Williamson, D. F., Spitz, A. M., Edwards, V., & Marks, J. S. (1998). Relationship of childhood abuse and household dysfunction to many of the leading causes of death in adults: The Adverse Childhood Experiences (ACE) Study. American Journal of Preventive Medicine, 14(4), 245–258.',
  },
];

/** In-text superscript-style markers matching REPORT_ACADEMIC_REFERENCES order (1-based). */
export function refMarker(index1Based: number): string {
  return `[${index1Based}]`;
}
