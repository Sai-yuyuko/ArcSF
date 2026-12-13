export type Locale = 'zh' | 'en';

export interface Translations {
  appName: string;
  tagline: string;
  privacyBadge: string;
  datasetInfo: (version: string, count: number) => string;
  importTitle: string;
  importHint: string;
  chooseFile: string;
  loadDemo: string;
  clearData: string;
  parsing: string;
  errorInvalidSt3: string;
  errorDatasetLoad: string;
  demoBanner: string;
  loadedFileLabel: (name: string) => string;
  kpiPendingPm: string;
  kpiCleared995: string;
  kpiEstimatedLs: string;
  kpiTotalScores: string;
  kpiPmSub: (pm: number, nonPm: number) => string;
  searchPlaceholder: string;
  allDifficulties: string;
  filterIncludeNonPm: string;
  catPending995: string;
  catNotMax: string;
  catNotPm: string;
  catNotFr: string;
  catNotExPlus: string;
  catNotEx: string;
  catAll: string;
  groupGoal: string;
  groupClear: string;
  groupGrade: string;
  groupDiff: string;
  sortPresetFewest: string;
  sortPresetHighestLs: string;
  formulaToggle: string;
  formulaReset: string;
  formulaNote: string;
  formulaThreshold: string;
  formulaSpan: string;
  formulaDivisor: string;
  colSong: string;
  colDiff: string;
  colConstant: string;
  colScore: string;
  colShinyTotal: string;
  colSmallMax: string;
  colShinyRate: string;
  colNeeded: string;
  colEstLs: string;
  colStatus: string;
  statusMax: string;
  statusCleared: string;
  statusPmPending: string;
  statusFr: string;
  statusClear: string;
  neededUnit: (n: number) => string;
  emptyTableTitle: string;
  emptyTableHint: string;
  unmatchedTitle: (count: number) => string;
  unmatchedDesc: string;
  showingCount: (shown: number, total: number) => string;
  footerDisclaimer: string;
  customDatasetBtn: string;
  customDatasetLoaded: (count: number) => string;
  howToGetSt3: string;
  serverNoteTag: string;
  serverNoteTooltip: (client: number, server: number, reason: string, note?: string) => string;
  footerAuthorPrefix: string;
  footerOverrideCredit: string;
  footerWikiCredit: string;
  themeToLight: string;
  themeToDark: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  zh: {
    appName: 'ArcSF',
    tagline: 'Arcaea 99.5% 大 P 达标与失分（LS）本地查询工具',
    privacyBadge: '100% 浏览器本地解析 · 不上传任何数据',
    datasetInfo: (version, count) => `曲库 v${version} · ${count} 谱面`,
    importTitle: '拖入本地 st3 存档文件，或点击选择',
    importHint: '仅在浏览器内通过 WebAssembly (sql.js) 只读解析 scores 表，不会修改原文件。',
    chooseFile: '选择 st3 文件',
    loadDemo: '加载示例数据',
    clearData: '清除当前数据',
    parsing: '正在本地解析 st3 数据库...',
    errorInvalidSt3: '无法解析该文件：未找到 Arcaea 的 scores 表，请确认选择的是正确的 st3 存档文件。',
    errorDatasetLoad: '曲库定数文件加载失败，请刷新重试。',
    demoBanner: '当前为示例数据（仅演示用），拖入你自己的 st3 即可替换。',
    loadedFileLabel: (name) => `当前存档：${name}`,
    kpiPendingPm: '待清失分（PM < 99.5%）',
    kpiCleared995: '已达标（≥ 99.5%）',
    kpiEstimatedLs: '估算可回收总 LS',
    kpiTotalScores: '已读取成绩总数',
    kpiPmSub: (pm, nonPm) => `PM ${pm} 首 · 非 PM ${nonPm} 首`,
    searchPlaceholder: '搜索曲名、曲师、曲包或 songId...',
    allDifficulties: '全部难度',
    filterIncludeNonPm: '包含未 PM',
    catPending995: '未达 99.5%',
    catNotMax: '未理论值',
    catNotPm: '未 PM',
    catNotFr: '未 FR',
    catNotExPlus: '未 EX+',
    catNotEx: '未 EX',
    catAll: '全部成绩',
    groupGoal: '目标',
    groupClear: '灯',
    groupGrade: '评级',
    groupDiff: '难度',
    sortPresetFewest: '按还差几个大 P ↑',
    sortPresetHighestLs: '按估算可回收 LS ↓',
    formulaToggle: 'LS 公式参数',
    formulaReset: '恢复默认',
    formulaNote:
      '估算 LS 基于社区模型 (C / 4) × clamp((0.995 - A) / 0.095, 0, 1)，仅供参考，不等同于官方隐藏排名分。',
    formulaThreshold: '目标大 P 率',
    formulaSpan: '线性跨度',
    formulaDivisor: '定数除数',
    colSong: '曲目',
    colDiff: '难度',
    colConstant: '定数',
    colScore: '分数',
    colShinyTotal: '大 P / 物量',
    colSmallMax: '小 P / 上限',
    colShinyRate: '大 P 率',
    colNeeded: '还差大 P',
    colEstLs: '估算 LS',
    colStatus: '状态',
    statusMax: '理论值',
    statusCleared: '已达标',
    statusPmPending: '待清',
    statusFr: 'FR',
    statusClear: '未 PM',
    neededUnit: (n) => `+${n} 大P`,
    emptyTableTitle: '当前筛选条件下没有符合的谱面',
    emptyTableHint: '可以尝试切换上方分类、放宽难度筛选或清空搜索关键词。',
    unmatchedTitle: (count) => `发现 ${count} 条未匹配到定数的谱面记录`,
    unmatchedDesc: '通常是游戏新更新的曲目或特殊 songId，未计入估算 LS；你可以导入新版 charts.json。',
    showingCount: (shown, total) => `显示 ${shown} / ${total} 条成绩`,
    footerDisclaimer:
      '非官方社区工具，与 lowiro 无关。99.5% 判定采用精确整数公式（小P × 200 ≤ 物量），不显示官方曲绘。',
    customDatasetBtn: '导入自定义 charts.json',
    customDatasetLoaded: (count) => `已加载自定义曲库（${count} 谱面）`,
    howToGetSt3: '如何获取 st3？',
    serverNoteTag: '物量修正',
    serverNoteTooltip: (client, server, reason, note) =>
      `服务器物量修正：${client} → ${server} (+${server - client})｜原因：${reason}${note ? `\n备注：${note}` : ''}`,
    footerAuthorPrefix: '作者主页',
    footerOverrideCredit: '服务器物量修正参考：Bilibili 专栏',
    footerWikiCredit: '曲库数据：Arcaea Fan Wiki (CC BY-SA 4.0)',
    themeToLight: '切换到亮色（春樱）',
    themeToDark: '切换到暗色（夜樱）',
  },
  en: {
    appName: 'ArcSF',
    tagline: 'Local-first Arcaea 99.5% Shiny Pure & Lost Score (LS) Tracker',
    privacyBadge: '100% Local in Browser · Zero Uploads',
    datasetInfo: (version, count) => `DB v${version} · ${count} charts`,
    importTitle: 'Drop your local st3 save file here, or browse',
    importHint: 'Parsed read-only in your browser via WebAssembly (sql.js). Your file never leaves your device.',
    chooseFile: 'Select st3 File',
    loadDemo: 'Load Demo Data',
    clearData: 'Clear Data',
    parsing: 'Parsing st3 SQLite database locally...',
    errorInvalidSt3: 'Invalid file: could not find Arcaea `scores` table. Please select a valid `st3` save file.',
    errorDatasetLoad: 'Failed to load chart constant dataset. Please refresh and try again.',
    demoBanner: 'Viewing sample demo data. Drop your own `st3` file anytime to replace it.',
    loadedFileLabel: (name) => `Loaded save: ${name}`,
    kpiPendingPm: 'Pending PM (< 99.5%)',
    kpiCleared995: 'Cleared (≥ 99.5%)',
    kpiEstimatedLs: 'Total Est. Recoverable LS',
    kpiTotalScores: 'Total Parsed Scores',
    kpiPmSub: (pm, nonPm) => `${pm} PM · ${nonPm} Non-PM`,
    searchPlaceholder: 'Search title, artist, pack, or songId...',
    allDifficulties: 'All',
    filterIncludeNonPm: 'Include Non-PM',
    catPending995: 'Pending (< 99.5%)',
    catNotMax: 'Not MAX',
    catNotPm: 'Not PM',
    catNotFr: 'Not FR',
    catNotExPlus: 'Not EX+',
    catNotEx: 'Not EX',
    catAll: 'All Scores',
    groupGoal: 'Goal',
    groupClear: 'Clear',
    groupGrade: 'Grade',
    groupDiff: 'Diff',
    sortPresetFewest: 'Fewest Shiny P Needed ↑',
    sortPresetHighestLs: 'Highest Est. LS ↓',
    formulaToggle: 'LS Formula',
    formulaReset: 'Reset',
    formulaNote:
      'Estimated LS uses the community model (C / 4) × clamp((0.995 - A) / 0.095, 0, 1). For reference only; not an official ranking formula.',
    formulaThreshold: 'Target Rate',
    formulaSpan: 'Scale Span',
    formulaDivisor: 'Constant Divisor',
    colSong: 'Song',
    colDiff: 'Diff',
    colConstant: 'CC',
    colScore: 'Score',
    colShinyTotal: 'Shiny P / Notes',
    colSmallMax: 'Small P / Max',
    colShinyRate: 'Shiny %',
    colNeeded: 'Needed',
    colEstLs: 'Est. LS',
    colStatus: 'Status',
    statusMax: 'MAX',
    statusCleared: 'Cleared',
    statusPmPending: 'Pending',
    statusFr: 'FR',
    statusClear: 'Non-PM',
    neededUnit: (n) => `+${n} SP`,
    emptyTableTitle: 'No charts match the current filters',
    emptyTableHint: 'Try switching the category filter above, clearing difficulty filters, or clearing your search.',
    unmatchedTitle: (count) => `${count} chart record(s) did not match chart metadata`,
    unmatchedDesc:
      'Usually newly added songs or unmapped songIds. They are excluded from Est. LS until matched; you can load a newer charts.json.',
    showingCount: (shown, total) => `Showing ${shown} / ${total} scores`,
    footerDisclaimer:
      'Unofficial fan tool, not affiliated with lowiro. 99.5% uses exact integer math (smallPure × 200 ≤ notes). No official jacket art included.',
    customDatasetBtn: 'Load Custom charts.json',
    customDatasetLoaded: (count) => `Custom DB (${count} charts)`,
    howToGetSt3: 'How to get st3?',
    serverNoteTag: 'Server Notes',
    serverNoteTooltip: (client, server, reason, note) =>
      `Server note override: ${client} → ${server} (+${server - client}) | Reason: ${reason}${note ? `\nNote: ${note}` : ''}`,
    footerAuthorPrefix: 'Author',
    footerOverrideCredit: 'Server note data: Bilibili Column',
    footerWikiCredit: 'Chart data: Arcaea Fan Wiki (CC BY-SA 4.0)',
    themeToLight: 'Switch to Light (Spring Sakura)',
    themeToDark: 'Switch to Dark (Midnight)',
  },
};
