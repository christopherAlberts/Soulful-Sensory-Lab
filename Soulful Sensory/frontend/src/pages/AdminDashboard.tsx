import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, apiForm } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { sensoryCategoryDisplayLabel } from '../config/sensoryCategoryLabels';
import Toast from '../components/Toast';
import AssessmentBatteryPicker, {
  type BatteryQuestionPreviewItem,
} from '../components/AssessmentBatteryPicker/AssessmentBatteryPicker';
import Modal from '../components/Modal';
import QuestionnaireQuestionPreview from '../components/QuestionnaireQuestionPreview/QuestionnaireQuestionPreview';
import {
  ASSESSMENT_TYPES,
  ASSESSMENT_IDS,
  STANDARDIZED_ASSESSMENT_MENU_GROUPS,
  STANDARDIZED_ASSESSMENT_IDS,
  type AssessmentId,
} from '../config/assessments';
import { PATIENT_LIFE_STAGE_OPTIONS, type PatientLifeStageValue } from '../config/patientProfile';
import { toDateInputValue } from '../utils/patientDemographics';
import {
  formatMoneyFromCents,
  majorAmountStringFromCents,
  majorAmountStringToCents,
} from '../utils/money';
import {
  PAYMENT_CURRENCY_OPTIONS,
  DEFAULT_PAYMENT_CURRENCY,
  DEFAULT_PRICE_CENTS_DISPLAY,
} from '../config/paymentCurrencies';
import { STANDARDIZED_QUESTIONS, getQuestionCountForAssessment } from '../config/standardizedAssessments';
import { SENSORY_SCALE_PRESET_LABELS } from '../config/sensoryScalePresets';
import styles from './AdminDashboard.module.css';

const ADMIN_PREVIEW_RESUME_KEY = 'ss:admin-preview-resume';
const TODO_FILTERS_STORAGE_KEY = 'ss:admin-todo-filters';

function readAdminPreviewResume(): { returnPath: string } | null {
  try {
    const raw = localStorage.getItem(ADMIN_PREVIEW_RESUME_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as { flagged?: boolean; returnPath?: string };
    if (o.flagged === true && typeof o.returnPath === 'string') return { returnPath: o.returnPath };
    return null;
  } catch {
    return null;
  }
}

const CATEGORIES = ['VISUAL', 'AUDITORY', 'TACTILE', 'PROPRIOCEPTIVE', 'VESTIBULAR', 'OLFACTORY', 'GUSTATORY', 'COMBINED_SENSORY_INPUT'];
const SCORING_TYPE_OPTIONS = [
  { value: 'SEEKING', label: 'Seeking' },
  { value: 'NEUTRAL', label: 'Neutral' },
  { value: 'SENSITIVE', label: 'Sensitive' },
] as const;
const SCALE_PRESETS = [
  { value: 'LIKERT', label: 'Agreement (Strongly Disagree → Strongly Agree)' },
  { value: 'FREQUENCY', label: 'Frequency (Never → Always)' },
  { value: 'INTENSITY', label: 'Intensity (Not at all → Extremely)' },
];
const RESPONSE_FORMAT_OPTIONS = [
  { value: 'Likert', label: 'Scale preset (1-5)' },
  { value: 'FreeText', label: 'Free text answer' },
  { value: 'ImageChoice', label: 'Choose between pictures' },
  { value: 'YesNo', label: 'Yes / No' },
  { value: 'SingleChoice', label: 'Single choice (radio options)' },
  { value: 'MultiSelect', label: 'Multi-select (checkboxes)' },
  { value: 'NumericSlider', label: 'Numeric slider' },
  { value: 'Ranking', label: 'Ranking (order preferences)' },
] as const;
type ResponseFormatValue = (typeof RESPONSE_FORMAT_OPTIONS)[number]['value'];
const BRANCH_OPERATORS = [
  { value: 'gte', label: '≥ (greater or equal)' },
  { value: 'lte', label: '≤ (less or equal)' },
  { value: 'eq', label: '= (equal)' },
  { value: 'neq', label: '≠ (not equal)' },
];

const QUESTION_ORDER_OPTIONS = [
  {
    value: 'specific' as const,
    short: 'Specific order',
    listLabel: 'Specific order (Sensory → Mood → PHQ-9 → GAD-7 → PSS-4 → WHO-5)',
  },
  {
    value: 'random' as const,
    short: 'Random order',
    listLabel: 'Random order (assessment sections shuffled)',
  },
];

const CLINICAL_STYLE_OPTIONS = [
  { value: 'balanced', label: 'Balanced' },
  { value: 'professional', label: 'Professional' },
  { value: 'conservative', label: 'Conservative' },
  { value: 'strengths_based', label: 'Strengths-based' },
  { value: 'plain_language', label: 'Plain language' },
] as const;

const REPORT_VISIBLE_GRAPH_OPTIONS = [
  { id: 'quadrantHeatmap', label: 'Quadrant heatmap', description: 'Dunn quadrant profile tiles.' },
  { id: 'radarProfile', label: 'Radar chart', description: 'Seeking and avoidance by category.' },
  { id: 'seekingAvoidanceBars', label: 'Seeking vs avoidance bars', description: 'Horizontal category comparison.' },
  { id: 'stackedCategoryDistribution', label: 'Stacked category distribution', description: 'Combined seeking/avoidance bars.' },
  { id: 'mentalHealthComparison', label: 'Mental health comparison', description: 'Normalized cross-assessment snapshot.' },
  { id: 'interpretationDistribution', label: 'Interpretation distribution', description: 'Counts by interpretation labels.' },
  { id: 'sensoryMentalHealthScatter', label: 'Sensory vs mental health scatter', description: 'Category blend vs mental health index.' },
  { id: 'severityMatrixBubble', label: 'Severity matrix bubble chart', description: 'Seeking vs avoidance with spread size.' },
  { id: 'triggerPareto', label: 'Trigger Pareto chart', description: 'Top contributing categories and cumulative line.' },
  { id: 'profileCards', label: 'Sensory profile cards', description: 'Quick per-category interpretation cards.' },
  { id: 'iconSummaryStrip', label: 'Icon summary strip', description: 'Compact top intensity categories.' },
  { id: 'bodyMap', label: 'Body map', description: 'Body-region intensity overlay.' },
  { id: 'timeSensoryHeatmap', label: 'Time x sensory heatmap', description: 'Time-slot event counts by category.' },
  { id: 'prePostIntervention', label: 'Pre/post intervention chart', description: 'Baseline vs current category values.' },
  { id: 'sensoryTrendLines', label: 'Sensory trend lines', description: 'Dominant pattern over report history.' },
] as const;

type ReportVisibleGraphId = (typeof REPORT_VISIBLE_GRAPH_OPTIONS)[number]['id'];
const DEFAULT_REPORT_VISIBLE_GRAPHS: ReportVisibleGraphId[] = REPORT_VISIBLE_GRAPH_OPTIONS.map((opt) => opt.id);

function parseReportVisibleGraphsSetting(raw: unknown): ReportVisibleGraphId[] {
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (id): id is ReportVisibleGraphId =>
      typeof id === 'string' && REPORT_VISIBLE_GRAPH_OPTIONS.some((opt) => opt.id === id)
  );
}

interface Question {
  id: string;
  questionText: string;
  helpText?: string | null;
  category: string;
  scoringType: string;
  weight: number;
  reverseScoring: boolean;
  isActive: boolean;
  orderIndex: number;
  scalePreset?: string;
  scaleLabels?: string | null;
  allowNotApplicable?: boolean;
  allowFollowUp?: boolean;
  parentQuestionId?: string | null;
  showIfQuestionId?: string | null;
  showIfOperator?: string | null;
  showIfValue?: number | null;
  scaleType?: string | null;
}

type ImageChoiceOption = {
  id: string;
  label: string;
  imageUrl: string;
  score: number;
  meaning: string;
  category?: string;
  scoringType?: string;
};

type SliderConfig = {
  min: number;
  max: number;
  step: number;
  minLabel?: string;
  maxLabel?: string;
};

function makeImageChoiceOption(partial: Partial<ImageChoiceOption> = {}): ImageChoiceOption {
  return {
    id: partial.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: partial.label || '',
    imageUrl: partial.imageUrl || '',
    score: typeof partial.score === 'number' ? partial.score : 3,
    meaning: partial.meaning || '',
    category: partial.category || 'VISUAL',
    scoringType: partial.scoringType || 'SENSITIVE',
  };
}

function parseImageChoiceOptions(scaleLabels?: string | null): ImageChoiceOption[] {
  if (!scaleLabels) return [];
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => (row && typeof row === 'object' ? row as Record<string, unknown> : null))
      .filter((row): row is Record<string, unknown> => !!row && typeof row.label === 'string' && typeof row.imageUrl === 'string')
      .map((row, idx) => {
        const numericScore = typeof row.score === 'number' ? row.score : Number(row.score);
        const score = Number.isFinite(numericScore) ? numericScore : idx + 1;
        return makeImageChoiceOption({
          id: `${idx + 1}`,
          label: String(row.label).trim(),
          imageUrl: String(row.imageUrl).trim(),
          score: Math.max(1, Math.min(5, Math.round(score))),
          meaning: typeof row.meaning === 'string' ? row.meaning.trim() : '',
          category: typeof row.category === 'string' ? row.category : 'VISUAL',
          scoringType: typeof row.scoringType === 'string' ? row.scoringType : 'SENSITIVE',
        });
      })
      .filter((row) => row.label.length > 0 && row.imageUrl.length > 0);
  } catch {
    return [];
  }
}

function parseStringOptions(scaleLabels?: string | null): string[] {
  if (!scaleLabels) return [];
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { options?: unknown }).options)) {
      return (parsed as { options: unknown[] }).options
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

function parseSliderConfig(scaleLabels?: string | null): SliderConfig {
  if (!scaleLabels) return { min: 0, max: 10, step: 1 };
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { min: 0, max: 10, step: 1 };
    }
    const rec = parsed as Record<string, unknown>;
    const minRaw = typeof rec.min === 'number' ? rec.min : Number(rec.min);
    const maxRaw = typeof rec.max === 'number' ? rec.max : Number(rec.max);
    const stepRaw = typeof rec.step === 'number' ? rec.step : Number(rec.step);
    const min = Number.isFinite(minRaw) ? Math.round(minRaw) : 0;
    const max = Number.isFinite(maxRaw) ? Math.round(maxRaw) : 10;
    const step = Number.isFinite(stepRaw) && stepRaw > 0 ? Math.round(stepRaw) : 1;
    return {
      min,
      max: max > min ? max : min + 1,
      step: step > 0 ? step : 1,
      minLabel: typeof rec.minLabel === 'string' ? rec.minLabel : '',
      maxLabel: typeof rec.maxLabel === 'string' ? rec.maxLabel : '',
    };
  } catch {
    return { min: 0, max: 10, step: 1 };
  }
}

function defaultNewQuestion() {
  return {
    questionText: '',
    helpText: '',
    category: 'VISUAL',
    scoringType: 'SEEKING',
    weight: 1,
    reverseScoring: false,
    orderIndex: 0,
    scalePreset: 'LIKERT',
    allowNotApplicable: false,
    allowFollowUp: false,
    parentQuestionId: '' as string | null,
    showIfQuestionId: '' as string | null,
    showIfOperator: 'gte' as string | null,
    showIfValue: 4 as number | null,
    scaleType: 'Likert',
  };
}

