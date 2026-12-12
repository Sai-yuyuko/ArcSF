export type DifficultyCode = 'FTR' | 'BYD' | 'ETR' | 'INS';

export const RATING_CLASS_TO_DIFF: Record<number, DifficultyCode> = {
  2: 'FTR',
  3: 'BYD',
  4: 'ETR',
  5: 'INS',
};

export const ALL_DIFFICULTIES: DifficultyCode[] = ['FTR', 'BYD', 'ETR', 'INS'];

/** Raw score row extracted from Arcaea's local `st3` SQLite database (`scores` table). */
export interface RawSt3Score {
  songId: string;
  songDifficulty: number;
  score: number;
  shinyPerfectCount: number;
  perfectCount: number;
  nearCount: number;
  missCount: number;
  date: number;
  clearType: number | null;
}

/** Single chart metadata record from `public/data/charts.json`. */
export interface ChartMeta {
  /** Lowercase alphanumeric normalized key (used for fast matching). */
  id: string;
  slug: string;
  title: string;
  artist: string;
  pack: string;
  difficulty: DifficultyCode;
  ratingClass: number;
  level: string;
  constant: number;
  notes: number | null;
}

export interface ChartDataset {
  schemaVersion: number;
  source: string;
  gameVersion: string;
  generatedAt: string;
  syncedAt: string;
  songCount: number;
  chartCount: number;
  charts: ChartMeta[];
}

/** Configurable parameters for the community Lost Score (LS) estimation model. */
export interface LsFormulaConfig {
  /** Target Shiny Pure rate threshold (default: 0.995 = 99.5%). */
  threshold: number;
  /** Denominator span for linear scaling (default: 0.095). */
  span: number;
  /** Divisor applied to chart constant (default: 4, i.e. C / 4). */
  constantDivisor: number;
}

export const DEFAULT_LS_FORMULA: LsFormulaConfig = {
  threshold: 0.995,
  span: 0.095,
  constantDivisor: 4,
};

/** Fully analyzed chart entry ready for display in the Pending LS Table. */
export interface AnalyzedChart {
  key: string;
  songId: string;
  title: string;
  artist: string;
  pack: string;
  difficulty: DifficultyCode;
  ratingClass: number;
  level: string;
  constant: number | null;
  score: number;
  shinyPerfectCount: number;
  perfectCount: number;
  smallPureCount: number;
  nearCount: number;
  missCount: number;
  totalNotes: number;
  /** Effective server-side note count (equals totalNotes unless chart has a server note bug). */
  serverNotes: number;
  hasServerNoteOverride: boolean;
  /** True when server note delta exceeds floor(serverNotes / 200), requiring MAX (0 small PURE). */
  requiresMaxForZeroLs: boolean;
  overrideReasonZh?: string;
  overrideReasonEn?: string;
  overrideNoteZh?: string;
  overrideNoteEn?: string;
  /** Max allowed small PUREs for exact >= 99.5% under PM (0 for MAX-required charts). */
  maxSmallPure: number;
  /** Exact Shiny Pure rate: shinyPerfectCount / totalNotes (0..1). */
  shinyRate: number;
  isPm: boolean;
  isFr: boolean;
  /** True only when PM AND exact integer check smallPure * 200 <= totalNotes passes. */
  isCleared995: boolean;
  /** Number of additional Shiny PUREs needed to hit >= 99.5% (null if not PM). */
  neededShinyPure: number | null;
  /** Estimated recoverable Lost Score from the community model (null if constant unknown). */
  estimatedLs: number | null;
  matched: boolean;
  date: number;
}

export interface AnalysisSummary {
  totalScores: number;
  matchedCount: number;
  unmatchedCount: number;
  pmCount: number;
  cleared995Count: number;
  pendingPmCount: number;
  nonPmCount: number;
  totalEstimatedLs: number;
}

export type SortField =
  | 'neededShinyPure'
  | 'estimatedLs'
  | 'constant'
  | 'shinyRate'
  | 'smallPureCount'
  | 'title';

export type SortDirection = 'asc' | 'desc';
