import type { DifficultyCode } from '../types/arcaea';

export interface ServerNoteOverride {
  /** Normalized internal Arcaea songId (matches ChartMeta.id). */
  songId: string;
  /** Stored songDifficulty in st3 / server (2=FTR, 3=BYD/INS, 4=ETR). */
  ratingClass: number;
  clientNotes: number;
  serverNotes: number;
  reasonZh: string;
  reasonEn: string;
  version: string;
  /** Override displayed difficulty badge (e.g. INS charts stored as BYD in st3). */
  displayDifficulty?: DifficultyCode;
  noteZh?: string;
  noteEn?: string;
}

const REASON_EN: Record<string, string> = {
  '': 'Server note count discrepancy',
  更平滑的音弧: 'Smoother arcs',
  十个及以上音弧同时起始: '10+ arcs starting simultaneously',
  直角音弧连接错误: 'Right-angle arc connection bug',
  '更平滑的音弧、十个及以上音弧同时起始': 'Smoother arcs & 10+ simultaneous arcs',
  无物量绿音弧: 'Zero-note green arc',
  特殊红键: 'Special red notes',
  零毫秒长音符: 'Zero-ms hold note',
};

function entry(
  songId: string,
  ratingClass: number,
  clientNotes: number,
  serverNotes: number,
  reasonZh: string,
  version: string,
  extra?: Pick<ServerNoteOverride, 'displayDifficulty' | 'noteZh' | 'noteEn'>
): ServerNoteOverride {
  return {
    songId,
    ratingClass,
    clientNotes,
    serverNotes,
    reasonZh: reasonZh || '服务器物量差异',
    reasonEn: REASON_EN[reasonZh] ?? 'Server note count discrepancy',
    version,
    ...extra,
  };
}

/**
 * Known charts whose server-side note count differs from client note count,
 * affecting the 99.5% zero Lost Score requirement in Global Ranking (#200).
 *
 * Reference: Bilibili column opus/1260437262033747971
 */
