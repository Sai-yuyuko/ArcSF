import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Database,
  FileUp,
  HelpCircle,
  Languages,
  Moon,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { St3GuideModal } from './components/St3GuideModal';
import { DEMO_ST3_SCORES } from './core/demoData';
import { analyzeScores } from './core/lsCalculator';
import { parseSt3Buffer } from './core/st3Parser';
import { type Locale, TRANSLATIONS } from './i18n/translations';
import {
  ALL_DIFFICULTIES,
  type AnalyzedChart,
  type ChartDataset,
  DEFAULT_LS_FORMULA,
  type DifficultyCode,
  type GoalCategory,
  type LsFormulaConfig,
  type RawSt3Score,
  type SortDirection,
  type SortField,
} from './types/arcaea';

type ThemeMode = 'dark' | 'light';

const STORAGE_SCORES_KEY = 'arcsf_scores_v1';
const STORAGE_META_KEY = 'arcsf_meta_v1';
const STORAGE_LOCALE_KEY = 'arcsf_locale_v1';
const STORAGE_THEME_KEY = 'arcsf_theme_v1';

interface StoredMeta {
  fileName: string;
  isDemo: boolean;
  loadedAt: string;
}

function getDiffBadgeStyle(diff: DifficultyCode): CSSProperties {
  const key = diff.toLowerCase();
  return {
    background: `var(--diff-${key}-bg)`,
    color: `var(--diff-${key}-text)`,
    border: `1px solid var(--diff-${key}-border)`,
  };
}

