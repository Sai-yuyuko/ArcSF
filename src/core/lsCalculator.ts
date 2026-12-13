import { getServerNoteOverride } from '../data/serverNoteOverrides';
import {
  type AnalysisSummary,
  type AnalyzedChart,
  type ChartDataset,
  type ChartMeta,
  DEFAULT_LS_FORMULA,
  type DifficultyCode,
  type LsFormulaConfig,
  RATING_CLASS_TO_DIFF,
  type RawSt3Score,
} from '../types/arcaea';

/**
 * Known internal Arcaea `songId` -> normalized chart dataset ID aliases
 * for songs whose internal ID differs from their English title slug.
 */
const SONG_ID_ALIASES: Record<string, string> = {
  quonwacca: 'quonwacca',
  quon: 'quon',
  babaroque: 'babaroque',
  pragmatism: 'pragmatism',
  aegleseeker: 'aegleseeker',
  grievouslady: 'grievouslady',
  fractureray: 'fractureray',
  tempestissimo: 'tempestissimo',
  arcanaeden: 'arcanaeden',
  saikyostronger: 'saikyostronger',
  ringedgenesis: 'ringedgenesis',
  worldender: 'worldender',
  infinitestrife: 'infinitestrife',
  viciousheroism: 'viciousheroism',
  maliciousmischance: 'maliciousmischance',
  sayonarahatsukoi: 'sayonarahatsukoi',
  infinityheaven: 'infinityheaven',
  snowwhite: 'snowwhite',
  inkarusi: 'inkarusi',
};

export function normalizeSongKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function getScoreGrade(score: number): AnalyzedChart['grade'] {
  if (score >= 9_900_000) return 'EX+';
  if (score >= 9_800_000) return 'EX';
  if (score >= 9_500_000) return 'AA';
  if (score >= 9_200_000) return 'A';
  if (score >= 8_900_000) return 'B';
  if (score >= 8_600_000) return 'C';
  return 'D';
}

/**
 * Estimates Lost Score (LS) using the community-derived model:
 *   LS = (C / constantDivisor) * clamp((threshold - A) / span, 0, 1)
 *
 * Returns 0 if the chart already satisfies exact >= 99.5% under PM.
 */
export function calculateEstimatedLs(
  constant: number,
  shinyRate: number,
  isCleared995: boolean,
  config: LsFormulaConfig = DEFAULT_LS_FORMULA
): number {
  if (isCleared995) return 0;
  if (constant <= 0 || config.span <= 0 || config.constantDivisor <= 0) return 0;
  const ratio = clamp((config.threshold - shinyRate) / config.span, 0, 1);
  return (constant / config.constantDivisor) * ratio;
}

/**
 * Builds a fast lookup index keyed by `${normalizedSongId}:${ratingClass}`.
 */
export function buildChartIndex(dataset: ChartDataset): Map<string, ChartMeta> {
  const index = new Map<string, ChartMeta>();
  for (const chart of dataset.charts) {
    const key = `${chart.id}:${chart.ratingClass}`;
    if (!index.has(key)) {
      index.set(key, chart);
    }
    const titleKey = `${normalizeSongKey(chart.title)}:${chart.ratingClass}`;
    if (!index.has(titleKey)) {
      index.set(titleKey, chart);
    }
  }
  return index;
}

export function matchChartMeta(
  songId: string,
  songDifficulty: number,
  index: Map<string, ChartMeta>
): ChartMeta | undefined {
  const norm = normalizeSongKey(songId);
  const direct = index.get(`${norm}:${songDifficulty}`);
  if (direct) return direct;

  const aliased = SONG_ID_ALIASES[norm];
  if (aliased) {
    const aliasHit = index.get(`${aliased}:${songDifficulty}`);
    if (aliasHit) return aliasHit;
  }

  return undefined;
}

/**
 * Analyzes raw `st3` score rows against the chart metadata dataset.
 */