function sensoryScaleLabelsForPreview(q: Question): string[] {
  let labels: string[];
  if (q.scaleLabels) {
    try {
      const parsed = JSON.parse(q.scaleLabels) as unknown;
      if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
        labels = parsed as string[];
      } else {
        labels = SENSORY_SCALE_PRESET_LABELS[q.scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
      }
    } catch {
      labels = SENSORY_SCALE_PRESET_LABELS[q.scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
    }
  } else {
    labels = SENSORY_SCALE_PRESET_LABELS[q.scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
  }
  return q.allowNotApplicable ? [...labels, 'Not applicable'] : labels;
}

interface TherapistWithPatients {
  id: string;
  user: { id: string; email: string; firstName: string; lastName: string };
  patients: {
    id: string;
    user: { id: string; email: string; firstName: string; lastName: string };
    _count: { reports: number };
  }[];
}

interface UnassignedPatient {
  id: string;
  user: { id: string; email: string; firstName: string; lastName: string };
  _count: { reports: number };
}

type AdminTodoStatus = 'ASSIGNED' | 'PENDING' | 'REJECTED' | 'COMPLETED' | 'RESOLVED';

type AdminTodoCategory = 'GENERAL' | 'IT_DEVELOPMENT' | 'OPERATIONS' | 'CLINICAL';
type TodoAssignmentFilter = 'all' | 'assignedToMe';
type TodoStatusFilter = 'all' | AdminTodoStatus;
type TodoCategoryFilter = 'all' | AdminTodoCategory;
type TodoQuickFilter = 'none' | 'myOpen' | 'myResolved';

const ADMIN_TODO_CATEGORY_OPTIONS: { value: AdminTodoCategory; label: string }[] = [
  { value: 'GENERAL', label: 'General' },
  { value: 'IT_DEVELOPMENT', label: 'IT Development' },
  { value: 'OPERATIONS', label: 'Operations' },
  { value: 'CLINICAL', label: 'Clinical' },
];

function normalizeAdminTodoCategory(raw: string | undefined): AdminTodoCategory {
  if (raw === 'IT_DEVELOPMENT' || raw === 'OPERATIONS' || raw === 'CLINICAL' || raw === 'GENERAL') {
    return raw;
  }
  return 'GENERAL';
}

function formatAdminTodoCategory(c: AdminTodoCategory) {
  return ADMIN_TODO_CATEGORY_OPTIONS.find((o) => o.value === c)?.label ?? 'General';
}

interface AdminTodo {
  id: string;
  displayNumber: number;
  title: string;
  description: string | null;
  category?: AdminTodoCategory;
  status: AdminTodoStatus;
  assignerId: string;
  assigneeId: string;
  createdAt: string;
  updatedAt: string;
  assigner: { id: string; email: string; firstName: string; lastName: string };
  assignee: { id: string; email: string; firstName: string; lastName: string };
}

interface AdminTodoMessage {
  id: string;
  todoId: string;
  authorId: string;
  content: string;
  createdAt: string;
  author: { id: string; email: string; firstName: string; lastName: string };
}

interface AdminListUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface AdminAccount {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
}

interface AdminPatientAccount {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
  patientProfile: {
    id: string;
    createdAt: string;
    dateOfBirth?: string | null;
    phone?: string | null;
    lifeStage?: PatientLifeStageValue | null;
    therapist: { user: { firstName: string; lastName: string; email: string } } | null;
    _count: { reports: number };
  } | null;
  _count: { questionnaireResponses: number; accessCodes: number };
}

const ADMIN_TODO_COLUMNS: { status: AdminTodoStatus; label: string }[] = [
  { status: 'ASSIGNED', label: 'Assigned' },
  { status: 'PENDING', label: 'Pending' },
  { status: 'REJECTED', label: 'Rejected' },
  { status: 'COMPLETED', label: 'Completed' },
  { status: 'RESOLVED', label: 'Resolved' },
];

const ADMIN_TODO_MAIN_COLUMNS = ADMIN_TODO_COLUMNS.filter((c) => c.status !== 'RESOLVED');
const ADMIN_TODO_RESOLVED_COLUMN = ADMIN_TODO_COLUMNS.find((c) => c.status === 'RESOLVED')!;
const TODO_ASSIGNMENT_FILTER_VALUES: TodoAssignmentFilter[] = ['all', 'assignedToMe'];
const TODO_QUICK_FILTER_VALUES: TodoQuickFilter[] = ['none', 'myOpen', 'myResolved'];

function formatAdminName(u: { firstName: string; lastName: string }) {
  return `${u.firstName} ${u.lastName}`.trim() || '—';
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const CHAT_PEER_BUBBLES: { bg: string; color: string }[] = [
  { bg: '#ffffff', color: '#111b21' },
  { bg: '#fff4e6', color: '#3d2800' },
  { bg: '#e0f2fe', color: '#0c2a3d' },
  { bg: '#fce7f3', color: '#4a0d2e' },
  { bg: '#dcfce7', color: '#14532d' },
  { bg: '#f3e8ff', color: '#3b0764' },
  { bg: '#fef9c3', color: '#422006' },
  { bg: '#cffafe', color: '#164e63' },
];

const KANBAN_COLUMN_SURFACE: Record<AdminTodoStatus, string> = {
  ASSIGNED: styles.kanbanColAssigned,
  PENDING: styles.kanbanColPending,
  REJECTED: styles.kanbanColRejected,
  COMPLETED: styles.kanbanColCompleted,
  RESOLVED: styles.kanbanColResolved,
};

function truncateKanbanTitle(title: string, max = 56) {
  const t = title.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function chatBubbleColorsForUser(userId: string): { bg: string; color: string } {
  return CHAT_PEER_BUBBLES[hashString(userId) % CHAT_PEER_BUBBLES.length];
}

function formatChatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState<{
    totalUsers: number;
    totalQuestions: number;
    totalCodes: number;
    usedCodes: number;
    totalReports: number;
    totalAssessments: number;
    pendingCodeRequests: number;
  } | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  /** While editing default price as a major-unit string (e.g. 299.99); cleared on blur or when stored cents change. */
  const [defaultPriceMajorDraft, setDefaultPriceMajorDraft] = useState<string | null>(null);
  const [newTherapist, setNewTherapist] = useState({ email: '', password: 'changeme123', firstName: '', lastName: '' });
  const [newAdmin, setNewAdmin] = useState({ email: '', password: 'changeme123', firstName: '', lastName: '' });
  const [adminsList, setAdminsList] = useState<AdminAccount[] | null>(null);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [adminEditDraft, setAdminEditDraft] = useState({ email: '', firstName: '', lastName: '', password: '' });
  const [codes, setCodes] = useState<{ code: string; usedAt: string | null }[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [therapistsData, setTherapistsData] = useState<{
    therapists: TherapistWithPatients[];
    unassigned: UnassignedPatient[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [newQuestion, setNewQuestion] = useState(defaultNewQuestion);
  const [imageChoiceOptions, setImageChoiceOptions] = useState<ImageChoiceOption[]>([]);
  const [imageOptionLabelDraft, setImageOptionLabelDraft] = useState('');
  const [imageOptionUrlDraft, setImageOptionUrlDraft] = useState('');
  const [imageOptionScoreDraft, setImageOptionScoreDraft] = useState('3');
  const [imageOptionMeaningDraft, setImageOptionMeaningDraft] = useState('');
  const [imageOptionCategoryDraft, setImageOptionCategoryDraft] = useState('VISUAL');
  const [imageOptionScoringTypeDraft, setImageOptionScoringTypeDraft] = useState('SENSITIVE');
  const [imageOptionFileDraft, setImageOptionFileDraft] = useState<File | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [customOptionsDraft, setCustomOptionsDraft] = useState('');
  const [sliderMinDraft, setSliderMinDraft] = useState('0');
  const [sliderMaxDraft, setSliderMaxDraft] = useState('10');
  const [sliderStepDraft, setSliderStepDraft] = useState('1');
  const [sliderMinLabelDraft, setSliderMinLabelDraft] = useState('');
  const [sliderMaxLabelDraft, setSliderMaxLabelDraft] = useState('');
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'settings' | 'users' | 'codes' | 'todos' | 'questionnaire' | 'demoTest'
  >('overview');
  const [usersSubTab, setUsersSubTab] = useState<'patients' | 'therapists' | 'admins'>('patients');
  const [codesSubTab, setCodesSubTab] = useState<'generate' | 'requests'>('generate');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [codeRequests, setCodeRequests] = useState<any[]>([]);
  const [questionCategoryFilter, setQuestionCategoryFilter] = useState<string>('');
  const [questionStatusFilter, setQuestionStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [defaultAssessments, setDefaultAssessments] = useState<AssessmentId[]>(['sensory', 'sentiment']);
  const [reportVisibleGraphs, setReportVisibleGraphs] = useState<ReportVisibleGraphId[]>(DEFAULT_REPORT_VISIBLE_GRAPHS);
  const [reportGraphsExpanded, setReportGraphsExpanded] = useState(false);
  const [previewRandomLoading, setPreviewRandomLoading] = useState(false);
  const [questionnaireOrder, setQuestionnaireOrder] = useState<'specific' | 'random'>('specific');
  const [questionOrderMenuOpen, setQuestionOrderMenuOpen] = useState(false);
  const questionOrderMenuRef = useRef<HTMLDivElement>(null);
  const [questionnaireSubTab, setQuestionnaireSubTab] = useState<AssessmentId>('sensory');
  const [moodQuestions, setMoodQuestions] = useState<{ id: string; questionText: string; scale: string[]; scoringKey?: string | null; orderIndex: number; isActive: boolean }[]>([]);
  const [moodQuestionModalOpen, setMoodQuestionModalOpen] = useState(false);
  const [editingMoodQuestion, setEditingMoodQuestion] = useState<typeof moodQuestions[0] | null>(null);
  const [newMoodQuestion, setNewMoodQuestion] = useState({ questionText: '', scaleLabels: '', scoringKey: '' as string });
  const [adminTodos, setAdminTodos] = useState<AdminTodo[]>([]);
  const [adminUsersForTodos, setAdminUsersForTodos] = useState<AdminListUser[]>([]);
  const [todoModalOpen, setTodoModalOpen] = useState(false);
  const [newAdminTodo, setNewAdminTodo] = useState({
    title: '',
    description: '',
    assigneeId: '',
    category: 'GENERAL' as AdminTodoCategory,
  });
  const [todoSearchQuery, setTodoSearchQuery] = useState('');
  const [todoAssignmentFilter, setTodoAssignmentFilter] = useState<TodoAssignmentFilter>('all');
  const [todoStatusFilter, setTodoStatusFilter] = useState<TodoStatusFilter>('all');
  const [todoCategoryFilter, setTodoCategoryFilter] = useState<TodoCategoryFilter>('all');
  const [todoAssigneeFilter, setTodoAssigneeFilter] = useState<string>('all');
  const [todoQuickFilter, setTodoQuickFilter] = useState<TodoQuickFilter>('none');
  const [todoUpdatedFrom, setTodoUpdatedFrom] = useState('');
  const [todoUpdatedTo, setTodoUpdatedTo] = useState('');
  const [todoFiltersExpanded, setTodoFiltersExpanded] = useState(false);
  const draggingTodoIdRef = useRef<string | null>(null);
  const [todoDetailId, setTodoDetailId] = useState<string | null>(null);
  const [detailForm, setDetailForm] = useState<{
    title: string;
    description: string;
    assigneeId: string;
    category: AdminTodoCategory;
    status: AdminTodoStatus;
  } | null>(null);
  const [todoMessages, setTodoMessages] = useState<Record<string, AdminTodoMessage[]>>({});
  const [todoChatLoading, setTodoChatLoading] = useState<Record<string, boolean>>({});
  const [todoChatDraft, setTodoChatDraft] = useState<Record<string, string>>({});
  const [todoDeletingMessageIds, setTodoDeletingMessageIds] = useState<Record<string, boolean>>({});
  const todoChatThreadRef = useRef<HTMLDivElement | null>(null);
  const [patientsList, setPatientsList] = useState<AdminPatientAccount[] | null>(null);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [patientEditDraft, setPatientEditDraft] = useState({
    email: '',
    firstName: '',
    lastName: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    lifeStage: '' as PatientLifeStageValue | '',
  });
  const [previewWizardResume, setPreviewWizardResume] = useState<{ returnPath: string } | null>(() =>
    readAdminPreviewResume()
  );

  const sensoryQuestionPreviewItems = useMemo((): BatteryQuestionPreviewItem[] => {
    const active = questions.filter((q) => q.isActive);
    const parents = active.filter((q) => !q.parentQuestionId).sort((a, b) => a.orderIndex - b.orderIndex);
    const subs = active.filter((q) => q.parentQuestionId);
    const out: BatteryQuestionPreviewItem[] = [];
    for (const p of parents) {
      out.push({
        questionText: p.questionText,
        scale: sensoryScaleLabelsForPreview(p),
      });
      const childs = subs
        .filter((s) => s.parentQuestionId === p.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      for (const s of childs) {
        out.push({
          questionText: s.questionText,
          scale: sensoryScaleLabelsForPreview(s),
          indent: true,
        });
      }
    }
    return out;
  }, [questions]);

  const moodQuestionPreviewItems = useMemo((): BatteryQuestionPreviewItem[] => {
    return moodQuestions
      .filter((q) => q.isActive)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((q) => ({
        questionText: q.questionText,
        scale: q.scale,
      }));
  }, [moodQuestions]);

  const loadAdminTodos = useCallback(() => {
    api<AdminTodo[]>('/staff/todos')
      .then(setAdminTodos)
      .catch(() => setAdminTodos([]));
  }, []);

  const loadTherapistsData = useCallback(() => {
    api<{ therapists: TherapistWithPatients[]; unassigned: UnassignedPatient[] }>('/admin/therapists-with-patients')
      .then(setTherapistsData)
      .catch(() => setTherapistsData({ therapists: [], unassigned: [] }));
  }, []);

  const loadPatientsList = useCallback(() => {
    setPatientsLoading(true);
    api<AdminPatientAccount[]>('/admin/patients')
      .then(setPatientsList)
      .catch(() => setPatientsList([]))
      .finally(() => setPatientsLoading(false));
  }, []);

  const loadQuestions = () => {
    api<Question[]>('/questions/all').then(setQuestions).catch(console.error);
  };

  const loadMoodQuestions = () => {
    api<{ id: string; questionText: string; scale: string[]; scoringKey?: string | null; orderIndex: number; isActive: boolean }[]>('/mood-questions')
      .then(setMoodQuestions)
      .catch(() => setMoodQuestions([]));
  };

  useEffect(() => {
    Promise.all([
      api<typeof stats>('/admin/dashboard'),
      api<Record<string, string>>('/admin/settings'),
      api<{ code: string; usedAt: string | null }[]>('/codes/admin'),
    ])
      .then(async ([s, st, c]) => {
        setStats(s);
        setSettings(st);
        let da: string[] = ['sensory', 'sentiment'];
        try {
          da = st.default_assessments ? JSON.parse(st.default_assessments) : da;
        } catch { /* use default */ }
        if (!Array.isArray(da) || da.length === 0) {
          try {
            const fallback = await api<{ assessments: string[] }>('/settings/default-assessments');
            da = Array.isArray(fallback?.assessments) ? fallback.assessments : ['sensory', 'sentiment'];
          } catch { /* use default */ }
        }
        setDefaultAssessments(da.filter((id: string) => ASSESSMENT_IDS.includes(id as AssessmentId)) as AssessmentId[]);
        setQuestionnaireOrder((st.questionnaire_order === 'random' ? 'random' : 'specific'));
        const configuredGraphs = parseReportVisibleGraphsSetting(st.report_visible_graphs);
        setReportVisibleGraphs(configuredGraphs.length > 0 ? configuredGraphs : DEFAULT_REPORT_VISIBLE_GRAPHS);
        setCodes((c as any).slice(0, 20) || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    loadTherapistsData();
  }, [loadTherapistsData]);

  // Refetch settings when switching to Settings or Demo/Test (ensures fresh data for assessments / order)
  useEffect(() => {
    if (activeTab !== 'settings' && activeTab !== 'demoTest') return;
    (async () => {
      try {
        const st = await api<Record<string, string>>('/admin/settings');
        setSettings(st);
        try {
          let da: string[] = st.default_assessments ? JSON.parse(st.default_assessments) : ['sensory', 'sentiment'];
          if (!Array.isArray(da) || da.length === 0) {
            try {
              const fallback = await api<{ assessments: string[] }>('/settings/default-assessments');
              da = Array.isArray(fallback?.assessments) ? fallback.assessments : ['sensory', 'sentiment'];
            } catch {
              da = ['sensory', 'sentiment'];
            }
          }
          setDefaultAssessments(da.filter((id: string) => ASSESSMENT_IDS.includes(id as AssessmentId)) as AssessmentId[]);
        } catch {
          setDefaultAssessments(['sensory', 'sentiment']);
        }
        setQuestionnaireOrder((st.questionnaire_order === 'random' ? 'random' : 'specific'));
        const configuredGraphs = parseReportVisibleGraphsSetting(st.report_visible_graphs);
        setReportVisibleGraphs(configuredGraphs.length > 0 ? configuredGraphs : DEFAULT_REPORT_VISIBLE_GRAPHS);
      } catch (err) {
        console.error('Failed to load settings', err);
      }
    })();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'demoTest') setQuestionOrderMenuOpen(false);
  }, [activeTab]);

  useEffect(() => {
    setPreviewWizardResume(readAdminPreviewResume());
  }, [activeTab]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TODO_FILTERS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        todoSearchQuery: string;
        todoAssignmentFilter: TodoAssignmentFilter;
        todoStatusFilter: TodoStatusFilter;
        todoCategoryFilter: TodoCategoryFilter;
        todoAssigneeFilter: string;
        todoQuickFilter: TodoQuickFilter;
        todoUpdatedFrom: string;
        todoUpdatedTo: string;
      }>;
      if (typeof parsed.todoSearchQuery === 'string') setTodoSearchQuery(parsed.todoSearchQuery);
      if (parsed.todoAssignmentFilter && TODO_ASSIGNMENT_FILTER_VALUES.includes(parsed.todoAssignmentFilter)) {
        setTodoAssignmentFilter(parsed.todoAssignmentFilter);
      }
      if (
        parsed.todoStatusFilter &&
        (parsed.todoStatusFilter === 'all' || ADMIN_TODO_COLUMNS.some((c) => c.status === parsed.todoStatusFilter))
      ) {
        setTodoStatusFilter(parsed.todoStatusFilter);
      }
      if (
        parsed.todoCategoryFilter &&
        (parsed.todoCategoryFilter === 'all' ||
          ADMIN_TODO_CATEGORY_OPTIONS.some((c) => c.value === parsed.todoCategoryFilter))
      ) {
        setTodoCategoryFilter(parsed.todoCategoryFilter);
      }
      if (typeof parsed.todoAssigneeFilter === 'string') setTodoAssigneeFilter(parsed.todoAssigneeFilter);
      if (parsed.todoQuickFilter && TODO_QUICK_FILTER_VALUES.includes(parsed.todoQuickFilter)) {
        setTodoQuickFilter(parsed.todoQuickFilter);
      }
      if (typeof parsed.todoUpdatedFrom === 'string') setTodoUpdatedFrom(parsed.todoUpdatedFrom);
      if (typeof parsed.todoUpdatedTo === 'string') setTodoUpdatedTo(parsed.todoUpdatedTo);
    } catch {
      /* ignore invalid local storage payload */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        TODO_FILTERS_STORAGE_KEY,
        JSON.stringify({
          todoSearchQuery,
          todoAssignmentFilter,
          todoStatusFilter,
          todoCategoryFilter,
          todoAssigneeFilter,
          todoQuickFilter,
          todoUpdatedFrom,
          todoUpdatedTo,
        })
      );
    } catch {
      /* ignore persistence failures */
    }
  }, [
    todoSearchQuery,
    todoAssignmentFilter,
    todoStatusFilter,
    todoCategoryFilter,
    todoAssigneeFilter,
    todoQuickFilter,
    todoUpdatedFrom,
    todoUpdatedTo,
  ]);

  useEffect(() => {
    if (!questionOrderMenuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (questionOrderMenuRef.current && !questionOrderMenuRef.current.contains(e.target as Node)) {
        setQuestionOrderMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuestionOrderMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [questionOrderMenuOpen]);

  useEffect(() => {
    if (activeTab === 'codes' && codesSubTab === 'requests') {
      api<any[]>('/admin/code-requests').then(setCodeRequests).catch(() => setCodeRequests([]));
    }
    if (activeTab === 'questionnaire' || activeTab === 'demoTest') {
      loadQuestions();
      loadMoodQuestions();
    }
    if (activeTab === 'todos') {
      loadAdminTodos();
      api<AdminAccount[]>('/admin/admins')
        .then((admins) =>
          setAdminUsersForTodos(admins.map((a) => ({ ...a, role: 'ADMIN' })))
        )
        .catch(() => setAdminUsersForTodos([]));
    }
    if (activeTab === 'users' && usersSubTab === 'admins') {
      setAdminsLoading(true);
      api<AdminAccount[]>('/admin/admins')
        .then(setAdminsList)
        .catch(() => setAdminsList([]))
        .finally(() => setAdminsLoading(false));
    }
    if (activeTab === 'users' && usersSubTab === 'patients') {
      loadPatientsList();
    }
    if (activeTab === 'users' && usersSubTab === 'therapists') {
      loadTherapistsData();
    }
  }, [activeTab, codesSubTab, usersSubTab, loadAdminTodos, loadPatientsList, loadTherapistsData]);

  useEffect(() => {
    if (!todoDetailId) return;
    if (todoMessages[todoDetailId] !== undefined) return;
    if (todoChatLoading[todoDetailId]) return;
    setTodoChatLoading((l) => ({ ...l, [todoDetailId]: true }));
    api<AdminTodoMessage[]>(`/staff/todos/${todoDetailId}/messages`)
      .then((list) => setTodoMessages((m) => ({ ...m, [todoDetailId]: list })))
      .catch(() => {
        setToast({ message: 'Could not load chat', type: 'error' });
        setTodoMessages((m) => ({ ...m, [todoDetailId]: [] }));
      })
      .finally(() => setTodoChatLoading((l) => ({ ...l, [todoDetailId]: false })));
  }, [todoDetailId, todoMessages, todoChatLoading]);

  useEffect(() => {
    if (!todoDetailId) return;
    const el = todoChatThreadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [todoMessages, todoDetailId]);

  useEffect(() => {
    if (!todoDetailId) {
      setDetailForm(null);
      return;
    }
    const t = adminTodos.find((x) => x.id === todoDetailId);
    if (t) {
      setDetailForm({
        title: t.title,
        description: t.description ?? '',
        assigneeId: t.assigneeId,
        category: normalizeAdminTodoCategory(t.category),
        status: t.status,
      });
    }
  }, [todoDetailId]);

  useEffect(() => {
    if (!todoDetailId) return;
    if (!adminTodos.some((x) => x.id === todoDetailId)) {
      setTodoDetailId(null);
    }
  }, [todoDetailId, adminTodos]);

  useEffect(() => {
    setDefaultPriceMajorDraft(null);
  }, [settings.default_price_cents]);

  const updateSetting = async (key: string, value: string | string[]) => {
    await api('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ [key]: value }),
    });
    setSettings((prev) => ({ ...prev, [key]: typeof value === 'string' ? value : JSON.stringify(value) }));
  };

  const toggleReportVisibleGraph = (graphId: ReportVisibleGraphId) => {
    setReportVisibleGraphs((prev) => {
      let next: ReportVisibleGraphId[];
      if (prev.includes(graphId)) {
        next = prev.filter((id) => id !== graphId);
        if (next.length === 0) return prev;
      } else {
        next = [...prev, graphId];
      }
      void updateSetting('report_visible_graphs', next).catch((err: unknown) => {
        setToast({
          message: err instanceof Error ? err.message : 'Could not update report chart visibility',
          type: 'error',
        });
        setReportVisibleGraphs(prev);
      });
      return next;
    });
  };

  const applyReportVisibleGraphs = (next: ReportVisibleGraphId[]) => {
    setReportVisibleGraphs((prev) => {
      const same =
        prev.length === next.length &&
        prev.every((id, idx) => id === next[idx]);
      if (same) return prev;
      void updateSetting('report_visible_graphs', next).catch((err: unknown) => {
        setToast({
          message: err instanceof Error ? err.message : 'Could not update report chart visibility',
          type: 'error',
        });
        setReportVisibleGraphs(prev);
      });
      return next;
    });
  };

  const selectAllAssessments = () => setDefaultAssessments([...ASSESSMENT_IDS]);

  const saveDefaultAssessments = async () => {
    const next = defaultAssessments;
    if (next.length === 0) return;
    try {
      let saved = false;
      for (const attempt of [
        () => api('/admin/settings', { method: 'PUT', body: JSON.stringify({ default_assessments: next }) }),
        () => api('/admin/default-assessments', { method: 'PUT', body: JSON.stringify({ assessments: next }) }),
        () => api('/settings/default-assessments', { method: 'PUT', body: JSON.stringify({ assessments: next }) }),
      ]) {
        try {
          await attempt();
          saved = true;
          break;
        } catch { /* try next */ }
      }
      if (!saved) throw new Error('All save attempts failed');
      setSettings((s) => ({ ...s, default_assessments: JSON.stringify(next) }));
      setToast({ message: 'Assessment selection saved', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to save assessment selection', type: 'error' });
    }
  };

  const createTherapist = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/admin/users', {
        method: 'POST',
        body: JSON.stringify({ ...newTherapist, role: 'THERAPIST' }),
      });
      setToast({ message: 'Therapist created successfully', type: 'success' });
      setNewTherapist({ email: '', password: 'changeme123', firstName: '', lastName: '' });
      loadTherapistsData();
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to create therapist', type: 'error' });
    }
  };

  const createAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/admin/users', {
        method: 'POST',
        body: JSON.stringify({ ...newAdmin, role: 'ADMIN' }),
      });
      setToast({ message: 'Admin created successfully', type: 'success' });
      setNewAdmin({ email: '', password: 'changeme123', firstName: '', lastName: '' });
      const list = await api<AdminAccount[]>('/admin/admins');
      setAdminsList(list);
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to create admin', type: 'error' });
    }
  };

  const startEditAdmin = (a: AdminAccount) => {
    setEditingAdminId(a.id);
    setAdminEditDraft({ email: a.email, firstName: a.firstName, lastName: a.lastName, password: '' });
  };

  const cancelEditAdmin = () => {
    setEditingAdminId(null);
    setAdminEditDraft({ email: '', firstName: '', lastName: '', password: '' });
  };

  const saveAdminEdit = async () => {
    if (!editingAdminId) return;
    const body: Record<string, string> = {
      email: adminEditDraft.email.trim(),
      firstName: adminEditDraft.firstName.trim(),
      lastName: adminEditDraft.lastName.trim(),
    };
    const pw = adminEditDraft.password.trim();
    if (pw) {
      if (pw.length < 8) {
        setToast({ message: 'New password must be at least 8 characters', type: 'error' });
        return;
      }
      body.password = pw;
    }
    try {
      await api(`/admin/admins/${editingAdminId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setToast({ message: 'Admin updated', type: 'success' });
      cancelEditAdmin();
      const list = await api<AdminAccount[]>('/admin/admins');
      setAdminsList(list);
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to update admin', type: 'error' });
    }
  };

  const deleteAdminAccount = async (id: string) => {
    if (!window.confirm('Remove this admin account? They will no longer be able to sign in.')) return;
    try {
      await api(`/admin/admins/${id}`, { method: 'DELETE' });
      setToast({ message: 'Admin removed', type: 'success' });
      if (editingAdminId === id) cancelEditAdmin();
      const list = await api<AdminAccount[]>('/admin/admins');
      setAdminsList(list);
    } catch (err: any) {
      setToast({ message: err.message || 'Could not remove admin', type: 'error' });
    }
  };

  const assignPatient = async (patientId: string, therapistId: string) => {
    try {
      await api('/admin/assign-patient', {
        method: 'POST',
        body: JSON.stringify({ patientId, therapistId }),
      });
      setToast({ message: 'Patient assigned successfully', type: 'success' });
      loadTherapistsData();
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to assign patient', type: 'error' });
    }
  };

  const startEditPatient = (p: AdminPatientAccount) => {
    setEditingPatientId(p.id);
    setPatientEditDraft({
      email: p.email,
      firstName: p.firstName,
      lastName: p.lastName,
      password: '',
      phone: p.patientProfile?.phone ?? '',
      dateOfBirth: toDateInputValue(p.patientProfile?.dateOfBirth ?? null),
      lifeStage: (p.patientProfile?.lifeStage as PatientLifeStageValue | null | undefined) ?? '',
    });
  };

  const cancelEditPatient = () => {
    setEditingPatientId(null);
    setPatientEditDraft({
      email: '',
      firstName: '',
      lastName: '',
      password: '',
      phone: '',
      dateOfBirth: '',
      lifeStage: '',
    });
  };

  const savePatientEdit = async () => {
    if (!editingPatientId) return;
    const record = patientsList?.find((x) => x.id === editingPatientId);
    const body: Record<string, string> = {
      email: patientEditDraft.email.trim(),
      firstName: patientEditDraft.firstName.trim(),
      lastName: patientEditDraft.lastName.trim(),
    };
    if (record?.patientProfile) {
      body.phone = patientEditDraft.phone.trim();
      body.dateOfBirth = patientEditDraft.dateOfBirth.trim();
      body.lifeStage = patientEditDraft.lifeStage || '';
    }
    const pw = patientEditDraft.password.trim();
    if (pw) {
      if (pw.length < 8) {
        setToast({ message: 'New password must be at least 8 characters', type: 'error' });
        return;
      }
      body.password = pw;
    }
    try {
      const updated = await api<AdminPatientAccount>(`/admin/patients/${editingPatientId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setToast({ message: 'Patient updated', type: 'success' });
      cancelEditPatient();
      setPatientsList((list) => (list ? list.map((x) => (x.id === updated.id ? updated : x)) : [updated]));
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to update patient', type: 'error' });
    }
  };

  const generateCodes = async () => {
    try {
      const r = await api<{ codes: { code: string }[] }>('/codes/generate', {
        method: 'POST',
        body: JSON.stringify({ count: 5, assessments: defaultAssessments }),
      });
      const allCodes = await api<{ code: string; usedAt: string | null }[]>('/codes/admin');
      setCodes((allCodes as any).slice(0, 20) || []);
      setToast({ message: `Generated: ${r.codes.map((c: any) => c.code).join(', ')}`, type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to generate codes', type: 'error' });
    }
  };

  const fulfillCodeRequest = async (requestId: string) => {
    try {
      const r = await api<{ codes: string[] }>(`/admin/code-requests/${requestId}/fulfill`, {
        method: 'POST',
      });
      setToast({ message: `Fulfilled: ${r.codes?.length || 0} codes generated`, type: 'success' });
      setCodeRequests((prev) => prev.filter((req) => req.id !== requestId));
      if (stats) setStats({ ...stats, pendingCodeRequests: Math.max(0, stats.pendingCodeRequests - 1) });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to fulfill request', type: 'error' });
    }
  };

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const draft = editingQuestion ?? newQuestion;
      const scaleType = (draft.scaleType ?? 'Likert') as ResponseFormatValue;
      let normalizedScaleLabels: string | null = null;
      if (scaleType === 'ImageChoice') {
        if (imageChoiceOptions.length < 2) {
          setToast({ message: 'Add at least 2 image options for this question.', type: 'error' });
          return;
        }
        const invalid = imageChoiceOptions.find((opt) => !opt.label.trim() || !opt.imageUrl.trim() || !opt.meaning.trim());
        if (invalid) {
          setToast({ message: 'Each image option needs a label, image, and result meaning.', type: 'error' });
          return;
        }
        normalizedScaleLabels = JSON.stringify(
          imageChoiceOptions.map((opt) => ({
            label: opt.label.trim(),
            imageUrl: opt.imageUrl.trim(),
            score: Math.max(1, Math.min(5, Math.round(opt.score))),
            meaning: opt.meaning.trim(),
            category: opt.category || draft.category,
            scoringType: opt.scoringType || draft.scoringType,
          }))
        );
      } else if (scaleType === 'SingleChoice' || scaleType === 'MultiSelect' || scaleType === 'Ranking') {
        const options = customOptionsDraft
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (options.length < 2) {
          setToast({ message: 'Add at least 2 options for this response format.', type: 'error' });
          return;
        }
        normalizedScaleLabels = JSON.stringify(options);
      } else if (scaleType === 'NumericSlider') {
        const min = Number(sliderMinDraft);
        const max = Number(sliderMaxDraft);
        const step = Number(sliderStepDraft);
        if (!Number.isInteger(min) || !Number.isInteger(max) || !Number.isInteger(step) || step <= 0) {
          setToast({ message: 'Slider min/max/step must be whole numbers, and step must be > 0.', type: 'error' });
          return;
        }
        if (max <= min) {
          setToast({ message: 'Slider max must be greater than min.', type: 'error' });
          return;
        }
        normalizedScaleLabels = JSON.stringify({
          min,
          max,
          step,
          minLabel: sliderMinLabelDraft.trim() || undefined,
          maxLabel: sliderMaxLabelDraft.trim() || undefined,
        });
      }
      const payload = {
        ...draft,
        helpText: draft.helpText || null,
        parentQuestionId: draft.parentQuestionId || null,
        showIfQuestionId: draft.showIfQuestionId || null,
        showIfValue: draft.showIfValue ?? null,
        scaleType,
        scaleLabels: normalizedScaleLabels,
        allowNotApplicable: scaleType === 'Likert' ? !!draft.allowNotApplicable : false,
        allowFollowUp: scaleType === 'Likert' ? !!draft.allowFollowUp : false,
      };
      if (editingQuestion) {
        await api(`/questions/${editingQuestion.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setEditingQuestion(null);
        setQuestionModalOpen(false);
      } else {
        await api('/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNewQuestion(defaultNewQuestion());
        setImageChoiceOptions([]);
        setImageOptionScoreDraft('3');
        setImageOptionMeaningDraft('');
        setCustomOptionsDraft('');
        setSliderMinDraft('0');
        setSliderMaxDraft('10');
        setSliderStepDraft('1');
        setSliderMinLabelDraft('');
        setSliderMaxLabelDraft('');
        setQuestionModalOpen(false);
      }
      loadQuestions();
      setToast({ message: editingQuestion ? 'Question updated' : 'Question added', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to save question', type: 'error' });
    }
  };

  const appendImageOption = (label: string, imageUrl: string, score: number, meaning: string) => {
    setImageChoiceOptions((prev) => [
      ...prev,
      makeImageChoiceOption({
        label: label.trim(),
        imageUrl: imageUrl.trim(),
        score,
        meaning: meaning.trim(),
        category: imageOptionCategoryDraft,
        scoringType: imageOptionScoringTypeDraft,
      }),
    ]);
  };

  const addImageUrlOption = () => {
    const label = imageOptionLabelDraft.trim();
    const imageUrl = imageOptionUrlDraft.trim();
    const score = Number(imageOptionScoreDraft);
    const meaning = imageOptionMeaningDraft.trim();
    if (!label || !imageUrl) {
      setToast({ message: 'Add both a label and image URL first.', type: 'error' });
      return;
    }
    if (!Number.isFinite(score) || score < 1 || score > 5) {
      setToast({ message: 'Set a score between 1 and 5.', type: 'error' });
      return;
    }
    appendImageOption(label, imageUrl, Math.round(score), meaning);
    setImageOptionLabelDraft('');
    setImageOptionUrlDraft('');
    setImageOptionScoreDraft('3');
    setImageOptionMeaningDraft('');
    setImageOptionCategoryDraft('VISUAL');
    setImageOptionScoringTypeDraft('SENSITIVE');
  };

  const uploadImageOptionFile = async () => {
    const label = imageOptionLabelDraft.trim();
    const score = Number(imageOptionScoreDraft);
    const meaning = imageOptionMeaningDraft.trim();
    if (!label) {
      setToast({ message: 'Add a label before uploading an image.', type: 'error' });
      return;
    }
    if (!Number.isFinite(score) || score < 1 || score > 5) {
      setToast({ message: 'Set a score between 1 and 5.', type: 'error' });
      return;
    }
    if (!imageOptionFileDraft) {
      setToast({ message: 'Choose an image file first.', type: 'error' });
      return;
    }
    const fd = new FormData();
    fd.append('image', imageOptionFileDraft);
    setImageUploading(true);
    try {
      const uploaded = await apiForm<{ imageUrl: string }>('/questions/image-upload', fd);
      if (!uploaded?.imageUrl) throw new Error('Upload succeeded but no image URL was returned');
      appendImageOption(label, uploaded.imageUrl, Math.round(score), meaning);
      setImageOptionLabelDraft('');
      setImageOptionUrlDraft('');
      setImageOptionScoreDraft('3');
      setImageOptionMeaningDraft('');
      setImageOptionCategoryDraft('VISUAL');
      setImageOptionScoringTypeDraft('SENSITIVE');
      setImageOptionFileDraft(null);
      setToast({ message: 'Image uploaded and added to options', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Could not upload image', type: 'error' });
    } finally {
      setImageUploading(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    try {
      await api(`/questions/${id}`, { method: 'DELETE' });
      loadQuestions();
      setToast({ message: 'Question deleted', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to delete question', type: 'error' });
    }
  };

  const saveMoodQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const qText = editingMoodQuestion ? editingMoodQuestion.questionText : newMoodQuestion.questionText;
    const scaleStr = editingMoodQuestion ? (editingMoodQuestion.scale?.join(', ') || '') : newMoodQuestion.scaleLabels;
    const scaleLabels = scaleStr.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    if (!qText.trim() || scaleLabels.length < 2) {
      setToast({ message: 'Question text and at least 2 scale options required', type: 'error' });
      return;
    }
    try {
      if (editingMoodQuestion) {
        await api(`/mood-questions/${editingMoodQuestion.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            questionText: qText.trim(),
            scaleLabels,
            scoringKey: (editingMoodQuestion?.scoringKey ?? newMoodQuestion.scoringKey) || null,
          }),
        });
        setToast({ message: 'Mood question updated', type: 'success' });
      } else {
        await api('/mood-questions', {
          method: 'POST',
          body: JSON.stringify({
            questionText: qText.trim(),
            scaleLabels,
            scoringKey: newMoodQuestion.scoringKey || null,
          }),
        });
        setToast({ message: 'Mood question added', type: 'success' });
      }
      setMoodQuestionModalOpen(false);
      setEditingMoodQuestion(null);
      setNewMoodQuestion({ questionText: '', scaleLabels: '', scoringKey: '' });
      loadMoodQuestions();
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to save', type: 'error' });
    }
  };

  const deleteMoodQuestion = async (id: string) => {
    if (!confirm('Delete this mood question?')) return;
    try {
      await api(`/mood-questions/${id}`, { method: 'DELETE' });
      loadMoodQuestions();
      setToast({ message: 'Mood question deleted', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to delete', type: 'error' });
    }
  };

  const patchAdminTodoStatus = async (id: string, status: AdminTodoStatus) => {
    const prev = adminTodos;
    setAdminTodos((list) => list.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      const updated = await api<AdminTodo>(`/staff/todos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setAdminTodos((list) => list.map((t) => (t.id === id ? updated : t)));
      if (todoDetailId === id) {
        setDetailForm((f) =>
          f
            ? {
                ...f,
                status: updated.status,
                category: normalizeAdminTodoCategory(updated.category),
              }
            : f
        );
      }
    } catch (err: any) {
      setAdminTodos(prev);
      setToast({ message: err.message || 'Failed to update status', type: 'error' });
    }
  };

  const createAdminTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newAdminTodo.title.trim();
    if (!title) {
      setToast({ message: 'Title is required', type: 'error' });
      return;
    }
    if (!newAdminTodo.assigneeId) {
      setToast({ message: 'Choose an assignee', type: 'error' });
      return;
    }
    try {
      const created = await api<AdminTodo>('/staff/todos', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description: newAdminTodo.description.trim() || null,
          assigneeId: newAdminTodo.assigneeId,
          category: newAdminTodo.category,
        }),
      });
      setAdminTodos((list) => [created, ...list]);
      setTodoModalOpen(false);
      setNewAdminTodo({ title: '', description: '', assigneeId: '', category: 'GENERAL' });
      setToast({ message: 'Todo assigned', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to create todo', type: 'error' });
    }
  };

  const deleteAdminTodo = async (id: string) => {
    if (!confirm('Delete this todo?')) return;
    try {
      await api(`/staff/todos/${id}`, { method: 'DELETE' });
      setAdminTodos((list) => list.filter((t) => t.id !== id));
      if (todoDetailId === id) setTodoDetailId(null);
      setTodoMessages((m) => {
        const next = { ...m };
        delete next[id];
        return next;
      });
      setTodoChatDraft((d) => {
        const next = { ...d };
        delete next[id];
        return next;
      });
      setToast({ message: 'Todo deleted', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to delete', type: 'error' });
    }
  };

  const onTodoDragStart = (e: React.DragEvent, todoId: string) => {
    draggingTodoIdRef.current = todoId;
    e.dataTransfer.setData('text/plain', todoId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onTodoDragEnd = () => {
    draggingTodoIdRef.current = null;
  };

  const onTodoColumnDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onTodoColumnDrop = (e: React.DragEvent, status: AdminTodoStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingTodoIdRef.current;
    draggingTodoIdRef.current = null;
    if (!id) return;
    const todo = adminTodos.find((t) => t.id === id);
    if (!todo || todo.status === status) return;
    void patchAdminTodoStatus(id, status);
  };

  const sendTodoChatMessage = async (todoId: string) => {
    const text = todoChatDraft[todoId] || '';
    if (!text.trim()) return;
    try {
      const msg = await api<AdminTodoMessage>(`/staff/todos/${todoId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text }),
      });
      setTodoMessages((m) => ({ ...m, [todoId]: [...(m[todoId] || []), msg] }));
      setTodoChatDraft((d) => ({ ...d, [todoId]: '' }));
    } catch (err: any) {
      setToast({ message: err.message || 'Could not send message', type: 'error' });
    }
  };

  const deleteTodoChatMessage = async (todoId: string, messageId: string) => {
    if (todoDeletingMessageIds[messageId]) return;
    try {
      setTodoDeletingMessageIds((current) => ({ ...current, [messageId]: true }));
      await api(`/staff/todos/${todoId}/messages/${messageId}`, { method: 'DELETE' });
      setTodoMessages((current) => ({
        ...current,
        [todoId]: (current[todoId] || []).filter((message) => message.id !== messageId),
      }));
    } catch (err: any) {
      setToast({ message: err.message || 'Could not delete message', type: 'error' });
    } finally {
      setTodoDeletingMessageIds((current) => {
        const next = { ...current };
        delete next[messageId];
        return next;
      });
    }
  };

  const saveTodoDetail = async () => {
    if (!todoDetailId || !detailForm) return;
    const title = detailForm.title.trim();
    if (!title) {
      setToast({ message: 'Title is required', type: 'error' });
      return;
    }
    if (!detailForm.assigneeId) {
      setToast({ message: 'Choose an assignee', type: 'error' });
      return;
    }
    try {
      const updated = await api<AdminTodo>(`/staff/todos/${todoDetailId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          description: detailForm.description.trim() || null,
          assigneeId: detailForm.assigneeId,
          status: detailForm.status,
          category: detailForm.category,
        }),
      });
      setAdminTodos((list) => list.map((t) => (t.id === todoDetailId ? updated : t)));
      setDetailForm({
        title: updated.title,
        description: updated.description ?? '',
        assigneeId: updated.assigneeId,
        category: normalizeAdminTodoCategory(updated.category),
        status: updated.status,
      });
      setToast({ message: 'Todo saved', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to save todo', type: 'error' });
    }
  };

  const normalizedTodoSearchQuery = todoSearchQuery.trim().toLowerCase();
  const filteredAdminTodos = adminTodos.filter((todo) => {
    if (todoAssignmentFilter === 'assignedToMe') {
      if (!currentUser?.id || todo.assigneeId !== currentUser.id) return false;
    }
    if (todoStatusFilter !== 'all' && todo.status !== todoStatusFilter) return false;
    if (todoCategoryFilter !== 'all' && normalizeAdminTodoCategory(todo.category) !== todoCategoryFilter) {
      return false;
    }
    if (todoAssigneeFilter !== 'all' && todo.assigneeId !== todoAssigneeFilter) return false;
    if (todoQuickFilter === 'myOpen') {
      if (!currentUser?.id || todo.assigneeId !== currentUser.id || todo.status === 'RESOLVED') return false;
    }
    if (todoQuickFilter === 'myResolved') {
      if (!currentUser?.id || todo.assigneeId !== currentUser.id || todo.status !== 'RESOLVED') return false;
    }
    if (todoUpdatedFrom || todoUpdatedTo) {
      const todoDate = new Date(todo.updatedAt);
      if (!Number.isFinite(todoDate.getTime())) return false;
      if (todoUpdatedFrom) {
        const start = new Date(`${todoUpdatedFrom}T00:00:00`);
        if (todoDate < start) return false;
      }
      if (todoUpdatedTo) {
        const end = new Date(`${todoUpdatedTo}T23:59:59.999`);
        if (todoDate > end) return false;
      }
    }
    if (!normalizedTodoSearchQuery) return true;
    const searchStack = [
      String(todo.displayNumber),
      todo.title,
      todo.description ?? '',
      formatAdminTodoCategory(normalizeAdminTodoCategory(todo.category)),
      formatAdminName(todo.assigner),
      todo.assigner.email,
      formatAdminName(todo.assignee),
      todo.assignee.email,
    ]
      .join(' ')
      .toLowerCase();
    return searchStack.includes(normalizedTodoSearchQuery);
  });

  const resetTodoFilters = () => {
    setTodoSearchQuery('');
    setTodoAssignmentFilter('all');
    setTodoStatusFilter('all');
    setTodoCategoryFilter('all');
    setTodoAssigneeFilter('all');
    setTodoQuickFilter('none');
    setTodoUpdatedFrom('');
    setTodoUpdatedTo('');
  };

  const activeTodoFilterChips = useMemo(() => {
    const chips: { id: string; label: string; onClear: () => void }[] = [];
    if (todoSearchQuery.trim()) {
      chips.push({
        id: 'search',
        label: `Search: "${todoSearchQuery.trim()}"`,
        onClear: () => setTodoSearchQuery(''),
      });
    }
    if (todoAssignmentFilter === 'assignedToMe') {
      chips.push({
        id: 'show',
        label: 'Show: Assigned to me',
        onClear: () => setTodoAssignmentFilter('all'),
      });
    }
    if (todoQuickFilter !== 'none') {
      chips.push({
        id: 'quick',
        label: todoQuickFilter === 'myOpen' ? 'Quick: My open todos' : 'Quick: My resolved todos',
        onClear: () => setTodoQuickFilter('none'),
      });
    }
    if (todoStatusFilter !== 'all') {
      chips.push({
        id: 'status',
        label: `Status: ${ADMIN_TODO_COLUMNS.find((c) => c.status === todoStatusFilter)?.label ?? todoStatusFilter}`,
        onClear: () => setTodoStatusFilter('all'),
      });
    }
    if (todoCategoryFilter !== 'all') {
      chips.push({
        id: 'category',
        label: `Category: ${formatAdminTodoCategory(todoCategoryFilter)}`,
        onClear: () => setTodoCategoryFilter('all'),
      });
    }
    if (todoAssigneeFilter !== 'all') {
      const assignee = adminUsersForTodos.find((u) => u.id === todoAssigneeFilter);
      chips.push({
        id: 'assignee',
        label: `Assignee: ${
          assignee ? `${formatAdminName(assignee)}${currentUser?.id === assignee.id ? ' (you)' : ''}` : 'Unknown'
        }`,
        onClear: () => setTodoAssigneeFilter('all'),
      });
    }
    if (todoUpdatedFrom) {
      chips.push({
        id: 'updatedFrom',
        label: `Updated from: ${todoUpdatedFrom}`,
        onClear: () => setTodoUpdatedFrom(''),
      });
    }
    if (todoUpdatedTo) {
      chips.push({
        id: 'updatedTo',
        label: `Updated to: ${todoUpdatedTo}`,
        onClear: () => setTodoUpdatedTo(''),
      });
    }
    return chips;
  }, [
    todoSearchQuery,
    todoAssignmentFilter,
    todoQuickFilter,
    todoStatusFilter,
    todoCategoryFilter,
    todoAssigneeFilter,
    todoUpdatedFrom,
    todoUpdatedTo,
    adminUsersForTodos,
    currentUser?.id,
  ]);

  if (loading || !stats) {
    return <div className={styles.loading}>Loading...</div>;
  }

  const detailTodo = todoDetailId ? adminTodos.find((t) => t.id === todoDetailId) ?? null : null;
  const advancedTodoFilterCount = activeTodoFilterChips.filter((chip) => chip.id !== 'show').length;

  const tabs: {
    id: 'overview' | 'settings' | 'users' | 'codes' | 'todos' | 'questionnaire' | 'demoTest';
    label: string;
  }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: 'Users' },
    {
      id: 'codes',
      label: stats.pendingCodeRequests ? `Codes (${stats.pendingCodeRequests})` : 'Codes',
    },
    { id: 'questionnaire', label: 'Questionnaire' },
    { id: 'demoTest', label: 'Demo/Test' },
    { id: 'todos', label: 'Todo' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className={styles.page}>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
      <h1>Admin Dashboard</h1>

      {previewWizardResume ? (
        <div className={styles.previewWizardResumeBanner} role="status">
          <p className={styles.previewWizardResumeText}>{t('questionnaire.previewResumePrompt')}</p>
          <div className={styles.previewWizardResumeActions}>
            <Link to={previewWizardResume.returnPath} className={styles.previewWizardResumeLink}>
              {t('questionnaire.previewResumeContinue')}
            </Link>
            <button
              type="button"
              className={styles.previewWizardResumeDismiss}
              onClick={() => {
                try {
                  localStorage.removeItem(ADMIN_PREVIEW_RESUME_KEY);
                } catch {
                  /* ignore */
                }
                setPreviewWizardResume(null);
              }}
            >
              {t('questionnaire.previewResumeDismiss')}
            </button>
          </div>
        </div>
      ) : null}

      {/* Mobile: dropdown */}
      <div className={styles.tabDropdown}>
        <select
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value as typeof activeTab)}
          aria-label="Select section"
        >
          {tabs.map((tab) => (
            <option key={tab.id} value={tab.id}>
              {tab.label}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop: tab buttons */}
      <nav className={styles.tabs}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'overview' && (
        <div className={styles.tabPanel}>
          <div className={styles.stats}>
            <div className={styles.statCard}>
              <span className={styles.statNum}>{stats.totalUsers}</span>
              <span className={styles.statLabel}>Users</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statNum}>{stats.totalReports}</span>
              <span className={styles.statLabel}>Reports</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statNum}>{stats.totalCodes}</span>
              <span className={styles.statLabel}>Codes</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statNum}>{stats.usedCodes}</span>
              <span className={styles.statLabel}>Used</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statNum}>{stats.totalAssessments}</span>
              <span className={styles.statLabel}>Assessment types</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className={styles.tabPanel}>
          <div className={styles.questionnaireTabHeader}>
            <div className={styles.questionnaireTypePicker}>
              <label htmlFor="admin-users-section" className={styles.questionnaireTypeLabel}>
                Users
              </label>
              <select
                id="admin-users-section"
                value={usersSubTab}
                onChange={(e) => setUsersSubTab(e.target.value as typeof usersSubTab)}
                aria-label="Users: patients, therapists, or admins"
                className={styles.questionnaireTypeSelect}
              >
                <option value="patients">Patients</option>
                <option value="therapists">Therapists</option>
                <option value="admins">Admins</option>
              </select>
            </div>
          </div>
          {usersSubTab === 'patients' && (
          <section className={`${styles.card} ${styles.patientsSectionCard}`}>
            <h2 className={styles.patientsSectionTitle}>All patient accounts</h2>
            <p className={styles.hint}>
              Every registered patient account, therapist assignment, and activity summary. Edit name, email, or reset password below. Open <strong>Users → Therapists</strong> to assign patients who have no therapist yet.
            </p>
            {patientsLoading && <p className={styles.hint}>Loading…</p>}
            {!patientsLoading && patientsList && patientsList.length === 0 && (
              <p className={styles.hint}>No patient accounts yet.</p>
            )}
            {!patientsLoading && patientsList && patientsList.length > 0 && (
              <div className={styles.patientsTableWrap}>
                <table className={styles.patientsTable}>
                  <thead className={styles.patientsTableHead}>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Joined</th>
                      <th scope="col">Therapist</th>
                      <th scope="col" className={styles.patientsTableNum}>Reports</th>
                      <th scope="col" className={styles.patientsTableNum}>Questionnaires</th>
                      <th scope="col" className={styles.patientsTableNum}>Codes used</th>
                      <th scope="col" className={styles.patientsTableActions}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientsList.map((p) => {
                      const therapistUser = p.patientProfile?.therapist?.user;
                      const therapistName = therapistUser
                        ? `${therapistUser.firstName} ${therapistUser.lastName}`.trim() || therapistUser.email
                        : '';
                      const therapistDetail = therapistUser?.email;
                      const reports = p.patientProfile?._count.reports ?? 0;
                      const isEditing = editingPatientId === p.id;
                      return (
                        <tr key={p.id}>
                          <td data-label="Name">
                            {isEditing ? (
                              <div className={styles.patientEditNameFields}>
                                <input
                                  className={styles.patientEditInput}
                                  placeholder="First name"
                                  value={patientEditDraft.firstName}
                                  onChange={(e) => setPatientEditDraft((d) => ({ ...d, firstName: e.target.value }))}
                                  aria-label="First name"
                                />
                                <input
                                  className={styles.patientEditInput}
                                  placeholder="Last name"
                                  value={patientEditDraft.lastName}
                                  onChange={(e) => setPatientEditDraft((d) => ({ ...d, lastName: e.target.value }))}
                                  aria-label="Last name"
                                />
                              </div>
                            ) : (
                              <strong>{p.firstName} {p.lastName}</strong>
                            )}
                          </td>
                          <td data-label="Email" className={styles.patientsTableEmail}>
                            {isEditing ? (
                              <input
                                className={styles.patientEditInput}
                                type="email"
                                value={patientEditDraft.email}
                                onChange={(e) => setPatientEditDraft((d) => ({ ...d, email: e.target.value }))}
                                aria-label="Email"
                              />
                            ) : (
                              p.email
                            )}
                          </td>
                          <td data-label="Joined">{formatChatTime(p.createdAt)}</td>
                          <td data-label="Therapist">
                            {!p.patientProfile && <span>No profile record</span>}
                            {p.patientProfile && !therapistUser && <span>Unassigned</span>}
                            {therapistUser && (
                              <>
                                <span>{therapistName}</span>
                                {therapistDetail && (
                                  <span className={styles.patientMeta}>
                                    <br />
                                    {therapistDetail}
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                          <td data-label="Reports" className={styles.patientsTableNum}>
                            {reports}
                          </td>
                          <td data-label="Questionnaires" className={styles.patientsTableNum}>
                            {p._count.questionnaireResponses}
                          </td>
                          <td data-label="Codes used" className={styles.patientsTableNum}>
                            {p._count.accessCodes}
                          </td>
                          <td data-label="Actions" className={styles.patientsTableActions}>
                            {isEditing ? (
                              <div className={styles.patientEditActions}>
                                {p.patientProfile && (
                                  <>
                                    <input
                                      className={styles.patientEditInput}
                                      type="tel"
                                      placeholder="Phone"
                                      value={patientEditDraft.phone}
                                      onChange={(e) => setPatientEditDraft((d) => ({ ...d, phone: e.target.value }))}
                                      aria-label="Phone"
                                    />
                                    <input
                                      className={styles.patientEditInput}
                                      type="date"
                                      value={patientEditDraft.dateOfBirth}
                                      onChange={(e) => setPatientEditDraft((d) => ({ ...d, dateOfBirth: e.target.value }))}
                                      aria-label="Date of birth"
                                    />
                                    <select
                                      className={styles.patientEditInput}
                                      value={patientEditDraft.lifeStage}
                                      onChange={(e) =>
                                        setPatientEditDraft((d) => ({
                                          ...d,
                                          lifeStage: (e.target.value as PatientLifeStageValue) || '',
                                        }))
                                      }
                                      aria-label="Life stage"
                                    >
                                      <option value="">Life stage…</option>
                                      {PATIENT_LIFE_STAGE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  </>
                                )}
                                <input
                                  className={styles.patientEditInput}
                                  type="password"
                                  autoComplete="new-password"
                                  placeholder="New password (optional)"
                                  value={patientEditDraft.password}
                                  onChange={(e) => setPatientEditDraft((d) => ({ ...d, password: e.target.value }))}
                                  aria-label="New password"
                                />
                                <button type="button" className={styles.smallBtn} onClick={savePatientEdit}>
                                  Save
                                </button>
                                <button type="button" className={styles.adminEditCancelBtn} onClick={cancelEditPatient}>
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button type="button" className={styles.smallBtn} onClick={() => startEditPatient(p)}>
                                Edit
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          )}

          {usersSubTab === 'therapists' && (
            <>
          <section className={styles.card}>
            <h2>Create therapist</h2>
            <p className={styles.hint}>Adds a therapist account and profile. Manage admin accounts under <strong>Users → Admins</strong>.</p>
            <form onSubmit={createTherapist} className={styles.form}>
              <input
                placeholder="Email"
                type="email"
                value={newTherapist.email}
                onChange={(e) => setNewTherapist((u) => ({ ...u, email: e.target.value }))}
                required
              />
              <input
                placeholder="First name"
                value={newTherapist.firstName}
                onChange={(e) => setNewTherapist((u) => ({ ...u, firstName: e.target.value }))}
              />
              <input
                placeholder="Last name"
                value={newTherapist.lastName}
                onChange={(e) => setNewTherapist((u) => ({ ...u, lastName: e.target.value }))}
              />
              <input
                placeholder="Initial password"
                type="password"
                autoComplete="new-password"
                value={newTherapist.password}
                onChange={(e) => setNewTherapist((u) => ({ ...u, password: e.target.value }))}
              />
              <button type="submit">Create therapist</button>
            </form>
          </section>

          {therapistsData && (
            <section className={styles.card}>
              <h2>Therapists & Patients</h2>
              <div className={styles.therapistsGrid}>
                {therapistsData.therapists.map((t) => (
                  <div key={t.id} className={styles.therapistCard}>
                    <div className={styles.therapistHeader}>
                      <strong>{t.user.firstName} {t.user.lastName}</strong>
                      <span className={styles.therapistEmail}>{t.user.email}</span>
                      <span className={styles.patientCount}>{t.patients.length} patient{t.patients.length !== 1 ? 's' : ''}</span>
                    </div>
                    <ul className={styles.patientList}>
                      {t.patients.length === 0 ? (
                        <li className={styles.patientItem}>No patients assigned</li>
                      ) : (
                        t.patients.map((p) => (
                          <li key={p.id} className={styles.patientItem}>
                            <span>{p.user.firstName} {p.user.lastName}</span>
                            <span className={styles.patientMeta}>{p.user.email} · {p._count.reports} report{p._count.reports !== 1 ? 's' : ''}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                ))}
              </div>
              {therapistsData.unassigned.length > 0 && (
                <div className={styles.unassignedSection}>
                  <h3>Unassigned Patients</h3>
                  <p className={styles.hint}>Assign patients to therapists using the dropdown below.</p>
                  <div className={styles.assignList}>
                    {therapistsData.unassigned.map((p) => (
                      <div key={p.id} className={styles.assignRow}>
                        <div>
                          <strong>{p.user.firstName} {p.user.lastName}</strong>
                          <span className={styles.patientMeta}>{p.user.email} · {p._count.reports} report{p._count.reports !== 1 ? 's' : ''}</span>
                        </div>
                        <div className={styles.assignActions}>
                          <select
                            className={styles.therapistSelect}
                            defaultValue=""
                            onChange={(e) => {
                              const tid = e.target.value;
                              if (tid) {
                                assignPatient(p.id, tid);
                                e.target.value = '';
                              }
                            }}
                          >
                            <option value="">Assign to...</option>
                            {therapistsData.therapists.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.user.firstName} {t.user.lastName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
            </>
          )}

          {usersSubTab === 'admins' && (
            <>
          <section className={styles.card}>
            <h2>Create admin</h2>
            <p className={styles.hint}>
              Admin accounts can access this dashboard, settings, and team todos. You need at least one admin at all times.
            </p>
            <form onSubmit={createAdminAccount} className={styles.form}>
              <input
                placeholder="Email"
                type="email"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin((u) => ({ ...u, email: e.target.value }))}
                required
              />
              <input
                placeholder="First name"
                value={newAdmin.firstName}
                onChange={(e) => setNewAdmin((u) => ({ ...u, firstName: e.target.value }))}
              />
              <input
                placeholder="Last name"
                value={newAdmin.lastName}
                onChange={(e) => setNewAdmin((u) => ({ ...u, lastName: e.target.value }))}
              />
              <input
                placeholder="Initial password"
                type="password"
                autoComplete="new-password"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin((u) => ({ ...u, password: e.target.value }))}
              />
              <button type="submit">Create admin</button>
            </form>
          </section>

          <section className={styles.card}>
            <h2>Admin accounts</h2>
            {adminsLoading && <p className={styles.hint}>Loading…</p>}
            {!adminsLoading && adminsList && adminsList.length === 0 && (
              <p className={styles.hint}>No admin accounts yet.</p>
            )}
            {!adminsLoading && adminsList && adminsList.length > 0 && (
              <div className={styles.adminAccountsList}>
                {adminsList.map((a) => {
                  const isSelf = currentUser?.id === a.id;
                  const onlyAdmin = adminsList.length <= 1;
                  const isEditing = editingAdminId === a.id;
                  return (
                    <div key={a.id} className={styles.adminAccountRow}>
                      {isEditing ? (
                        <>
                          <div className={styles.adminAccountFields}>
                            <input
                              type="email"
                              value={adminEditDraft.email}
                              onChange={(e) => setAdminEditDraft((d) => ({ ...d, email: e.target.value }))}
                              aria-label="Email"
                            />
                            <input
                              placeholder="First name"
                              value={adminEditDraft.firstName}
                              onChange={(e) => setAdminEditDraft((d) => ({ ...d, firstName: e.target.value }))}
                            />
                            <input
                              placeholder="Last name"
                              value={adminEditDraft.lastName}
                              onChange={(e) => setAdminEditDraft((d) => ({ ...d, lastName: e.target.value }))}
                            />
                            <input
                              placeholder="New password (optional, min 8)"
                              type="password"
                              autoComplete="new-password"
                              value={adminEditDraft.password}
                              onChange={(e) => setAdminEditDraft((d) => ({ ...d, password: e.target.value }))}
                            />
                          </div>
                          <div className={styles.adminAccountActions}>
                            <button type="button" className={styles.smallBtn} onClick={saveAdminEdit}>
                              Save
                            </button>
                            <button type="button" className={styles.adminEditCancelBtn} onClick={cancelEditAdmin}>
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className={styles.adminAccountInfo}>
                            <strong>{formatAdminName(a)}</strong>
                            <span className={styles.patientMeta}>
                              {a.email}
                              {isSelf ? ' · (you)' : ''}
                              <br />
                              Added {formatChatTime(a.createdAt)}
                            </span>
                          </div>
                          <div className={styles.adminAccountActions}>
                            <button type="button" className={styles.smallBtn} onClick={() => startEditAdmin(a)}>
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              disabled={isSelf || onlyAdmin}
                              title={
                                isSelf
                                  ? 'You cannot remove your own account here'
                                  : onlyAdmin
                                    ? 'Cannot remove the last admin'
                                    : undefined
                              }
                              onClick={() => deleteAdminAccount(a.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
            </>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className={styles.tabPanel}>
          <section className={styles.card}>
            <h2>Settings</h2>
            <div className={styles.settings}>
              <div className={styles.settingsSection}>
                <h3 className={styles.settingsSectionTitle}>General</h3>
                <label>
                  Payments enabled
                  <select
                    value={settings.payments_enabled ?? 'true'}
                    onChange={(e) => updateSetting('payments_enabled', e.target.value)}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label>
                  Payment currency
                  <select
                    value={(settings.payment_currency ?? DEFAULT_PAYMENT_CURRENCY).toLowerCase()}
                    onChange={(e) => updateSetting('payment_currency', e.target.value)}
                  >
                    {PAYMENT_CURRENCY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Default price (in payment currency)
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={
                      defaultPriceMajorDraft ??
                      majorAmountStringFromCents(settings.default_price_cents, DEFAULT_PRICE_CENTS_DISPLAY)
                    }
                    onChange={(e) => setDefaultPriceMajorDraft(e.target.value)}
                    onBlur={() => {
                      const baseline = majorAmountStringFromCents(
                        settings.default_price_cents,
                        DEFAULT_PRICE_CENTS_DISPLAY,
                      );
                      const raw = (defaultPriceMajorDraft ?? baseline).trim();
                      const cents = majorAmountStringToCents(raw);
                      setDefaultPriceMajorDraft(null);
                      if (cents === null) {
                        setToast({ message: 'Enter a valid price (e.g. 299.99)', type: 'error' });
                        return;
                      }
                      void updateSetting('default_price_cents', String(cents));
                    }}
                  />
                  <span className={styles.settingsPriceHint}>
                    {formatMoneyFromCents(settings.default_price_cents, settings.payment_currency)} per checkout unit
                  </span>
                </label>
              </div>

              <div className={styles.settingsSection}>
                <h3 className={styles.settingsSectionTitle}>Report</h3>
                <label>
                  Clinical wording style
                  <select
                    value={settings.clinical_style ?? 'balanced'}
                    onChange={(e) => updateSetting('clinical_style', e.target.value)}
                  >
                    {CLINICAL_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={styles.assessmentSetting}>
                  <div className={styles.reportChartSettingsHeader}>
                    <div>
                      <p className={styles.assessmentSettingTitle}>Visible charts in report</p>
                      <p className={styles.assessmentSettingHint}>
                        Choose which chart blocks are enabled by default across reports.
                      </p>
                      <p className={styles.reportChartSettingsMeta}>
                        {reportVisibleGraphs.length} of {REPORT_VISIBLE_GRAPH_OPTIONS.length} selected
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.reportChartSettingsToggle}
                    onClick={() => setReportGraphsExpanded((v) => !v)}
                    aria-expanded={reportGraphsExpanded}
                    aria-controls="report-graph-settings-list"
                  >
                    {reportGraphsExpanded ? 'Hide graph options' : 'Show graph options'}
                  </button>
                  {reportGraphsExpanded ? (
                    <div id="report-graph-settings-list" className={styles.reportChartSettingsPanel}>
                      <div className={styles.reportChartSettingsActions}>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          onClick={() => applyReportVisibleGraphs(DEFAULT_REPORT_VISIBLE_GRAPHS)}
                        >
                          Select all
                        </button>
                      </div>
                      <div className={styles.reportChartSettingsGrid}>
                        {REPORT_VISIBLE_GRAPH_OPTIONS.map((option) => (
                          <label key={option.id} className={styles.reportChartSettingItem}>
                            <input
                              type="checkbox"
                              checked={reportVisibleGraphs.includes(option.id)}
                              onChange={() => toggleReportVisibleGraph(option.id)}
                            />
                            <span>
                              <strong>{option.label}</strong>
                              <small>{option.description}</small>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'todos' && (
        <div className={styles.tabPanel}>
          <section className={`${styles.card} ${styles.todosKanbanCard}`}>
            <div className={styles.todosHeader}>
              <div>
                <h2 className={styles.todosTitle}>Team todos</h2>
                <p className={styles.hint}>
                  Columns are color-coded by status. Swipe horizontally on small screens for each status. Tap a card to edit, change status, and chat. Use the <strong>⋮⋮</strong> handle to drag between columns.
                </p>
              </div>
              <button
                type="button"
                className={styles.addTodoBtn}
                onClick={() => {
                  setNewAdminTodo((t) => ({
                    ...t,
                    assigneeId: adminUsersForTodos.length === 1 ? adminUsersForTodos[0].id : t.assigneeId,
                  }));
                  setTodoModalOpen(true);
                }}
              >
                New todo
              </button>
            </div>

            <div className={styles.todoFilterTopRow}>
              <label className={styles.todoFilterField}>
                <span>Show</span>
                <select
                  value={todoAssignmentFilter}
                  onChange={(e) => setTodoAssignmentFilter(e.target.value as TodoAssignmentFilter)}
                >
                  <option value="all">All team todos</option>
                  <option value="assignedToMe">Only assigned to me</option>
                </select>
              </label>
              <button
                type="button"
                className={styles.todoFiltersToggle}
                onClick={() => setTodoFiltersExpanded((v) => !v)}
                aria-expanded={todoFiltersExpanded}
              >
                More filters {advancedTodoFilterCount > 0 ? `(${advancedTodoFilterCount})` : ''}
              </button>
            </div>

            <div
              className={`${styles.todoFiltersPanel} ${
                todoFiltersExpanded ? styles.todoFiltersPanelOpen : ''
              }`}
            >
              <div className={styles.todoFilterBar}>
                <label className={styles.todoFilterField}>
                  <span>Search todos</span>
                  <input
                    type="search"
                    value={todoSearchQuery}
                    onChange={(e) => setTodoSearchQuery(e.target.value)}
                    placeholder="Search title, description, assignee, category…"
                  />
                </label>
                <label className={styles.todoFilterField}>
                  <span>Quick view</span>
                  <select
                    value={todoQuickFilter}
                    onChange={(e) => setTodoQuickFilter(e.target.value as TodoQuickFilter)}
                  >
                    <option value="none">None</option>
                    <option value="myOpen">My open todos</option>
                    <option value="myResolved">My resolved todos</option>
                  </select>
                </label>
                <label className={styles.todoFilterField}>
                  <span>Status</span>
                  <select
                    value={todoStatusFilter}
                    onChange={(e) => setTodoStatusFilter(e.target.value as TodoStatusFilter)}
                  >
                    <option value="all">All statuses</option>
                    {ADMIN_TODO_COLUMNS.map((col) => (
                      <option key={col.status} value={col.status}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.todoFilterField}>
                  <span>Category</span>
                  <select
                    value={todoCategoryFilter}
                    onChange={(e) => setTodoCategoryFilter(e.target.value as TodoCategoryFilter)}
                  >
                    <option value="all">All categories</option>
                    {ADMIN_TODO_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.todoFilterField}>
                  <span>Assignee</span>
                  <select
                    value={todoAssigneeFilter}
                    onChange={(e) => setTodoAssigneeFilter(e.target.value)}
                  >
                    <option value="all">All assignees</option>
                    {adminUsersForTodos.map((u) => (
                      <option key={u.id} value={u.id}>
                        {formatAdminName(u)}
                        {currentUser?.id === u.id ? ' (you)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.todoFilterField}>
                  <span>Updated from</span>
                  <input
                    type="date"
                    value={todoUpdatedFrom}
                    onChange={(e) => setTodoUpdatedFrom(e.target.value)}
                  />
                </label>
                <label className={styles.todoFilterField}>
                  <span>Updated to</span>
                  <input
                    type="date"
                    value={todoUpdatedTo}
                    onChange={(e) => setTodoUpdatedTo(e.target.value)}
                  />
                </label>
                <div className={styles.todoFilterActions}>
                  <button type="button" className={styles.smallBtn} onClick={resetTodoFilters}>
                    Clear filters
                  </button>
                </div>
              </div>
            </div>
            {activeTodoFilterChips.length > 0 ? (
              <div className={styles.todoActiveFilters}>
                {activeTodoFilterChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    className={styles.todoFilterChip}
                    onClick={chip.onClear}
                    title="Remove this filter"
                  >
                    <span>{chip.label}</span>
                    <span aria-hidden>×</span>
                  </button>
                ))}
              </div>
            ) : null}
            <p className={styles.todoFilterSummary}>
              Showing {filteredAdminTodos.length} of {adminTodos.length} todos
            </p>

            <div className={styles.kanbanBoardWrap}>
              {ADMIN_TODO_MAIN_COLUMNS.map((col) => {
                const columnTodos = filteredAdminTodos.filter((t) => t.status === col.status);
                const colSurface = KANBAN_COLUMN_SURFACE[col.status];
                return (
                  <div
                    key={col.status}
                    className={`${styles.kanbanColumn} ${colSurface}`}
                    onDragOver={onTodoColumnDragOver}
                    onDrop={(e) => onTodoColumnDrop(e, col.status)}
                  >
                    <div className={styles.kanbanColumnHeader}>
                      <span className={styles.kanbanColumnTitle}>{col.label}</span>
                      <span className={styles.kanbanColumnCount}>{columnTodos.length}</span>
                    </div>
                    <div className={styles.kanbanColumnBody}>
                      {columnTodos.length === 0 ? (
                        <p className={styles.kanbanEmpty}>Drop cards here</p>
                      ) : (
                        columnTodos.map((todo) => {
                          const assignedToCurrentUser = !!currentUser?.id && todo.assigneeId === currentUser.id;
                          return (
                          <div
                            key={todo.id}
                            className={`${styles.kanbanCardMinimal} ${assignedToCurrentUser ? styles.kanbanCardAssignedToMe : ''}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => setTodoDetailId(todo.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setTodoDetailId(todo.id);
                              }
                            }}
                          >
                            <div
                              className={styles.kanbanDragHandleOnly}
                              draggable
                              onClick={(e) => e.stopPropagation()}
                              onDragStart={(e) => onTodoDragStart(e, todo.id)}
                              onDragEnd={onTodoDragEnd}
                              title="Drag to another column"
                            >
                              <span className={styles.kanbanDragGrip} aria-hidden>⋮⋮</span>
                            </div>
                            <div className={styles.kanbanCardSummary}>
                              <span className={styles.kanbanTodoNumber}>#{todo.displayNumber}</span>
                              <span className={styles.kanbanCardTitleMinimal}>
                                {truncateKanbanTitle(todo.title)}
                              </span>
                              <div className={styles.kanbanCardFooter}>
                                <span className={styles.kanbanTodoCategory}>
                                  {formatAdminTodoCategory(normalizeAdminTodoCategory(todo.category))}
                                </span>
                                {assignedToCurrentUser ? (
                                  <span className={styles.kanbanAssignedToMePill}>Assigned to you</span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
              {(() => {
                const col = ADMIN_TODO_RESOLVED_COLUMN;
                const columnTodos = filteredAdminTodos.filter((t) => t.status === col.status);
                const colSurface = KANBAN_COLUMN_SURFACE[col.status];
                return (
                  <div
                    key={col.status}
                    className={`${styles.kanbanColumn} ${colSurface} ${styles.kanbanColumnResolved}`}
                    onDragOver={onTodoColumnDragOver}
                    onDrop={(e) => onTodoColumnDrop(e, col.status)}
                  >
                      <div className={styles.kanbanColumnHeader}>
                        <span className={styles.kanbanColumnTitle}>{col.label}</span>
                        <span className={styles.kanbanColumnCount}>{columnTodos.length}</span>
                      </div>
                      <div className={styles.kanbanColumnBody}>
                        {columnTodos.length === 0 ? (
                          <p className={styles.kanbanEmpty}>Drop cards here</p>
                        ) : (
                          columnTodos.map((todo) => {
                            const assignedToCurrentUser = !!currentUser?.id && todo.assigneeId === currentUser.id;
                            return (
                            <div
                              key={todo.id}
                              className={`${styles.kanbanCardMinimal} ${assignedToCurrentUser ? styles.kanbanCardAssignedToMe : ''}`}
                              role="button"
                              tabIndex={0}
                              onClick={() => setTodoDetailId(todo.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setTodoDetailId(todo.id);
                                }
                              }}
                            >
                              <div
                                className={styles.kanbanDragHandleOnly}
                                draggable
                                onClick={(e) => e.stopPropagation()}
                                onDragStart={(e) => onTodoDragStart(e, todo.id)}
                                onDragEnd={onTodoDragEnd}
                                title="Drag to another column"
                              >
                                <span className={styles.kanbanDragGrip} aria-hidden>⋮⋮</span>
                              </div>
                              <div className={styles.kanbanCardSummary}>
                                <span className={styles.kanbanTodoNumber}>#{todo.displayNumber}</span>
                                <span className={styles.kanbanCardTitleMinimal}>
                                  {truncateKanbanTitle(todo.title)}
                                </span>
                                <div className={styles.kanbanCardFooter}>
                                  <span className={styles.kanbanTodoCategory}>
                                    {formatAdminTodoCategory(normalizeAdminTodoCategory(todo.category))}
                                  </span>
                                  {assignedToCurrentUser ? (
                                    <span className={styles.kanbanAssignedToMePill}>Assigned to you</span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                );
              })()}
            </div>
          </section>

          <Modal
            isOpen={!!todoDetailId}
            wide
            onClose={() => setTodoDetailId(null)}
            title={detailTodo ? `Todo #${detailTodo.displayNumber}` : 'Todo'}
          >
            <div className={`${styles.todoDetailModal} ${styles.questionModalForm}`}>
              {!detailTodo || !detailForm ? (
                <p className={styles.todoDetailLoading}>Loading…</p>
              ) : (
                <>
                  <p className={styles.todoDetailMeta}>
                    From <strong>{formatAdminName(detailTodo.assigner)}</strong>
                    {currentUser?.id === detailTodo.assignerId ? ' (you)' : ''}
                    {' · '}
                    Assigned to <strong>{formatAdminName(detailTodo.assignee)}</strong>
                    {currentUser?.id === detailTodo.assigneeId ? ' (you)' : ''}
                    {' · '}
                    Last updated {new Date(detailTodo.updatedAt).toLocaleString()}
                  </p>
                  <div className={styles.formGroup}>
                    <label>Title</label>
                    <input
                      value={detailForm.title}
                      onChange={(e) => setDetailForm((f) => (f ? { ...f, title: e.target.value } : f))}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Details</label>
                    <textarea
                      rows={4}
                      value={detailForm.description}
                      onChange={(e) =>
                        setDetailForm((f) => (f ? { ...f, description: e.target.value } : f))
                      }
                      placeholder="Optional context or acceptance criteria"
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Category</label>
                    <select
                      value={detailForm.category}
                      onChange={(e) =>
                        setDetailForm((f) =>
                          f ? { ...f, category: e.target.value as AdminTodoCategory } : f
                        )
                      }
                    >
                      {ADMIN_TODO_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.todoDetailRow}>
                    <div className={styles.formGroup}>
                      <label>Assign to</label>
                      <select
                        value={detailForm.assigneeId}
                        onChange={(e) =>
                          setDetailForm((f) => (f ? { ...f, assigneeId: e.target.value } : f))
                        }
                      >
                        {adminUsersForTodos.map((u) => (
                          <option key={u.id} value={u.id}>
                            {formatAdminName(u)} ({u.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Status</label>
                      <select
                        value={detailForm.status}
                        onChange={(e) =>
                          setDetailForm((f) =>
                            f ? { ...f, status: e.target.value as AdminTodoStatus } : f
                          )
                        }
                      >
                        {ADMIN_TODO_COLUMNS.map((c) => (
                          <option key={c.status} value={c.status}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles.todoDetailActions}>
                    <button type="button" className={styles.smallBtn} onClick={() => void saveTodoDetail()}>
                      Save changes
                    </button>
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.cancelBtn}`}
                      onClick={() => setTodoDetailId(null)}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      onClick={() => void deleteAdminTodo(todoDetailId!)}
                    >
                      Delete
                    </button>
                  </div>
                  <div className={styles.todoDetailChat}>
                    <h3 className={styles.todoDetailChatTitle}>Chat</h3>
                    <div className={styles.todoChatPanel}>
                      <div
                        className={styles.todoChatThread}
                        ref={(el) => {
                          todoChatThreadRef.current = el;
                        }}
                      >
                        {todoChatLoading[todoDetailId!] && todoMessages[todoDetailId!] === undefined ? (
                          <p className={styles.todoChatLoading}>Loading…</p>
                        ) : null}
                        {(todoMessages[todoDetailId!] || []).map((m) => {
                          const mine = currentUser?.id === m.authorId;
                          const peer = mine ? null : chatBubbleColorsForUser(m.authorId);
                          return (
                            <div
                              key={m.id}
                              className={mine ? styles.todoChatRowMine : styles.todoChatRowOther}
                            >
                              <div
                                className={`${styles.todoChatBubble} ${mine ? styles.todoChatBubbleMine : ''}`}
                                style={peer ? { background: peer.bg, color: peer.color } : undefined}
                              >
                                {!mine ? (
                                  <span className={styles.todoChatAuthor}>
                                    {formatAdminName(m.author)}
                                  </span>
                                ) : null}
                                <p className={styles.todoChatText}>{m.content}</p>
                                <div className={styles.todoChatMetaRow}>
                                  <span className={styles.todoChatTime}>{formatChatTime(m.createdAt)}</span>
                                  {mine ? (
                                    <button
                                      type="button"
                                      className={styles.todoChatDeleteBtn}
                                      onClick={() => void deleteTodoChatMessage(todoDetailId!, m.id)}
                                      disabled={!!todoDeletingMessageIds[m.id]}
                                      aria-label="Delete message"
                                      title="Delete message"
                                    >
                                      Delete
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className={styles.todoChatComposer}>
                        <textarea
                          className={styles.todoChatInput}
                          placeholder="Type a message…"
                          value={todoChatDraft[todoDetailId!] || ''}
                          onChange={(e) =>
                            setTodoChatDraft((d) => ({
                              ...d,
                              [todoDetailId!]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                              e.preventDefault();
                              void sendTodoChatMessage(todoDetailId!);
                            }
                          }}
                          rows={2}
                        />
                        <button
                          type="button"
                          className={styles.todoChatSend}
                          onClick={() => void sendTodoChatMessage(todoDetailId!)}
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Modal>

          <Modal
            isOpen={todoModalOpen}
            onClose={() => {
              setTodoModalOpen(false);
              setNewAdminTodo({ title: '', description: '', assigneeId: '', category: 'GENERAL' });
            }}
            title="Assign todo to admin"
          >
            <form onSubmit={createAdminTodo} className={styles.questionModalForm}>
              <div className={styles.formGroup}>
                <label>Title</label>
                <input
                  value={newAdminTodo.title}
                  onChange={(e) => setNewAdminTodo((t) => ({ ...t, title: e.target.value }))}
                  placeholder="Short summary"
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label>
                  Details <span className={styles.optional}>(optional)</span>
                </label>
                <textarea
                  rows={4}
                  value={newAdminTodo.description}
                  onChange={(e) => setNewAdminTodo((t) => ({ ...t, description: e.target.value }))}
                  placeholder="Context, links, or acceptance criteria"
                />
              </div>
              <div className={styles.formGroup}>
                <label>Assign to</label>
                <select
                  value={newAdminTodo.assigneeId}
                  onChange={(e) => setNewAdminTodo((t) => ({ ...t, assigneeId: e.target.value }))}
                  required
                >
                  <option value="">Select admin…</option>
                  {adminUsersForTodos.map((u) => (
                    <option key={u.id} value={u.id}>
                      {formatAdminName(u)} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Category</label>
                <select
                  value={newAdminTodo.category}
                  onChange={(e) =>
                    setNewAdminTodo((t) => ({ ...t, category: e.target.value as AdminTodoCategory }))
                  }
                >
                  {ADMIN_TODO_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.smallBtn}>
                  Create
                </button>
                <button
                  type="button"
                  className={`${styles.smallBtn} ${styles.cancelBtn}`}
                  onClick={() => {
                    setTodoModalOpen(false);
                    setNewAdminTodo({ title: '', description: '', assigneeId: '', category: 'GENERAL' });
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>
        </div>
      )}

      {activeTab === 'codes' && (
        <div className={styles.tabPanel}>
          <div className={styles.questionnaireTabHeader}>
            <div className={styles.questionnaireTypePicker}>
              <label htmlFor="admin-codes-section" className={styles.questionnaireTypeLabel}>
                Codes
              </label>
              <select
                id="admin-codes-section"
                value={codesSubTab}
                onChange={(e) => setCodesSubTab(e.target.value as typeof codesSubTab)}
                aria-label="Codes: generate or review requests"
                className={styles.questionnaireTypeSelect}
              >
                <option value="generate">Generate codes</option>
                <option value="requests">
                  {stats.pendingCodeRequests
                    ? `Code requests (${stats.pendingCodeRequests})`
                    : 'Code requests'}
                </option>
              </select>
            </div>
          </div>
          {codesSubTab === 'generate' && (
            <section className={styles.card}>
              <h2>Generate Codes</h2>
              <p className={styles.hint}>Uses default assessments from Demo/Test (Demo Assessment). Generated codes are for general use (not patient-specific).</p>
              <button onClick={generateCodes}>Generate 5 Codes</button>
              <div className={styles.codeList}>
                {codes.map((c: any, i) => (
                  <div key={i} className={styles.codeRow}>
                    <code>{c.code}</code>
                    <span>{c.usedAt ? 'Used' : 'Available'}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          {codesSubTab === 'requests' && (
            <section className={styles.card}>
              <h2>Pending Code Requests</h2>
              {codeRequests.length === 0 ? (
                <p className={styles.hint}>No pending code requests.</p>
              ) : (
                <div className={styles.requestList}>
                  {codeRequests.map((req) => (
                    <div key={req.id} className={styles.requestRow}>
                      <div>
                        <strong>{req.therapist?.user?.firstName} {req.therapist?.user?.lastName}</strong>
                        <span className={styles.patientMeta}>{req.therapist?.user?.email}</span>
                        <span>Requested {req.quantity} codes</span>
                      </div>
                      <button
                        type="button"
                        className={styles.smallBtn}
                        onClick={() => fulfillCodeRequest(req.id)}
                      >
                        Fulfill
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === 'questionnaire' && (
        <div className={styles.tabPanel}>
          <div className={styles.questionnaireTabHeader}>
            <div className={styles.questionnaireTypePicker}>
              <label htmlFor="admin-questionnaire-section" className={styles.questionnaireTypeLabel}>
                Questionnaire section
              </label>
              <select
                id="admin-questionnaire-section"
                value={questionnaireSubTab}
                onChange={(e) => setQuestionnaireSubTab(e.target.value as typeof questionnaireSubTab)}
                aria-label="Select questionnaire section to configure or preview"
                className={styles.questionnaireTypeSelect}
              >
                <optgroup label="Core (editable in this tab)">
                  <option value="sensory">{ASSESSMENT_TYPES.sensory.label}</option>
                  <option value="sentiment">{ASSESSMENT_TYPES.sentiment.label}</option>
                </optgroup>
                {STANDARDIZED_ASSESSMENT_MENU_GROUPS.map((group) => (
                  <optgroup key={group.label} label={`Standardized · ${group.label}`}>
                    {group.ids.map((id) => (
                      <option key={id} value={id}>
                        {ASSESSMENT_TYPES[id]?.label || id}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <p className={styles.questionnaireTabHeaderHint}>
              Use the menu above to switch sections. Standardized scales are preview-only here; turn them on for patients under{' '}
              <strong>Demo/Test → Demo Assessment</strong>.
            </p>
          </div>
          {questionnaireSubTab === 'sensory' && (
          <section className={styles.card}>
            <h2 className={styles.sectionHeading}>Sensory Profile Questions</h2>
            <p className={styles.hint}>Add, edit, or remove sensory questions. Toggle active to hide from questionnaire.</p>

            <div className={styles.questionFilters}>
              <label>
                Category
                <select
                  value={questionCategoryFilter}
                  onChange={(e) => setQuestionCategoryFilter(e.target.value)}
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {sensoryCategoryDisplayLabel(t, c)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select
                  value={questionStatusFilter}
                  onChange={(e) => setQuestionStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                >
                  <option value="all">All</option>
                  <option value="active">Active only</option>
                  <option value="inactive">Inactive only</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setNewQuestion(defaultNewQuestion());
                  setImageChoiceOptions([]);
                  setImageOptionLabelDraft('');
                  setImageOptionUrlDraft('');
                  setImageOptionScoreDraft('3');
                  setImageOptionMeaningDraft('');
                  setImageOptionCategoryDraft('VISUAL');
                  setImageOptionScoringTypeDraft('SENSITIVE');
                  setImageOptionFileDraft(null);
                  setCustomOptionsDraft('');
                  setSliderMinDraft('0');
                  setSliderMaxDraft('10');
                  setSliderStepDraft('1');
                  setSliderMinLabelDraft('');
                  setSliderMaxLabelDraft('');
                  setQuestionModalOpen(true);
                }}
                className={styles.addQuestionBtn}
              >
                Add Question
              </button>
            </div>

            <Modal
              isOpen={questionModalOpen}
              onClose={() => {
                setQuestionModalOpen(false);
                setEditingQuestion(null);
                setImageChoiceOptions([]);
                setImageOptionLabelDraft('');
                setImageOptionUrlDraft('');
                setImageOptionScoreDraft('3');
                setImageOptionMeaningDraft('');
                setImageOptionCategoryDraft('VISUAL');
                setImageOptionScoringTypeDraft('SENSITIVE');
                setImageOptionFileDraft(null);
                setCustomOptionsDraft('');
                setSliderMinDraft('0');
                setSliderMaxDraft('10');
                setSliderStepDraft('1');
                setSliderMinLabelDraft('');
                setSliderMaxLabelDraft('');
              }}
              title={editingQuestion ? 'Edit Question' : 'Add Question'}
              wide
            >
              <form onSubmit={saveQuestion} className={styles.questionModalForm}>
                <div className={styles.formGroup}>
                  <label>Question text</label>
                  <input
                    placeholder="e.g. I enjoy bright, colorful environments"
                    value={editingQuestion?.questionText ?? newQuestion.questionText}
                    onChange={(e) =>
                      editingQuestion
                        ? setEditingQuestion((q) => (q ? { ...q, questionText: e.target.value } : null))
                        : setNewQuestion((q) => ({ ...q, questionText: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Help text <span className={styles.optional}>(optional)</span></label>
                  <textarea
                    placeholder="Additional context or instructions for the respondent, e.g. Think about how you feel in crowded spaces"
                    rows={3}
                    value={editingQuestion?.helpText ?? newQuestion.helpText}
                    onChange={(e) =>
                      editingQuestion
                        ? setEditingQuestion((q) => (q ? { ...q, helpText: e.target.value } : null))
                        : setNewQuestion((q) => ({ ...q, helpText: e.target.value }))
                    }
                  />
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Category</label>
                    <select
                      value={editingQuestion?.category ?? newQuestion.category}
                      onChange={(e) =>
                        editingQuestion
                          ? setEditingQuestion((q) => (q ? { ...q, category: e.target.value } : null))
                          : setNewQuestion((q) => ({ ...q, category: e.target.value }))
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {sensoryCategoryDisplayLabel(t, c)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.formGroup}>
                    <label>Response format</label>
                    <select
                      value={editingQuestion?.scaleType ?? newQuestion.scaleType}
                      onChange={(e) => {
                        const nextType = e.target.value as ResponseFormatValue;
                        if (nextType !== 'ImageChoice') {
                          setImageChoiceOptions([]);
                        }
                        if (editingQuestion) {
                          setEditingQuestion((q) =>
                            q
                              ? {
                                  ...q,
                                  scaleType: nextType,
                                  allowNotApplicable: nextType === 'Likert' ? q.allowNotApplicable : false,
                                  allowFollowUp: nextType === 'Likert' ? q.allowFollowUp : false,
                                }
                              : null
                          );
                        } else {
                          setNewQuestion((q) => ({
                            ...q,
                            scaleType: nextType,
                            allowNotApplicable: nextType === 'Likert' ? q.allowNotApplicable : false,
                            allowFollowUp: nextType === 'Likert' ? q.allowFollowUp : false,
                          }));
                        }
                      }}
                    >
                      {RESPONSE_FORMAT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.formGroup}>
                    <label>Scoring type</label>
                    <select
                      value={editingQuestion?.scoringType ?? newQuestion.scoringType}
                      onChange={(e) =>
                        editingQuestion
                          ? setEditingQuestion((q) => (q ? { ...q, scoringType: e.target.value } : null))
                          : setNewQuestion((q) => ({ ...q, scoringType: e.target.value }))
                      }
                    >
                      {SCORING_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Weight</label>
                    <input
                      type="number"
                      placeholder="1"
                      min="0.5"
                      step="0.5"
                      value={editingQuestion?.weight ?? newQuestion.weight}
                      onChange={(e) =>
                        editingQuestion
                          ? setEditingQuestion((q) => (q ? { ...q, weight: parseFloat(e.target.value) } : null))
                          : setNewQuestion((q) => ({ ...q, weight: parseFloat(e.target.value) || 1 }))
                      }
                    />
                  </div>
                  <div className={styles.formGroupCheck}>
                    <label className={styles.checkLabel}>
                      <input
                        type="checkbox"
                        checked={editingQuestion?.reverseScoring ?? newQuestion.reverseScoring}
                        onChange={(e) =>
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, reverseScoring: e.target.checked } : null))
                            : setNewQuestion((q) => ({ ...q, reverseScoring: e.target.checked }))
                        }
                      />
                      Reverse scoring
                    </label>
                    {editingQuestion && (
                      <label className={styles.checkLabel}>
                        <input
                          type="checkbox"
                          checked={editingQuestion.isActive}
                          onChange={(e) => setEditingQuestion((q) => (q ? { ...q, isActive: e.target.checked } : null))}
                        />
                        Active
                      </label>
                    )}
                    <label className={styles.checkLabel}>
                      <input
                        type="checkbox"
                        checked={editingQuestion?.allowNotApplicable ?? newQuestion.allowNotApplicable}
                        disabled={(editingQuestion?.scaleType ?? newQuestion.scaleType) !== 'Likert'}
                        onChange={(e) =>
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, allowNotApplicable: e.target.checked } : null))
                            : setNewQuestion((q) => ({ ...q, allowNotApplicable: e.target.checked }))
                        }
                      />
                      Allow &quot;Not applicable&quot;
                    </label>
                    <label className={styles.checkLabel}>
                      <input
                        type="checkbox"
                        checked={editingQuestion?.allowFollowUp ?? newQuestion.allowFollowUp}
                        disabled={(editingQuestion?.scaleType ?? newQuestion.scaleType) !== 'Likert'}
                        onChange={(e) =>
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, allowFollowUp: e.target.checked } : null))
                            : setNewQuestion((q) => ({ ...q, allowFollowUp: e.target.checked }))
                        }
                      />
                      Allow open-ended follow-up
                    </label>
                  </div>
                </div>
                {(editingQuestion?.scaleType ?? newQuestion.scaleType) === 'Likert' && (
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Scale preset</label>
                      <select
                        value={editingQuestion?.scalePreset ?? newQuestion.scalePreset}
                        onChange={(e) =>
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, scalePreset: e.target.value } : null))
                            : setNewQuestion((q) => ({ ...q, scalePreset: e.target.value }))
                        }
                      >
                        {SCALE_PRESETS.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                {(editingQuestion?.scaleType ?? newQuestion.scaleType) === 'ImageChoice' && (
                  <>
                    <div className={styles.formGroup}>
                      <label>Add an image option + what it means</label>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <input
                            value={imageOptionLabelDraft}
                            onChange={(e) => setImageOptionLabelDraft(e.target.value)}
                            placeholder="Image title (e.g. Bright office)"
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <input
                            type="number"
                            min={1}
                            max={5}
                            step={1}
                            value={imageOptionScoreDraft}
                            onChange={(e) => setImageOptionScoreDraft(e.target.value)}
                            placeholder="Score 1-5"
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <select value={imageOptionCategoryDraft} onChange={(e) => setImageOptionCategoryDraft(e.target.value)}>
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {sensoryCategoryDisplayLabel(t, c)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className={styles.formGroup}>
                          <select value={imageOptionScoringTypeDraft} onChange={(e) => setImageOptionScoringTypeDraft(e.target.value)}>
                            {SCORING_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <input
                            value={imageOptionMeaningDraft}
                            onChange={(e) => setImageOptionMeaningDraft(e.target.value)}
                            placeholder="Result if picked (e.g. Mild light sensitivity)"
                          />
                        </div>
                      </div>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <input
                            value={imageOptionUrlDraft}
                            onChange={(e) => setImageOptionUrlDraft(e.target.value)}
                            placeholder="https://... (image URL)"
                          />
                        </div>
                        <button type="button" className={styles.smallBtn} onClick={addImageUrlOption}>
                          Add this URL as an option
                        </button>
                      </div>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => setImageOptionFileDraft(e.target.files?.[0] ?? null)}
                          />
                        </div>
                        <button type="button" className={styles.smallBtn} onClick={uploadImageOptionFile} disabled={imageUploading}>
                          {imageUploading ? 'Adding image option...' : 'Add this image as an option'}
                        </button>
                      </div>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Configured image results</label>
                      {imageChoiceOptions.length === 0 ? (
                        <p className={styles.hint}>No image options yet. Add at least 2.</p>
                      ) : (
                        <div className={styles.imageOptionList}>
                          {imageChoiceOptions.map((opt) => (
                            <div key={opt.id} className={styles.imageOptionCard}>
                              <div className={styles.formRow}>
                                <div className={styles.formGroup}>
                                  <label>Title</label>
                                  <input
                                    value={opt.label}
                                    onChange={(e) =>
                                      setImageChoiceOptions((prev) =>
                                        prev.map((row) => (row.id === opt.id ? { ...row, label: e.target.value } : row))
                                      )
                                    }
                                  />
                                </div>
                                <div className={styles.formGroup}>
                                  <label>Score (1-5)</label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={5}
                                    step={1}
                                    value={opt.score}
                                    onChange={(e) =>
                                      setImageChoiceOptions((prev) =>
                                        prev.map((row) =>
                                          row.id === opt.id
                                            ? { ...row, score: Math.max(1, Math.min(5, Number(e.target.value) || 1)) }
                                            : row
                                        )
                                      )
                                    }
                                  />
                                </div>
                                <div className={styles.formGroup}>
                                  <label>Sense</label>
                                  <select
                                    value={opt.category || 'VISUAL'}
                                    onChange={(e) =>
                                      setImageChoiceOptions((prev) =>
                                        prev.map((row) => (row.id === opt.id ? { ...row, category: e.target.value } : row))
                                      )
                                    }
                                  >
                                    {CATEGORIES.map((c) => (
                                      <option key={c} value={c}>
                                        {sensoryCategoryDisplayLabel(t, c)}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className={styles.formGroup}>
                                  <label>Type</label>
                                  <select
                                    value={opt.scoringType || 'SENSITIVE'}
                                    onChange={(e) =>
                                      setImageChoiceOptions((prev) =>
                                        prev.map((row) => (row.id === opt.id ? { ...row, scoringType: e.target.value } : row))
                                      )
                                    }
                                  >
                                    {SCORING_TYPE_OPTIONS.map((typeOpt) => (
                                      <option key={typeOpt.value} value={typeOpt.value}>
                                        {typeOpt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div className={styles.formGroup}>
                                <label>Image URL</label>
                                <input
                                  value={opt.imageUrl}
                                  onChange={(e) =>
                                    setImageChoiceOptions((prev) =>
                                      prev.map((row) => (row.id === opt.id ? { ...row, imageUrl: e.target.value } : row))
                                    )
                                  }
                                />
                              </div>
                              <div className={styles.formGroup}>
                                <label>Result meaning</label>
                                <input
                                  value={opt.meaning}
                                  onChange={(e) =>
                                    setImageChoiceOptions((prev) =>
                                      prev.map((row) => (row.id === opt.id ? { ...row, meaning: e.target.value } : row))
                                    )
                                  }
                                />
                              </div>
                              <div className={styles.imageOptionActions}>
                                <button
                                  type="button"
                                  className={styles.dangerBtn}
                                  onClick={() => setImageChoiceOptions((prev) => prev.filter((row) => row.id !== opt.id))}
                                >
                                  Remove image
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className={styles.hint}>
                        Each image option defines its own scoring outcome. Example: score 2 + Sensitive + Visual + "Mild light sensitivity".
                      </p>
                    </div>
                  </>
                )}
                {((editingQuestion?.scaleType ?? newQuestion.scaleType) === 'SingleChoice' ||
                  (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'MultiSelect' ||
                  (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'Ranking') && (
                  <div className={styles.formGroup}>
                    <label>Options (one per line, or comma separated)</label>
                    <textarea
                      rows={5}
                      value={customOptionsDraft}
                      onChange={(e) => setCustomOptionsDraft(e.target.value)}
                      placeholder={'Option 1\nOption 2\nOption 3'}
                    />
                    <p className={styles.hint}>Add at least 2 options. These labels are shown to patients.</p>
                  </div>
                )}
                {(editingQuestion?.scaleType ?? newQuestion.scaleType) === 'NumericSlider' && (
                  <>
                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label>Slider min</label>
                        <input
                          type="number"
                          step={1}
                          value={sliderMinDraft}
                          onChange={(e) => setSliderMinDraft(e.target.value)}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Slider max</label>
                        <input
                          type="number"
                          step={1}
                          value={sliderMaxDraft}
                          onChange={(e) => setSliderMaxDraft(e.target.value)}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Slider step</label>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={sliderStepDraft}
                          onChange={(e) => setSliderStepDraft(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label>Min label <span className={styles.optional}>(optional)</span></label>
                        <input
                          value={sliderMinLabelDraft}
                          onChange={(e) => setSliderMinLabelDraft(e.target.value)}
                          placeholder="e.g. No pain"
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Max label <span className={styles.optional}>(optional)</span></label>
                        <input
                          value={sliderMaxLabelDraft}
                          onChange={(e) => setSliderMaxLabelDraft(e.target.value)}
                          placeholder="e.g. Worst pain"
                        />
                      </div>
                    </div>
                  </>
                )}
                <div className={styles.advancedSection}>
                  <h4>Branching (optional)</h4>
                  <p className={styles.hint}>Show this question only when another question meets a condition.</p>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>When question</label>
                      <select
                        value={editingQuestion?.showIfQuestionId ?? newQuestion.showIfQuestionId ?? ''}
                        onChange={(e) => {
                          const v = e.target.value || null;
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, showIfQuestionId: v } : null))
                            : setNewQuestion((q) => ({ ...q, showIfQuestionId: v }));
                        }}
                      >
                        <option value="">— None (always show) —</option>
                        {questions.filter((q) => q.id !== (editingQuestion?.id ?? '')).map((q) => (
                          <option key={q.id} value={q.id}>{q.questionText.slice(0, 50)}…</option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>is</label>
                      <select
                        value={editingQuestion?.showIfOperator ?? newQuestion.showIfOperator ?? 'gte'}
                        onChange={(e) => {
                          const v = e.target.value || null;
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, showIfOperator: v } : null))
                            : setNewQuestion((q) => ({ ...q, showIfOperator: v }));
                        }}
                      >
                        {BRANCH_OPERATORS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>value (1–5)</label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={editingQuestion?.showIfValue ?? newQuestion.showIfValue ?? 4}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          editingQuestion
                            ? setEditingQuestion((q) => (q ? { ...q, showIfValue: isNaN(v) ? null : v } : null))
                            : setNewQuestion((q) => ({ ...q, showIfValue: isNaN(v) ? null : v }));
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Sub-question of <span className={styles.optional}>(optional)</span></label>
                    <select
                      value={editingQuestion?.parentQuestionId ?? newQuestion.parentQuestionId ?? ''}
                      onChange={(e) => {
                        const v = e.target.value || null;
                        editingQuestion
                          ? setEditingQuestion((q) => (q ? { ...q, parentQuestionId: v } : null))
                          : setNewQuestion((q) => ({ ...q, parentQuestionId: v }));
                      }}
                    >
                      <option value="">— None (standalone question) —</option>
                      {questions.filter((q) => !q.parentQuestionId && q.id !== (editingQuestion?.id ?? '')).map((q) => (
                        <option key={q.id} value={q.id}>{q.questionText.slice(0, 50)}…</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className={styles.questionPreviewSection}>
                  <h4 className={styles.questionPreviewHeading}>Patient preview</h4>
                  <p className={styles.hint}>
                    How this question appears in the sensory questionnaire. Options are shown for layout only.
                  </p>
                  <QuestionnaireQuestionPreview
                    questionText={
                      (editingQuestion?.questionText ?? newQuestion.questionText).trim() ||
                      'Your question text will appear here'
                    }
                    helpText={editingQuestion?.helpText ?? newQuestion.helpText}
                    category={editingQuestion?.category ?? newQuestion.category}
                    scalePreset={editingQuestion?.scalePreset ?? newQuestion.scalePreset}
                    scaleType={editingQuestion?.scaleType ?? newQuestion.scaleType}
                    scaleLabels={
                      (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'ImageChoice'
                        ? (imageChoiceOptions.length > 0
                            ? JSON.stringify(
                                imageChoiceOptions.map((opt) => ({
                                  label: opt.label.trim(),
                                  imageUrl: opt.imageUrl.trim(),
                                  score: Math.max(1, Math.min(5, Math.round(opt.score))),
                                  meaning: opt.meaning.trim(),
                                  category: opt.category || (editingQuestion?.category ?? newQuestion.category),
                                  scoringType: opt.scoringType || (editingQuestion?.scoringType ?? newQuestion.scoringType),
                                }))
                              )
                            : null)
                        : (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'SingleChoice' ||
                          (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'MultiSelect' ||
                          (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'Ranking'
                          ? JSON.stringify(
                              customOptionsDraft
                                .split(/[\n,;]+/)
                                .map((s) => s.trim())
                                .filter(Boolean)
                            )
                          : (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'NumericSlider'
                            ? JSON.stringify({
                                min: Number(sliderMinDraft) || 0,
                                max: Number(sliderMaxDraft) || 10,
                                step: Number(sliderStepDraft) || 1,
                                minLabel: sliderMinLabelDraft.trim() || undefined,
                                maxLabel: sliderMaxLabelDraft.trim() || undefined,
                              })
                            : null
                    }
                    allowNotApplicable={
                      (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'Likert'
                        ? (editingQuestion?.allowNotApplicable ?? newQuestion.allowNotApplicable)
                        : false
                    }
                    allowFollowUp={
                      (editingQuestion?.scaleType ?? newQuestion.scaleType) === 'Likert'
                        ? (editingQuestion?.allowFollowUp ?? newQuestion.allowFollowUp)
                        : false
                    }
                  />
                </div>
                <div className={styles.formActions}>
                  <button type="submit">{editingQuestion ? 'Update' : 'Add'} Question</button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionModalOpen(false);
                      setEditingQuestion(null);
                      setImageChoiceOptions([]);
                      setImageOptionLabelDraft('');
                      setImageOptionUrlDraft('');
                      setImageOptionScoreDraft('3');
                      setImageOptionMeaningDraft('');
                      setImageOptionCategoryDraft('VISUAL');
                      setImageOptionScoringTypeDraft('SENSITIVE');
                      setImageOptionFileDraft(null);
                      setCustomOptionsDraft('');
                      setSliderMinDraft('0');
                      setSliderMaxDraft('10');
                      setSliderStepDraft('1');
                      setSliderMinLabelDraft('');
                      setSliderMaxLabelDraft('');
                    }}
                    className={styles.cancelBtn}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </Modal>

            <div className={styles.questionList}>
              {(() => {
                const filtered = questions.filter((q) => {
                  if (questionCategoryFilter && q.category !== questionCategoryFilter) return false;
                  if (questionStatusFilter === 'active' && !q.isActive) return false;
                  if (questionStatusFilter === 'inactive' && q.isActive) return false;
                  return true;
                });
                if (filtered.length === 0) {
                  return <p className={styles.hint}>No questions match the current filters.</p>;
                }
                const byCategory = CATEGORIES.reduce<Record<string, Question[]>>((acc, cat) => {
                  acc[cat] = filtered.filter((q) => q.category === cat).sort((a, b) => a.orderIndex - b.orderIndex);
                  return acc;
                }, {});
                return CATEGORIES.map((cat) => {
                  const list = byCategory[cat];
                  if (list.length === 0) return null;
                  return (
                    <details key={cat} className={styles.questionCategory}>
                      <summary className={styles.categorySummary}>
                        <span className={styles.categorySummaryLabel}>
                          {sensoryCategoryDisplayLabel(t, cat)}
                        </span>
                        <span className={styles.categorySummaryCount}>{list.length}</span>
                      </summary>
                      <div className={styles.categoryQuestionBody}>
                        {list.map((q) => (
                          <div key={q.id} className={`${styles.questionRow} ${!q.isActive ? styles.inactive : ''}`}>
                            <div className={styles.questionContent}>
                              <strong>{q.questionText}</strong>
                              <span className={styles.questionMeta}>
                                {SCORING_TYPE_OPTIONS.find((o) => o.value === q.scoringType)?.label ?? q.scoringType} • w:{q.weight}{' '}
                                {q.reverseScoring && '• Rev'} •{' '}
                                {RESPONSE_FORMAT_OPTIONS.find((opt) => opt.value === (q.scaleType ?? 'Likert'))?.label ?? 'Scale'}
                              </span>
                            </div>
                            <div className={styles.questionActions}>
                              <button
                                onClick={() => {
                                  setEditingQuestion(q);
                                  setImageChoiceOptions(q.scaleType === 'ImageChoice' ? parseImageChoiceOptions(q.scaleLabels) : []);
                                  if (q.scaleType === 'SingleChoice' || q.scaleType === 'MultiSelect' || q.scaleType === 'Ranking') {
                                    setCustomOptionsDraft(parseStringOptions(q.scaleLabels).join('\n'));
                                  } else {
                                    setCustomOptionsDraft('');
                                  }
                                  if (q.scaleType === 'NumericSlider') {
                                    const slider = parseSliderConfig(q.scaleLabels);
                                    setSliderMinDraft(String(slider.min));
                                    setSliderMaxDraft(String(slider.max));
                                    setSliderStepDraft(String(slider.step));
                                    setSliderMinLabelDraft(slider.minLabel || '');
                                    setSliderMaxLabelDraft(slider.maxLabel || '');
                                  } else {
                                    setSliderMinDraft('0');
                                    setSliderMaxDraft('10');
                                    setSliderStepDraft('1');
                                    setSliderMinLabelDraft('');
                                    setSliderMaxLabelDraft('');
                                  }
                                  setImageOptionScoreDraft('3');
                                  setImageOptionMeaningDraft('');
                                  setImageOptionCategoryDraft(q.category);
                                  setImageOptionScoringTypeDraft(q.scoringType);
                                  setQuestionModalOpen(true);
                                }}
                                className={styles.smallBtn}
                              >
                                Edit
                              </button>
                              <button onClick={() => deleteQuestion(q.id)} className={styles.dangerBtn}>Delete</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  );
                });
              })()}
            </div>
          </section>
          )}

          {questionnaireSubTab === 'sentiment' && (
          <section className={styles.card}>
            <h2 className={styles.sectionHeading}>Mood Assessment Questions</h2>
            <p className={styles.hint}>Add, edit, or remove mood questions shown in the questionnaire. Use scoring key for questions that affect the mood interpretation (moodDepression, moodInterest, moodOverall).</p>
            <button
              type="button"
              onClick={() => {
                setEditingMoodQuestion(null);
                setNewMoodQuestion({ questionText: '', scaleLabels: '', scoringKey: '' });
                setMoodQuestionModalOpen(true);
              }}
              className={styles.addQuestionBtn}
            >
              Add Mood Question
            </button>

            <Modal
              isOpen={moodQuestionModalOpen}
              onClose={() => {
                setMoodQuestionModalOpen(false);
                setEditingMoodQuestion(null);
                setNewMoodQuestion({ questionText: '', scaleLabels: '', scoringKey: '' });
              }}
              title={editingMoodQuestion ? 'Edit Mood Question' : 'Add Mood Question'}
            >
              <form onSubmit={saveMoodQuestion} className={styles.questionModalForm}>
                <div className={styles.formGroup}>
                  <label>Question text</label>
                  <input
                    placeholder="e.g. Over the past 2 weeks, how often have you felt down?"
                    value={editingMoodQuestion ? editingMoodQuestion.questionText : newMoodQuestion.questionText}
                    onChange={(e) =>
                      editingMoodQuestion
                        ? setEditingMoodQuestion((q) => (q ? { ...q, questionText: e.target.value } : null))
                        : setNewMoodQuestion((mq) => ({ ...mq, questionText: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Scale options (comma or semicolon separated)</label>
                  <input
                    placeholder="e.g. Not at all, Several days, More than half, Nearly every day"
                    value={editingMoodQuestion ? editingMoodQuestion.scale?.join(', ') : newMoodQuestion.scaleLabels}
                    onChange={(e) =>
                      editingMoodQuestion
                        ? setEditingMoodQuestion((q) => (q ? { ...q, scale: e.target.value.split(/[,;]/).map((s) => s.trim()).filter(Boolean) } : null))
                        : setNewMoodQuestion((mq) => ({ ...mq, scaleLabels: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Scoring key <span className={styles.optional}>(optional – for mood interpretation)</span></label>
                  <select
                    value={editingMoodQuestion ? (editingMoodQuestion.scoringKey || '') : newMoodQuestion.scoringKey}
                    onChange={(e) =>
                      editingMoodQuestion
                        ? setEditingMoodQuestion((q) => (q ? { ...q, scoringKey: e.target.value || null } : null))
                        : setNewMoodQuestion((mq) => ({ ...mq, scoringKey: e.target.value }))
                    }
                  >
                    <option value="">— None —</option>
                    <option value="moodDepression">moodDepression</option>
                    <option value="moodInterest">moodInterest</option>
                    <option value="moodOverall">moodOverall</option>
                  </select>
                </div>
                <div className={styles.formActions}>
                  <button type="submit">{editingMoodQuestion ? 'Update' : 'Add'} Question</button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoodQuestionModalOpen(false);
                      setEditingMoodQuestion(null);
                    }}
                    className={styles.cancelBtn}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </Modal>

            <div className={styles.questionList}>
              {moodQuestions.length === 0 ? (
                <p className={styles.hint}>No mood questions yet. Add one to get started.</p>
              ) : (
                moodQuestions.map((q) => (
                  <div key={q.id} className={styles.questionRow}>
                    <div className={styles.questionContent}>
                      <strong>{q.questionText}</strong>
                      <span className={styles.questionMeta}>
                        Scale: {q.scale?.join(' → ')} {q.scoringKey && `• Key: ${q.scoringKey}`}
                      </span>
                    </div>
                    <div className={styles.questionActions}>
                      <button
                        onClick={() => {
                          setEditingMoodQuestion(q);
                          setNewMoodQuestion({
                            questionText: q.questionText,
                            scaleLabels: q.scale?.join(', ') || '',
                            scoringKey: q.scoringKey || '',
                          });
                          setMoodQuestionModalOpen(true);
                        }}
                        className={styles.smallBtn}
                      >
                        Edit
                      </button>
                      <button onClick={() => deleteMoodQuestion(q.id)} className={styles.dangerBtn}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
          )}

          {(() => {
            const subTab = STANDARDIZED_ASSESSMENT_IDS.includes(questionnaireSubTab) ? questionnaireSubTab : null;
            if (!subTab) return null;
            return (
            <section className={styles.card} key="std">
              <h2 className={styles.sectionHeading}>{ASSESSMENT_TYPES[subTab]?.label || subTab}</h2>
              <p className={styles.hint}>
                Standardized assessment — questions are fixed and cannot be edited. Enable/disable per patient code in Demo/Test (Demo Assessment) or when therapists generate codes.
              </p>
              <div className={styles.questionList}>
                {(STANDARDIZED_QUESTIONS as Record<string, { id: string; questionText: string; scale: string[] }[]>)[subTab]?.map((q, i) => (
                  <div key={q.id} className={styles.questionRow}>
                    <div className={styles.questionContent}>
                      <strong>{i + 1}. {q.questionText}</strong>
                      <span className={styles.questionMeta}>Scale: {q.scale.join(' → ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
            );
          })()}
        </div>
      )}

      {activeTab === 'demoTest' && (
        <div className={styles.tabPanel}>
          <section className={styles.card}>
            <h2>Demo Assessment</h2>
            <div className={styles.settings}>
              <div className={styles.assessmentSetting}>
                <p className={styles.assessmentSettingHint}>Select which assessments patients receive when they purchase or redeem codes. At least one must be selected.</p>
                <p className={styles.questionCountSummary}>
                  <strong>
                    {defaultAssessments.reduce((sum, id) => sum + getQuestionCountForAssessment(id, { sensoryCount: questions.length, moodCount: moodQuestions.length }), 0)}
                  </strong> questions in questionnaire
                </p>
                <div className={styles.questionnaireOrderRow}>
                  <span className={styles.settingLabel} id="question-order-label">
                    Question order
                  </span>
                  <div
                    className={`${styles.orderSelectWrap} ${questionOrderMenuOpen ? styles.orderSelectWrapOpen : ''}`}
                    ref={questionOrderMenuRef}
                  >
                    <button
                      type="button"
                      className={styles.orderSelectButton}
                      aria-haspopup="listbox"
                      aria-expanded={questionOrderMenuOpen}
                      aria-controls="question-order-listbox"
                      id="question-order-trigger"
                      onClick={() => setQuestionOrderMenuOpen((o) => !o)}
                    >
                      <span>{QUESTION_ORDER_OPTIONS.find((o) => o.value === questionnaireOrder)?.short}</span>
                      <span className={styles.orderSelectChevron} aria-hidden />
                    </button>
                    {questionOrderMenuOpen && (
                      <ul
                        className={styles.orderSelectList}
                        id="question-order-listbox"
                        role="listbox"
                        aria-labelledby="question-order-label"
                      >
                        {QUESTION_ORDER_OPTIONS.map((opt) => (
                          <li key={opt.value} className={styles.orderSelectListItem} role="presentation">
                            <button
                              type="button"
                              role="option"
                              aria-selected={questionnaireOrder === opt.value}
                              className={`${styles.orderSelectOption} ${questionnaireOrder === opt.value ? styles.orderSelectOptionSelected : ''}`}
                              onClick={() => {
                                setQuestionnaireOrder(opt.value);
                                void updateSetting('questionnaire_order', opt.value);
                                setQuestionOrderMenuOpen(false);
                              }}
                            >
                              {opt.listLabel}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className={styles.assessmentActionsRow}>
                  <button type="button" onClick={selectAllAssessments} className={styles.assessmentActionBtn}>
                    Select All
                  </button>
                  <button type="button" onClick={saveDefaultAssessments} className={styles.saveAssessmentsBtn}>
                    Save assessment selection
                  </button>
                </div>
                <AssessmentBatteryPicker
                  selected={defaultAssessments}
                  onChange={setDefaultAssessments}
                  sensoryCount={questions.length}
                  moodCount={moodQuestions.length}
                  sensoryQuestionPreviewItems={sensoryQuestionPreviewItems}
                  moodQuestionPreviewItems={moodQuestionPreviewItems}
                />
                <div className={styles.previewReportRow}>
                  <p className={styles.previewReportLead}>Preview reports for the assessment selection above (each option opens in a new tab).</p>
                  <div className={styles.previewReportActions}>
                    <Link
                      to={`/report/preview?assessments=${encodeURIComponent(defaultAssessments.join(','))}`}
                      className={styles.previewReportBtn}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Static sample report
                    </Link>
                    <Link
                      to={`/report/preview/wizard?assessments=${encodeURIComponent(defaultAssessments.join(','))}`}
                      className={`${styles.previewReportBtn} ${styles.previewReportBtnSecondary}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Fill questionnaire &amp; preview
                    </Link>
                    <button
                      type="button"
                      className={`${styles.previewReportBtn} ${styles.previewReportBtnSecondary}`}
                      disabled={previewRandomLoading}
                      onClick={async () => {
                        setPreviewRandomLoading(true);
                        try {
                          const data = await api<Record<string, unknown>>('/report-preview', {
                            method: 'POST',
                            body: JSON.stringify({
                              assessments: defaultAssessments,
                              randomize: true,
                            }),
                          });
                          localStorage.setItem('ss:admin-report-preview', JSON.stringify(data));
                          window.open(
                            `/report/preview?assessments=${encodeURIComponent(defaultAssessments.join(','))}&source=session`,
                            '_blank',
                            'noopener,noreferrer'
                          );
                        } catch (err) {
                          setToast({
                            message: err instanceof Error ? err.message : 'Could not build random preview',
                            type: 'error',
                          });
                        } finally {
                          setPreviewRandomLoading(false);
                        }
                      }}
                    >
                      {previewRandomLoading ? 'Building…' : 'Random answers &amp; preview'}
                    </button>
                  </div>
                  <span className={styles.previewReportHint}>
                    The static sample uses fixed demo scores. Use fill or random to run real scoring on your current questions and mood items.
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
