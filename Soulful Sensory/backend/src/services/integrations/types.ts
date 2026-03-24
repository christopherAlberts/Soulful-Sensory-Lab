export type AwellInstrumentCheck = {
  ours: number;
  awell: number | null;
  match: boolean | null;
  interpretation?: string | null;
  note?: string;
};

export type ReportIntegrationInsights = {
  generatedAt: string;
  /** Local @awell-health/awell-score validation vs stored totals (item-level only). */
  awellCrossCheck?: {
    phq9?: AwellInstrumentCheck;
    gad7?: AwellInstrumentCheck;
  };
  /** Harmony API: semantic overlap between two completed instruments (no patient answers sent). */
  harmony?: {
    summaryLines: string[];
    error?: string;
  };
  /** OpenAI-compatible API — educational only; not a clinical engine. */
  llm?: {
    patientEducation: string[];
    /** Non-diagnostic narrative linking measures (e.g. sensory load vs mood screens). */
    howMeasuresConnect?: string[];
    /** Open-ended prompts for the clinical conversation (not a script). */
    followUpDiscussionPrompts?: string[];
    /** Multi-sentence paragraphs; citations [1]-[6] must match REPORT_ACADEMIC_REFERENCES. */
    literatureInformedParagraphs?: string[];
    disclaimer: string;
    error?: string;
  };
  /** Optional relay to PsyPack / HiBoop / Linear / CAT-MH style endpoints you configure. */
  vendorRelay?: {
    targets: string[];
    allAccepted: boolean;
    errors?: string[];
  };
};