export function analyzeScores(
  rawScores: RawSt3Score[],
  dataset: ChartDataset,
  formula: LsFormulaConfig = DEFAULT_LS_FORMULA
): { charts: AnalyzedChart[]; summary: AnalysisSummary } {
  const index = buildChartIndex(dataset);

  // Exclude PST (0) and PRS (1) since Global Ranking (#200) does not count them.
  // Deduplicate by (songId, songDifficulty), keeping the highest score if duplicates exist.
  const bestByChart = new Map<string, RawSt3Score>();
  for (const row of rawScores) {
    if (row.songDifficulty < 2) continue;
    const k = `${row.songId}:${row.songDifficulty}`;
    const prev = bestByChart.get(k);
    if (!prev || row.score > prev.score) {
      bestByChart.set(k, row);
    }
  }

  const charts: AnalyzedChart[] = [];

  for (const row of bestByChart.values()) {
    const normSongId = normalizeSongKey(row.songId);
    const meta = matchChartMeta(row.songId, row.songDifficulty, index);
    const override = getServerNoteOverride(normSongId, row.songDifficulty);
    const difficulty: DifficultyCode =
      override?.displayDifficulty ??
      meta?.difficulty ??
      RATING_CLASS_TO_DIFF[row.songDifficulty] ??
      'FTR';

    const recordedNotes = row.perfectCount + row.nearCount + row.missCount;
    const totalNotes = recordedNotes > 0 ? recordedNotes : (meta?.notes ?? 0);
    const serverNotes = override ? override.serverNotes : totalNotes;
    const noteDelta = Math.max(0, serverNotes - totalNotes);

    const smallPureCount = Math.max(0, row.perfectCount - row.shinyPerfectCount);
    const isPm = totalNotes > 0 && row.nearCount === 0 && row.missCount === 0;
    const isFr = totalNotes > 0 && row.missCount === 0;
    const isMax = isPm && smallPureCount === 0;
    const isEx = row.score >= 9_800_000;
    const isExPlus = row.score >= 9_900_000;
    const grade = getScoreGrade(row.score);

    // Exact integer threshold check using effective server note count:
    // (smallPure + noteDelta) / serverNotes <= 0.005 <=> (smallPure + noteDelta) * 200 <= serverNotes
    const serverErrorBudget = Math.floor(serverNotes / 200);
    const rawMaxSmallPure = serverErrorBudget - noteDelta;
    const requiresMaxForZeroLs = Boolean(override && rawMaxSmallPure < 0);
    const maxSmallPure = Math.max(0, rawMaxSmallPure);

    const isCleared995 = requiresMaxForZeroLs
      ? isPm && smallPureCount === 0
      : isPm && (smallPureCount + noteDelta) * 200 <= serverNotes;
    const neededShinyPure = isPm ? Math.max(0, smallPureCount - maxSmallPure) : null;
    const shinyRate = serverNotes > 0 ? row.shinyPerfectCount / serverNotes : 0;

    const constant = meta?.constant ?? null;
    const estimatedLs =
      constant !== null
        ? calculateEstimatedLs(constant, shinyRate, isCleared995, formula)
        : null;

    charts.push({
      key: `${row.songId}:${row.songDifficulty}`,
      songId: row.songId,
      title: meta?.title ?? row.songId,
      artist: meta?.artist ?? '',
      pack: meta?.pack ?? '',
      difficulty,
      ratingClass: row.songDifficulty,
      level: meta?.level ?? (constant !== null ? constant.toFixed(1) : '?'),
      constant,
      score: row.score,
      shinyPerfectCount: row.shinyPerfectCount,
      perfectCount: row.perfectCount,
      smallPureCount,
      nearCount: row.nearCount,
      missCount: row.missCount,
      totalNotes,
      serverNotes,
      hasServerNoteOverride: Boolean(override),
      requiresMaxForZeroLs,
      overrideReasonZh: override?.reasonZh,
      overrideReasonEn: override?.reasonEn,
      overrideNoteZh: override?.noteZh,
      overrideNoteEn: override?.noteEn,
      maxSmallPure,
      shinyRate,
      isPm,
      isFr,
      isMax,
      isEx,
      isExPlus,
      grade,
      isCleared995,
      neededShinyPure,
      estimatedLs,
      matched: meta !== undefined,
      date: row.date,
    });
  }

  const summary: AnalysisSummary = {
    totalScores: charts.length,
    matchedCount: charts.filter((c) => c.matched).length,
    unmatchedCount: charts.filter((c) => !c.matched).length,
    pmCount: charts.filter((c) => c.isPm).length,
    maxCount: charts.filter((c) => c.isMax).length,
    cleared995Count: charts.filter((c) => c.isCleared995).length,
    pendingPmCount: charts.filter((c) => c.isPm && !c.isCleared995).length,
    nonPmCount: charts.filter((c) => !c.isPm).length,
    notMaxCount: charts.filter((c) => !c.isMax).length,
    notFrCount: charts.filter((c) => !c.isFr).length,
    notExPlusCount: charts.filter((c) => !c.isExPlus).length,
    notExCount: charts.filter((c) => !c.isEx).length,
    totalEstimatedLs: charts.reduce((acc, c) => acc + (c.estimatedLs ?? 0), 0),
  };

  return { charts, summary };
}