function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_LOCALE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const t = TRANSLATIONS[locale];

  const [dataset, setDataset] = useState<ChartDataset | null>(null);
  const [customDatasetActive, setCustomDatasetActive] = useState(false);
  const [datasetError, setDatasetError] = useState<string | null>(null);

  const [rawScores, setRawScores] = useState<RawSt3Score[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SCORES_KEY);
      if (saved) return JSON.parse(saved) as RawSt3Score[];
    } catch {
      // Ignore corrupt cache
    }
    return [];
  });

  const [sourceMeta, setSourceMeta] = useState<StoredMeta | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_META_KEY);
      if (saved) return JSON.parse(saved) as StoredMeta;
    } catch {
      // Ignore corrupt cache
    }
    return null;
  });

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiffs, setSelectedDiffs] = useState<DifficultyCode[]>([]);
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('pending995');
  const [includeNonPm, setIncludeNonPm] = useState(false);
  const [sortField, setSortField] = useState<SortField>('neededShinyPure');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Formula config & modals
  const [showFormulaPanel, setShowFormulaPanel] = useState(false);
  const [formula, setFormula] = useState<LsFormulaConfig>(DEFAULT_LS_FORMULA);
  const [showUnmatched, setShowUnmatched] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const datasetInputRef = useRef<HTMLInputElement>(null);

  // Persist locale
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOCALE_KEY, locale);
    } catch {
      // Ignore
    }
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  }, [locale]);

  // Persist & apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Load bundled open-source charts.json
  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL || './';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    fetch(`${normalizedBase}data/charts.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ChartDataset>;
      })
      .then((data) => {
        setDataset(data);
        setDatasetError(null);
      })
      .catch(() => {
        setDatasetError('DATASET_LOAD_ERROR');
      });
  }, []);

  // Persist parsed scores locally
  useEffect(() => {
    try {
      if (rawScores.length > 0 && sourceMeta) {
        localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(rawScores));
        localStorage.setItem(STORAGE_META_KEY, JSON.stringify(sourceMeta));
      } else {
        localStorage.removeItem(STORAGE_SCORES_KEY);
        localStorage.removeItem(STORAGE_META_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [rawScores, sourceMeta]);

  const analysis = useMemo(() => {
    if (!dataset || rawScores.length === 0) return null;
    return analyzeScores(rawScores, dataset, formula);
  }, [dataset, rawScores, formula]);

  const unmatchedCharts = useMemo(() => {
    if (!analysis) return [];
    return analysis.charts.filter((c) => !c.matched);
  }, [analysis]);

  const filteredCharts = useMemo(() => {
    if (!analysis) return [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = analysis.charts.filter((chart) => {
      switch (goalCategory) {
        case 'pending995':
          if (chart.isCleared995) return false;
          if (!includeNonPm && !chart.isPm) return false;
          break;
        case 'notMax':
          if (chart.isMax) return false;
          break;
        case 'notPm':
          if (chart.isPm) return false;
          break;
        case 'notFr':
          if (chart.isFr) return false;
          break;
        case 'notExPlus':
          if (chart.isExPlus) return false;
          break;
        case 'notEx':
          if (chart.isEx) return false;
          break;
        case 'all':
          break;
      }
      if (selectedDiffs.length > 0 && !selectedDiffs.includes(chart.difficulty)) {
        return false;
      }
      if (q) {
        const hay = `${chart.title} ${chart.artist} ${chart.pack} ${chart.songId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const compareNullable = (va: number | null, vb: number | null) => {
        if (va === null && vb === null) return 0;
        if (va === null) return 1;
        if (vb === null) return -1;
        return (va - vb) * dir;
      };

      let primary = 0;
      switch (sortField) {
        case 'neededShinyPure':
          primary = compareNullable(a.neededShinyPure, b.neededShinyPure);
          break;
        case 'estimatedLs':
          primary = compareNullable(a.estimatedLs, b.estimatedLs);
          break;
        case 'constant':
          primary = compareNullable(a.constant, b.constant);
          break;
        case 'score':
          primary = (a.score - b.score) * dir;
          break;
        case 'shinyRate':
          primary = (a.shinyRate - b.shinyRate) * dir;
          break;
        case 'smallPureCount':
          primary = (a.smallPureCount - b.smallPureCount) * dir;
          break;
        case 'title':
          primary = a.title.localeCompare(b.title) * dir;
          break;
      }

      if (primary !== 0) return primary;
      return (b.constant ?? -1) - (a.constant ?? -1) || a.title.localeCompare(b.title);
    });
  }, [analysis, searchQuery, selectedDiffs, goalCategory, includeNonPm, sortField, sortDirection]);

  async function handleFile(file: File) {
    setParseError(null);
    setIsParsing(true);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseSt3Buffer(buffer);
      setRawScores(parsed);
      setSourceMeta({
        fileName: file.name,
        isDemo: false,
        loadedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[ArcSF] Failed to parse st3 file:', err);
      const detail =
        err instanceof Error && err.message !== 'INVALID_ST3_SCHEMA'
          ? ` (${err.message})`
          : '';
      setParseError(`${t.errorInvalidSt3}${detail}`);
    } finally {
      setIsParsing(false);
    }
  }

  async function handleCustomDataset(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ChartDataset;
      if (!Array.isArray(parsed.charts)) {
        throw new Error('Invalid charts.json');
      }
      setDataset(parsed);
      setCustomDatasetActive(true);
      setDatasetError(null);
    } catch {
      setParseError(t.errorDatasetLoad);
    }
  }

  function handleLoadDemo() {
    setParseError(null);
    setRawScores(DEMO_ST3_SCORES);
    setSourceMeta({
      fileName: 'demo.st3',
      isDemo: true,
      loadedAt: new Date().toISOString(),
    });
  }

  function handleClearData() {
    setRawScores([]);
    setSourceMeta(null);
    setParseError(null);
    setShowUnmatched(false);
  }

  function toggleDifficulty(diff: DifficultyCode) {
    setSelectedDiffs((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff]
    );
  }

  function handleSelectCategory(cat: GoalCategory) {
    setGoalCategory(cat);
    if (cat === 'notEx' || cat === 'notExPlus' || cat === 'notFr' || cat === 'notPm') {
      if (sortField === 'neededShinyPure') {
        setSortField('score');
        setSortDirection('desc');
      }
    } else if (cat === 'notMax') {
      if (sortField === 'neededShinyPure') {
        setSortField('smallPureCount');
        setSortDirection('asc');
      }
    } else if (cat === 'pending995') {
      if (sortField === 'score') {
        setSortField('neededShinyPure');
        setSortDirection('asc');
      }
    }
  }

  function handleSort(field: SortField, defaultDir: SortDirection = 'asc') {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(defaultDir);
    }
  }

  function renderSortIcon(field: SortField) {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5" style={{ color: 'var(--sakura)' }} />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" style={{ color: 'var(--sakura)' }} />
    );
  }

  const hasData = rawScores.length > 0 && analysis !== null;
  const clearedRatio =
    analysis && analysis.summary.pmCount > 0
      ? ((analysis.summary.cleared995Count / analysis.summary.pmCount) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="min-h-screen px-3 pt-3.5 pb-10 sm:px-6">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={datasetInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleCustomDataset(f);
          e.target.value = '';
        }}
      />

      {/* Sticky Floating Pill Topbar (saigyouji.me style) */}
      <header className="sticky top-3.5 z-20 mx-auto max-w-7xl">
        <div className="glass-topbar flex flex-wrap items-center justify-between gap-2.5 rounded-full px-4 py-2 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background: 'var(--sakura)',
                boxShadow: '0 0 12px var(--sakura)',
              }}
            />
            <h1
              className="font-geosans text-xl font-semibold tracking-widest"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.appName}
            </h1>
            {dataset && (
              <span
                className="hidden rounded-full px-2.5 py-0.5 text-[11px] font-medium md:inline-flex"
                style={{
                  background: 'var(--cerulean-soft)',
                  border: '1px solid var(--cerulean-border)',
                  color: 'var(--cerulean)',
                }}
              >
                {customDatasetActive
                  ? t.customDatasetLoaded(dataset.chartCount)
                  : t.datasetInfo(dataset.gameVersion, dataset.chartCount)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium lg:inline-flex"
              style={{
                background: 'var(--ok-bg)',
                border: '1px solid var(--ok-border)',
                color: 'var(--ok-text)',
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.privacyBadge}
            </span>

            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="pill-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
            >
              <HelpCircle className="h-3.5 w-3.5" style={{ color: 'var(--sakura)' }} />
              <span className="hidden sm:inline">{t.howToGetSt3}</span>
            </button>

            <button
              type="button"
              onClick={() => datasetInputRef.current?.click()}
              className="pill-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
              title={t.customDatasetBtn}
            >
              <Database className="h-3.5 w-3.5" style={{ color: 'var(--cerulean)' }} />
              <span className="hidden md:inline">{t.customDatasetBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'))}
              className="pill-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
            >
              <Languages className="h-3.5 w-3.5" style={{ color: 'var(--sakura)' }} />
              {locale === 'zh' ? 'EN' : '中文'}
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="pill-btn flex h-8 w-8 items-center justify-center rounded-full"
              title={theme === 'dark' ? t.themeToLight : t.themeToDark}
              aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" style={{ color: 'var(--sakura)' }} />
              ) : (
                <Moon className="h-4 w-4" style={{ color: 'var(--cerulean)' }} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-7xl space-y-4">
        {/* Subtitle / Eyebrow strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2">
          <p className="text-xs tracking-wide" style={{ color: 'var(--text-muted)' }}>
            {t.tagline}
          </p>
        </div>

        {/* Dataset error */}
        {datasetError && (
          <div
            className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger-text)',
            }}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t.errorDatasetLoad}</span>
          </div>
        )}

        {/* Parse error */}
        {parseError && (
          <div
            className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger-text)',
            }}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Dropzone (full when empty, compact bar when data is loaded) */}
        {!hasData ? (
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void handleFile(f);
            }}
            className="glass-card flex flex-col items-center justify-center rounded-[24px] px-6 py-16 text-center transition"
            style={{
              borderStyle: 'dashed',
              borderWidth: '1.5px',
              borderColor: isDragging ? 'var(--sakura)' : 'var(--border)',
              background: isDragging ? 'var(--sakura-soft)' : 'var(--surface)',
            }}
          >
            <div
              className="mb-4 flex h-13 w-13 items-center justify-center rounded-2xl"
              style={{
                background: 'var(--sakura-soft)',
                border: '1px solid var(--sakura-border)',
                color: 'var(--sakura)',
              }}
            >
              <FileUp className="h-6 w-6" />
            </div>
            <h2
              className="text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {isParsing ? t.parsing : t.importTitle}
            </h2>
            <p className="mt-2 max-w-xl text-sm" style={{ color: 'var(--text-muted)' }}>
              {t.importHint}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="pill-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
              >
                <FileUp className="h-4 w-4" />
                {t.chooseFile}
              </button>

              <button
                type="button"
                disabled={isParsing || !dataset}
                onClick={handleLoadDemo}
                className="pill-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" style={{ color: 'var(--cerulean)' }} />
                {t.loadDemo}
              </button>

              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="pill-btn inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"
              >
                <HelpCircle className="h-4 w-4" style={{ color: 'var(--sakura)' }} />
                {t.howToGetSt3}
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Compact loaded status bar (also acts as drop target for instant re-import) */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFile(f);
              }}
              className="glass-card-subtle flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-3 transition"
              style={{
                borderColor: isDragging
                  ? 'var(--sakura)'
                  : sourceMeta?.isDemo
                    ? 'var(--warn-border)'
                    : 'var(--border)',
                background: isDragging
                  ? 'var(--sakura-soft)'
                  : sourceMeta?.isDemo
                    ? 'var(--warn-bg)'
                    : 'var(--surface)',
              }}
            >
              <div className="flex items-center gap-2.5 text-sm">
                {sourceMeta?.isDemo ? (
                  <>
                    <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--warn-text)' }} />
                    <span style={{ color: 'var(--warn-text)' }}>{t.demoBanner}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--ok-text)' }}
                    />
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      {t.loadedFileLabel(sourceMeta?.fileName ?? 'st3')}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="pill-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  {t.chooseFile}
                </button>
                <button
                  type="button"
                  onClick={handleClearData}
                  className="pill-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.clearData}
                </button>
              </div>
            </section>

            {/* KPI Summary Cards */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="glass-card-subtle rounded-[20px] p-4">
                <p
                  className="text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.kpiPendingPm}
                </p>
                <p
                  className="font-geosans mt-1.5 text-3xl font-bold tabular-nums"
                  style={{ color: 'var(--sakura)' }}
                >
                  {analysis.summary.pendingPmCount}
                </p>
              </div>
              <div className="glass-card-subtle rounded-[20px] p-4">
                <p
                  className="text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.kpiCleared995}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <p
                    className="font-geosans text-3xl font-bold tabular-nums"
                    style={{ color: 'var(--ok-text)' }}
                  >
                    {analysis.summary.cleared995Count}
                  </p>
                  <span
                    className="font-geosans text-sm tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    ({clearedRatio}%)
                  </span>
                </div>
              </div>
              <div className="glass-card-subtle rounded-[20px] p-4">
                <p
                  className="text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.kpiEstimatedLs}
                </p>
                <p
                  className="font-geosans mt-1.5 text-3xl font-bold tabular-nums"
                  style={{ color: 'var(--cerulean)' }}
                >
                  {analysis.summary.totalEstimatedLs.toFixed(4)}
                </p>
              </div>
              <div className="glass-card-subtle rounded-[20px] p-4">
                <p
                  className="text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.kpiTotalScores}
                </p>
                <p
                  className="font-geosans mt-1.5 text-3xl font-bold tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {analysis.summary.totalScores}
                </p>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {t.kpiPmSub(analysis.summary.pmCount, analysis.summary.nonPmCount)}
                </p>
              </div>
            </section>

            {/* Unmatched Charts Warning */}
            {unmatchedCharts.length > 0 && (
              <section
                className="rounded-[20px] px-4 py-3"
                style={{
                  background: 'var(--warn-bg)',
                  border: '1px solid var(--warn-border)',
                  color: 'var(--warn-text)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowUnmatched((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium"
                >
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {t.unmatchedTitle(unmatchedCharts.length)}
                  </span>
                  <span className="text-xs opacity-80">{showUnmatched ? '▲' : '▼'}</span>
                </button>
                {showUnmatched && (
                  <div
                    className="mt-2.5 space-y-2 pt-2.5 text-xs"
                    style={{ borderTop: '1px solid var(--warn-border)' }}
                  >
                    <p>{t.unmatchedDesc}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {unmatchedCharts.map((c) => (
                        <span
                          key={c.key}
                          className="rounded-full px-2.5 py-0.5 font-mono text-[11px]"
                          style={{
                            background: 'var(--surface-input)',
                            border: '1px solid var(--warn-border)',
                          }}
                        >
                          {c.songId} ({c.difficulty})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Filter & Sort Controls */}
            <section className="glass-card-subtle space-y-3 rounded-[20px] p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search */}
                <div className="relative min-w-[220px] flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="arc-input w-full rounded-full py-2 pr-4 pl-10 text-sm"
                  />
                </div>

                {/* Quick Sort Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSortField('neededShinyPure');
                      setSortDirection('asc');
                    }}
                    className={`rounded-full px-3.5 py-2 text-xs font-medium ${
                      sortField === 'neededShinyPure' && sortDirection === 'asc'
                        ? 'pill-btn-active'
                        : 'pill-btn'
                    }`}
                  >
                    {t.sortPresetFewest}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSortField('estimatedLs');
                      setSortDirection('desc');
                    }}
                    className={`rounded-full px-3.5 py-2 text-xs font-medium ${
                      sortField === 'estimatedLs' && sortDirection === 'desc'
                        ? 'pill-btn-active'
                        : 'pill-btn'
                    }`}
                  >
                    {t.sortPresetHighestLs}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFormulaPanel((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium ${
                      showFormulaPanel ? 'pill-btn-active' : 'pill-btn'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    {t.formulaToggle}
                  </button>
                </div>
              </div>

              {/* Grouped Goal Category Pills */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 pt-0.5">
                {(() => {
                  const renderChip = (id: GoalCategory, label: string, count: number) => {
                    const active = goalCategory === id;
                    const dimmed = !active && count === 0;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectCategory(id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          active ? 'pill-btn-active' : 'pill-btn'
                        } ${dimmed ? 'opacity-45 hover:opacity-85' : ''}`}
                      >
                        <span>{label}</span>
                        <span
                          className="rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums"
                          style={{
                            background: active ? 'var(--surface-input)' : 'var(--sakura-soft)',
                            color: active ? 'var(--sakura)' : 'var(--text-muted)',
                          }}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  };

                  const divider = (
                    <span
                      className="hidden h-4 w-px sm:inline-block"
                      style={{ background: 'var(--divider)' }}
                      aria-hidden="true"
                    />
                  );

                  const pendingCount = includeNonPm
                    ? analysis.summary.pendingPmCount + analysis.summary.nonPmCount
                    : analysis.summary.pendingPmCount;

                  return (
                    <>
                      {renderChip('all', t.catAll, analysis.summary.totalScores)}

                      {divider}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {t.groupGoal}:
                        </span>
                        {renderChip('pending995', t.catPending995, pendingCount)}
                        {renderChip('notMax', t.catNotMax, analysis.summary.notMaxCount)}
                      </div>

                      {divider}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {t.groupClear}:
                        </span>
                        {renderChip('notPm', t.catNotPm, analysis.summary.nonPmCount)}
                        {renderChip('notFr', t.catNotFr, analysis.summary.notFrCount)}
                      </div>

                      {divider}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {t.groupGrade}:
                        </span>
                        {renderChip('notExPlus', t.catNotExPlus, analysis.summary.notExPlusCount)}
                        {renderChip('notEx', t.catNotEx, analysis.summary.notExCount)}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Difficulty Pills + Status Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.groupDiff}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDiffs([])}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      selectedDiffs.length === 0 ? 'pill-btn-active' : 'pill-btn'
                    }`}
                  >
                    {t.allDifficulties}
                  </button>
                  {ALL_DIFFICULTIES.map((diff) => {
                    const active = selectedDiffs.includes(diff);
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => toggleDifficulty(diff)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active ? '' : 'pill-btn'
                        }`}
                        style={active ? getDiffBadgeStyle(diff) : undefined}
                      >
                        {diff}
                      </button>
                    );
                  })}
                </div>

                {goalCategory === 'pending995' && (
                  <div
                    className="flex flex-wrap items-center gap-4 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                      <input
                        type="checkbox"
                        checked={includeNonPm}
                        onChange={(e) => setIncludeNonPm(e.target.checked)}
                        className="h-3.5 w-3.5 rounded"
                        style={{ accentColor: 'var(--sakura)' }}
                      />
                      {t.filterIncludeNonPm}
                      {analysis.summary.nonPmCount > 0 && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
                          style={{
                            background: 'var(--sakura-soft)',
                            color: 'var(--sakura)',
                          }}
                        >
                          {analysis.summary.nonPmCount}
                        </span>
                      )}
                    </label>
                  </div>
                )}
              </div>

              {/* Collapsible LS Formula Settings */}
              {showFormulaPanel && (
                <div
                  className="mt-2 space-y-3 rounded-2xl p-3.5 text-xs"
                  style={{
                    background: 'var(--surface-input)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p style={{ color: 'var(--text-muted)' }}>{t.formulaNote}</p>
                    <button
                      type="button"
                      onClick={() => setFormula(DEFAULT_LS_FORMULA)}
                      className="pill-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.formulaReset}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>{t.formulaThreshold}</span>
                      <input
                        type="number"
                        step="0.001"
                        min="0.9"
                        max="1"
                        value={formula.threshold}
                        onChange={(e) =>
                          setFormula((f) => ({
                            ...f,
                            threshold: Number(e.target.value) || DEFAULT_LS_FORMULA.threshold,
                          }))
                        }
                        className="arc-input rounded-xl px-3 py-1.5 font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>{t.formulaSpan}</span>
                      <input
                        type="number"
                        step="0.005"
                        min="0.005"
                        max="1"
                        value={formula.span}
                        onChange={(e) =>
                          setFormula((f) => ({
                            ...f,
                            span: Number(e.target.value) || DEFAULT_LS_FORMULA.span,
                          }))
                        }
                        className="arc-input rounded-xl px-3 py-1.5 font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>{t.formulaDivisor}</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="20"
                        value={formula.constantDivisor}
                        onChange={(e) =>
                          setFormula((f) => ({
                            ...f,
                            constantDivisor:
                              Number(e.target.value) || DEFAULT_LS_FORMULA.constantDivisor,
                          }))
                        }
                        className="arc-input rounded-xl px-3 py-1.5 font-mono"
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>

            {/* Pending LS Table */}
            <section className="glass-card overflow-hidden rounded-[24px]">
              <div
                className="flex items-center justify-between px-5 py-2.5 text-xs"
                style={{
                  borderBottom: '1px solid var(--divider)',
                  color: 'var(--text-muted)',
                }}
              >
                <span>{t.showingCount(filteredCharts.length, analysis.summary.totalScores)}</span>
              </div>

              {filteredCharts.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {t.emptyTableTitle}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t.emptyTableHint}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                    <thead>
                      <tr
                        className="text-xs font-medium"
                        style={{
                          background: 'var(--surface-table-head)',
                          borderBottom: '1px solid var(--divider)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <th className="px-5 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort('title', 'asc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colSong}
                            {renderSortIcon('title')}
                          </button>
                        </th>
                        <th className="px-3 py-3">{t.colDiff}</th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('constant', 'desc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colConstant}
                            {renderSortIcon('constant')}
                          </button>
                        </th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('score', 'desc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colScore}
                            {renderSortIcon('score')}
                          </button>
                        </th>
                        <th className="px-3 py-3 text-right">{t.colShinyTotal}</th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('smallPureCount', 'asc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colSmallMax}
                            {renderSortIcon('smallPureCount')}
                          </button>
                        </th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('shinyRate', 'desc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colShinyRate}
                            {renderSortIcon('shinyRate')}
                          </button>
                        </th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('neededShinyPure', 'asc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colNeeded}
                            {renderSortIcon('neededShinyPure')}
                          </button>
                        </th>
                        <th className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('estimatedLs', 'desc')}
                            className="inline-flex items-center gap-1 transition hover:opacity-80"
                          >
                            {t.colEstLs}
                            {renderSortIcon('estimatedLs')}
                          </button>
                        </th>
                        <th className="px-5 py-3 text-right">{t.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCharts.map((chart: AnalyzedChart) => (
                        <tr key={chart.key} className="arc-row">
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="font-medium"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {chart.title}
                              </span>
                              {chart.hasServerNoteOverride && (
                                <span
                                  className="cursor-default rounded-full px-2 py-0.5 text-[10px] font-medium"
                                  style={
                                    chart.requiresMaxForZeroLs
                                      ? {
                                          background: 'var(--danger-bg)',
                                          border: '1px solid var(--danger-border)',
                                          color: 'var(--danger-text)',
                                        }
                                      : {
                                          background: 'var(--warn-bg)',
                                          border: '1px solid var(--warn-border)',
                                          color: 'var(--warn-text)',
                                        }
                                  }
                                  title={t.serverNoteTooltip(
                                    chart.totalNotes,
                                    chart.serverNotes,
                                    locale === 'zh'
                                      ? (chart.overrideReasonZh ?? '')
                                      : (chart.overrideReasonEn ?? ''),
                                    locale === 'zh' ? chart.overrideNoteZh : chart.overrideNoteEn
                                  )}
                                >
                                  {chart.requiresMaxForZeroLs
                                    ? `${t.serverNoteTag} · MAX`
                                    : t.serverNoteTag}
                                </span>
                              )}
                            </div>
                            {(chart.artist || !chart.matched) && (
                              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                                {chart.artist || chart.songId}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                              style={getDiffBadgeStyle(chart.difficulty)}
                            >
                              {chart.difficulty}
                            </span>
                          </td>
                          <td
                            className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {chart.constant !== null ? chart.constant.toFixed(1) : '—'}
                          </td>
                          <td
                            className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap tabular-nums"
                            style={{
                              color: chart.isMax
                                ? 'var(--sakura)'
                                : chart.isPm
                                  ? 'var(--text-primary)'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            {chart.score.toLocaleString('en-US')}
                          </td>
                          <td
                            className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap tabular-nums"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {chart.shinyPerfectCount}{' '}
                            <span style={{ color: 'var(--text-muted)' }}>/ {chart.totalNotes}</span>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap tabular-nums">
                            <span
                              style={{
                                color: chart.isCleared995
                                  ? 'var(--ok-text)'
                                  : 'var(--text-primary)',
                              }}
                            >
                              {chart.smallPureCount}
                            </span>
                            <span
                              style={{
                                color: chart.requiresMaxForZeroLs
                                  ? 'var(--danger-text)'
                                  : 'var(--text-muted)',
                              }}
                            >
                              {' '}
                              / {chart.requiresMaxForZeroLs ? 'MAX' : chart.maxSmallPure}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                            <span
                              style={{
                                color: chart.isCleared995
                                  ? 'var(--ok-text)'
                                  : chart.shinyRate >= 0.99
                                    ? 'var(--cerulean)'
                                    : 'var(--text-secondary)',
                              }}
                            >
                              {(chart.shinyRate * 100).toFixed(2)}%
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap tabular-nums">
                            {chart.neededShinyPure === null ? (
                              <span style={{ color: 'var(--text-muted)' }}>—</span>
                            ) : chart.neededShinyPure === 0 ? (
                              <span style={{ color: 'var(--ok-text)' }}>0</span>
                            ) : (
                              <span
                                className="inline-flex rounded-full px-2.5 py-0.5 font-semibold whitespace-nowrap"
                                style={{
                                  background: 'var(--sakura-soft)',
                                  color: 'var(--sakura)',
                                }}
                              >
                                {t.neededUnit(chart.neededShinyPure)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap tabular-nums">
                            {chart.estimatedLs !== null ? (
                              <span
                                className={chart.estimatedLs > 0 ? 'font-semibold' : ''}
                                style={{
                                  color:
                                    chart.estimatedLs > 0
                                      ? 'var(--cerulean)'
                                      : 'var(--text-muted)',
                                }}
                              >
                                {chart.estimatedLs.toFixed(4)}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>—</span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            {chart.isMax ? (
                              <span
                                className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                                style={{
                                  background: 'var(--sakura-soft)',
                                  border: '1px solid var(--sakura-border)',
                                  color: 'var(--sakura)',
                                }}
                              >
                                {t.statusMax}
                              </span>
                            ) : chart.isCleared995 ? (
                              <span
                                className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                                style={{
                                  background: 'var(--ok-bg)',
                                  border: '1px solid var(--ok-border)',
                                  color: 'var(--ok-text)',
                                }}
                              >
                                {t.statusCleared}
                              </span>
                            ) : chart.isPm ? (
                              <span
                                className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                                style={{
                                  background: 'var(--cerulean-soft)',
                                  border: '1px solid var(--cerulean-border)',
                                  color: 'var(--cerulean)',
                                }}
                              >
                                {t.statusPmPending}
                              </span>
                            ) : (
                              <span
                                className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                                style={{
                                  background: 'var(--surface-input)',
                                  border: '1px solid var(--border)',
                                  color: 'var(--text-muted)',
                                }}
                                title={`FAR: ${chart.nearCount}, LOST: ${chart.missCount}`}
                              >
                                {chart.grade}
                                {chart.isFr ? ` · ${t.statusFr}` : ''} ({chart.nearCount}F/
                                {chart.missCount}L)
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* Footer */}
        <footer
          className="space-y-2 pt-5 pb-4 text-center text-xs"
          style={{
            borderTop: '1px solid var(--divider)',
            color: 'var(--text-muted)',
          }}
        >
          <p>{t.footerDisclaimer}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
            <span>
              {t.footerAuthorPrefix}:{' '}
              <a
                href="https://saigyouji.me"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium transition hover:underline"
                style={{ color: 'var(--sakura)' }}
              >
                saigyouji.me
              </a>
            </span>
            <span className="opacity-40">·</span>
            <a
              href="https://www.bilibili.com/opus/1260437262033747971"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.footerOverrideCredit}
            </a>
            <span className="opacity-40">·</span>
            <a
              href="https://arcaea.miraheze.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.footerWikiCredit}
            </a>
          </div>
        </footer>
      </main>

      <St3GuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        locale={locale}
      />
    </div>
  );
}