export const SERVER_NOTE_OVERRIDES: ServerNoteOverride[] = [
  entry('deinosphainein', 2, 1888, 1889, '', 'v7.0.255'),
  entry('ember', 2, 1070, 1079, '更平滑的音弧', 'v7.0.0'),
  entry('cataclysmcry', 2, 1614, 1628, '更平滑的音弧', 'v7.0.0'),
  entry('rivenpilgrim', 3, 2032, 2044, '更平滑的音弧', 'v7.0.0', {
    displayDifficulty: 'INS',
    noteZh: '[INS] 难度在服务器与 st3 中实际存储为 [BYD]。',
    noteEn: '[INS] difficulty is stored as [BYD] on the server and in st3.',
  }),
  entry('rivenpilgrim', 2, 1503, 1512, '更平滑的音弧', 'v7.0.0'),
  entry('un', 2, 1502, 1510, '更平滑的音弧', 'v7.0.0'),
  entry('un', 4, 1823, 1832, '更平滑的音弧', 'v7.0.0'),
  entry('dreadarea', 3, 1663, 1667, '更平滑的音弧', 'v7.0.0', {
    displayDifficulty: 'INS',
    noteZh:
      '[INS] 实际存储为 [BYD]。noinput 音弧修复后服务器物量减少了 2，但在更新前达成的 PM 仍按 1669 计算。',
    noteEn:
      '[INS] is stored as [BYD]. Server note count decreased by 2 after the noinput arc fix; PMs set prior to the fix still count as 1669.',
  }),
  entry('balor', 4, 1138, 1140, '更平滑的音弧', 'v7.0.0'),
  entry('balor', 2, 900, 902, '更平滑的音弧', 'v7.0.0'),
  entry('chronologia', 4, 1468, 1470, '更平滑的音弧', 'v6.16.0'),
  entry('synthesis', 4, 1469, 1479, '更平滑的音弧', 'v6.16.0'),
  entry('telepathy', 4, 1131, 1134, '更平滑的音弧', 'v6.15.0'),
  entry('telepathy', 2, 880, 886, '更平滑的音弧', 'v6.15.0'),
  entry('sucromania', 4, 1216, 1226, '更平滑的音弧', 'v6.15.0'),
  entry('override', 4, 1083, 1096, '更平滑的音弧', 'v6.15.0'),
  entry('aishite', 4, 1039, 1046, '更平滑的音弧', 'v6.15.0'),
  entry('kamippoi', 4, 1116, 1120, '更平滑的音弧', 'v6.15.0'),
  entry('csqn', 4, 1071, 1074, '更平滑的音弧', 'v6.14.11'),
  entry('cosmogyral', 4, 1049, 1053, '更平滑的音弧', 'v6.14.11'),
  entry('spearofjustice', 4, 761, 771, '更平滑的音弧', 'v6.14.0'),
  entry('riotsystem', 4, 1214, 1222, '更平滑的音弧', 'v6.14.0'),
  entry('riotsystem', 2, 998, 1006, '更平滑的音弧', 'v6.14.0'),
  entry('mirrorrmx', 2, 972, 980, '更平滑的音弧', 'v6.14.0'),
  entry('asgore', 4, 1255, 1257, '更平滑的音弧', 'v6.14.0'),
  entry('smallcloud', 3, 1158, 1164, '更平滑的音弧', 'v6.13.2'),
  entry('heavenlycaress', 3, 1717, 1731, '十个及以上音弧同时起始', 'v6.13.2'),
  entry('axiumcrisis', 3, 1682, 1683, '直角音弧连接错误', 'v6.13.2'),
  entry('theraft', 4, 1193, 1194, '直角音弧连接错误', 'v6.11.8'),
  entry('theraft', 2, 999, 1013, '更平滑的音弧', 'v6.11.8'),
  entry('subsphere', 4, 1327, 1328, '十个及以上音弧同时起始', 'v6.11.6'),
  entry('subsphere', 2, 1177, 1181, '更平滑的音弧', 'v6.11.6'),
  entry('zephyrlast', 4, 1166, 1174, '更平滑的音弧', 'v6.10.8'),
  entry('zephyrlast', 2, 1027, 1035, '更平滑的音弧', 'v6.10.8'),
  entry('incarnator', 4, 1355, 1363, '更平滑的音弧', 'v6.10.8'),
  entry('undyingmacula', 4, 1461, 1481, '更平滑的音弧、十个及以上音弧同时起始', 'v6.9.0'),
  entry('eternitybreak', 4, 1155, 1167, '更平滑的音弧', 'v6.8.4'),
  entry('eternitybreak', 2, 1051, 1067, '更平滑的音弧', 'v6.8.4'),
  entry('altergate', 2, 1324, 1330, '更平滑的音弧', 'v6.8.0'),
  entry('extradimensional', 4, 1726, 1729, '十个及以上音弧同时起始', 'v6.7.0'),
  entry('yourbestnightmare', 3, 1451, 1475, '无物量绿音弧', 'v6.3.0'),
  entry('lamentrain', 3, 1637, 1651, '特殊红键', 'v6.0.0'),
  entry('lamentrain', 2, 1380, 1394, '特殊红键', 'v6.0.0'),
  entry('designant', 3, 2184, 2302, '特殊红键', 'v6.0.0'),
  entry('designant', 2, 1768, 1885, '特殊红键', 'v6.0.0'),
  entry('ichirin', 2, 708, 710, '直角音弧连接错误', 'v5.5.0'),
  entry('wishuponasnow', 2, 1309, 1319, '十个及以上音弧同时起始', 'v5.2.0'),
  entry('sacrifice', 2, 958, 996, '直角音弧连接错误', 'v4.7.0'),
  entry('abstrusedilemma', 2, 1467, 1479, '十个及以上音弧同时起始', 'v4.7.0'),
  entry('worldfragments', 2, 1387, 1388, '零毫秒长音符', 'v4.2.0'),
];

const OVERRIDE_MAP = new Map<string, ServerNoteOverride>(
  SERVER_NOTE_OVERRIDES.map((item) => [`${item.songId}:${item.ratingClass}`, item])
);

export function getServerNoteOverride(
  normalizedSongId: string,
  ratingClass: number
): ServerNoteOverride | undefined {
  return OVERRIDE_MAP.get(`${normalizedSongId}:${ratingClass}`);
}
