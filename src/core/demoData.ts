import type { RawSt3Score } from '../types/arcaea';

/**
 * Sample high-level score set for instant preview on GitHub Pages
 * without requiring an `st3` upload.
 */
export const DEMO_ST3_SCORES: RawSt3Score[] = [
  // Pending PM charts (under 99.5% Shiny Pure)
  {
    songId: 'testify',
    songDifficulty: 3, // BYD 12.0
    score: 10002186,
    shinyPerfectCount: 2186,
    perfectCount: 2221,
    nearCount: 0,
    missCount: 0,
    date: 1607400,
    clearType: 3,
  },
  {
    songId: 'tempestissimo',
    songDifficulty: 3, // BYD 11.7
    score: 10001516,
    shinyPerfectCount: 1516,
    perfectCount: 1537,
    nearCount: 0,
    missCount: 0,
    date: 1607401,
    clearType: 3,
  },
  {
    songId: 'arcanaeden',
    songDifficulty: 3, // BYD 11.6
    score: 10002070,
    shinyPerfectCount: 2070,
    perfectCount: 2094,
    nearCount: 0,
    missCount: 0,
    date: 1607402,
    clearType: 3,
  },
  {
    songId: 'pentiment',
    songDifficulty: 3, // BYD 11.5
    score: 10001476,
    shinyPerfectCount: 1476,
    perfectCount: 1490,
    nearCount: 0,
    missCount: 0,
    date: 1607403,
    clearType: 3,
  },
  {
    songId: 'aegleseeker',
    songDifficulty: 2, // FTR 11.2
    score: 10001552,
    shinyPerfectCount: 1552,
    perfectCount: 1568,
    nearCount: 0,
    missCount: 0,
    date: 1607404,
    clearType: 3,
  },
  {
    songId: 'grievouslady',
    songDifficulty: 2, // FTR 11.1
    score: 10001440,
    shinyPerfectCount: 1440,
    perfectCount: 1450,
    nearCount: 0,
    missCount: 0,
    date: 1607405,
    clearType: 3,
  },
  {
    songId: 'fractureray',
    songDifficulty: 2, // FTR 11.1
    score: 10001268,
    shinyPerfectCount: 1268,
    perfectCount: 1277,
    nearCount: 0,
    missCount: 0,
    date: 1607406,
    clearType: 3,
  },
  {
    songId: 'saikyostronger',
    songDifficulty: 2, // FTR 11.0
    score: 10001616,
    shinyPerfectCount: 1616,
    perfectCount: 1626,
    nearCount: 0,
    missCount: 0,
    date: 1607407,
    clearType: 3,
  },
  {
    songId: 'ringedgenesis',
    songDifficulty: 2, // FTR 10.8
    score: 10001222,
    shinyPerfectCount: 1222,
    perfectCount: 1230,
    nearCount: 0,
    missCount: 0,
    date: 1607408,
    clearType: 3,
  },
  {
    songId: 'cyanine',
    songDifficulty: 2, // FTR 10.6
    score: 10001279,
    shinyPerfectCount: 1279,
    perfectCount: 1286,
    nearCount: 0,
    missCount: 0,
    date: 1607409,
    clearType: 3,
  },
  {
    songId: 'sheriruth',
    songDifficulty: 2, // FTR 10.2
    score: 10001053,
    shinyPerfectCount: 1053,
    perfectCount: 1060,
    nearCount: 0,
    missCount: 0,
    date: 1607410,
    clearType: 3,
  },
  // Already cleared >= 99.5% charts (hidden by default, shown when toggled)
  {
    songId: 'pragmatism',
    songDifficulty: 2, // FTR 10.1
    score: 10001018,
    shinyPerfectCount: 1018,
    perfectCount: 1022,
    nearCount: 0,
    missCount: 0,
    date: 1607411,
    clearType: 3,
  },
  {
    songId: 'sayonarahatsukoi',
    songDifficulty: 4, // ETR 8.5
    score: 10000848,
    shinyPerfectCount: 848,
    perfectCount: 851,
    nearCount: 0,
    missCount: 0,
    date: 1607412,
    clearType: 3,
  },
  // Non-PM sample (shown when "Include Non-PM" is enabled)
  {
    songId: 'worldender',
    songDifficulty: 3, // BYD 11.2
    score: 9991240,
    shinyPerfectCount: 1412,
    perfectCount: 1435,
    nearCount: 2,
    missCount: 0,
    date: 1607413,
    clearType: 2,
  },
];
