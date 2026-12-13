import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeScores, calculateEstimatedLs } from './lsCalculator';
import type { ChartDataset, RawSt3Score } from '../types/arcaea';

const MOCK_DATASET: ChartDataset = {
  schemaVersion: 1,
  source: 'test',
  gameVersion: '6.16.0',
  generatedAt: '2026-08-25T00:00:00Z',
  syncedAt: '2026-12-12T00:00:00Z',
  songCount: 2,
  chartCount: 2,
  charts: [
    {
      id: 'testsong1000',
      slug: 'test-song-1000',
      title: 'Test Song 1000',
      artist: 'Tester',
      pack: 'Base',
      difficulty: 'FTR',
      ratingClass: 2,
      level: '10',
      constant: 10.0,
      notes: 1000,
    },
    {
      id: 'testsong999',
      slug: 'test-song-999',
      title: 'Test Song 999',
      artist: 'Tester',
      pack: 'Base',
      difficulty: 'BYD',
      ratingClass: 3,
      level: '11',
      constant: 11.2,
      notes: 999,
    },
  ],
};

describe('lsCalculator exact 99.5% integer rules', () => {
  it('marks 1000 notes with 5 small PUREs as cleared (99.50%)', () => {
    const scores: RawSt3Score[] = [
      {
        songId: 'testsong1000',
        songDifficulty: 2,
        score: 10000995,
        shinyPerfectCount: 995,
        perfectCount: 1000,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
    ];
    const { charts } = analyzeScores(scores, MOCK_DATASET);
    expect(charts[0].maxSmallPure).toBe(5);
    expect(charts[0].isCleared995).toBe(true);
    expect(charts[0].neededShinyPure).toBe(0);
    expect(charts[0].estimatedLs).toBe(0);
  });

  it('does NOT mark 999 notes with 5 small PUREs as cleared (99.4995% < 99.5%)', () => {
    const scores: RawSt3Score[] = [
      {
        songId: 'testsong999',
        songDifficulty: 3,
        score: 10000994,
        shinyPerfectCount: 994,
        perfectCount: 999,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
    ];
    const { charts } = analyzeScores(scores, MOCK_DATASET);
    expect(charts[0].maxSmallPure).toBe(4);
    expect(charts[0].isCleared995).toBe(false);
    expect(charts[0].neededShinyPure).toBe(1);
    expect(charts[0].estimatedLs).toBeGreaterThan(0);
  });

  it('handles non-PM scores cleanly with neededShinyPure = null', () => {
    const scores: RawSt3Score[] = [
      {
        songId: 'testsong1000',
        songDifficulty: 2,
        score: 9990995,
        shinyPerfectCount: 995,
        perfectCount: 999,
        nearCount: 1,
        missCount: 0,
        date: 1,
        clearType: 2,
      },
    ];
    const { charts, summary } = analyzeScores(scores, MOCK_DATASET);
    expect(charts[0].isPm).toBe(false);
    expect(charts[0].isFr).toBe(true);
    expect(charts[0].isCleared995).toBe(false);
    expect(charts[0].neededShinyPure).toBeNull();
    expect(summary.nonPmCount).toBe(1);
  });

  it('clamps estimated LS to [0, C / 4]', () => {
    expect(calculateEstimatedLs(12.0, 0.995, false)).toBe(0);
    expect(calculateEstimatedLs(12.0, 0.9, false)).toBeCloseTo(3.0, 5);
    expect(calculateEstimatedLs(12.0, 0.5, false)).toBeCloseTo(3.0, 5);
  });

  it('excludes PST (0) and PRS (1) charts from #200 analysis', () => {
    const scores: RawSt3Score[] = [
      {
        songId: 'testsong1000',
        songDifficulty: 0,
        score: 10000900,
        shinyPerfectCount: 900,
        perfectCount: 1000,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
      {
        songId: 'testsong1000',
        songDifficulty: 1,
        score: 10000900,
        shinyPerfectCount: 900,
        perfectCount: 1000,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
      {
        songId: 'testsong1000',
        songDifficulty: 2,
        score: 10000995,
        shinyPerfectCount: 995,
        perfectCount: 1000,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
    ];
    const { charts, summary } = analyzeScores(scores, MOCK_DATASET);
    expect(charts).toHaveLength(1);
    expect(charts[0].difficulty).toBe('FTR');
    expect(summary.totalScores).toBe(1);
  });

  it('matches all real FTR charts in public/data/charts.json for sample st3 IDs', () => {
    const datasetPath = path.resolve(process.cwd(), 'public/data/charts.json');
    const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8')) as ChartDataset;
    const sampleIds = [
      'fairytale',
      'vexaria',
      'inkarusi',
      'sayonarahatsukoi',
      'snowwhite',
      'infinityheaven',
    ];
    const rows: RawSt3Score[] = sampleIds.map((songId) => ({
      songId,
      songDifficulty: 2,
      score: 10000250,
      shinyPerfectCount: 250,
      perfectCount: 260,
      nearCount: 0,
      missCount: 0,
      date: 1,
      clearType: 3,
    }));
    const { summary } = analyzeScores(rows, dataset);
    expect(summary.matchedCount).toBe(sampleIds.length);
    expect(summary.unmatchedCount).toBe(0);
  });

  it('applies server note overrides for DREAD AREA (INS -> -4) and Designant. (BYD -> MAX)', () => {
    const datasetPath = path.resolve(process.cwd(), 'public/data/charts.json');
    const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8')) as ChartDataset;
    const rows: RawSt3Score[] = [
      {
        songId: 'dreadarea',
        songDifficulty: 3, // INS stored as BYD
        score: 10001658,
        shinyPerfectCount: 1658, // 5 small PUREs (limit is 4 under 1667 server notes)
        perfectCount: 1663,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
      {
        songId: 'designant',
        songDifficulty: 3,
        score: 10002179,
        shinyPerfectCount: 2179, // 5 small PUREs (requires MAX under 2302 server notes)
        perfectCount: 2184,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
    ];

    const { charts } = analyzeScores(rows, dataset);
    const dread = charts.find((c) => c.songId === 'dreadarea')!;
    const designant = charts.find((c) => c.songId === 'designant')!;

    expect(dread.difficulty).toBe('INS');
    expect(dread.serverNotes).toBe(1667);
    expect(dread.maxSmallPure).toBe(4);
    expect(dread.isCleared995).toBe(false);
    expect(dread.neededShinyPure).toBe(1);

    expect(designant.serverNotes).toBe(2302);
    expect(designant.requiresMaxForZeroLs).toBe(true);
    expect(designant.maxSmallPure).toBe(0);
    expect(designant.isCleared995).toBe(false);
    expect(designant.neededShinyPure).toBe(5);
  });

  it('classifies EX, EX+, FR, PM, and MAX flags and summary counts accurately', () => {
    const scores: RawSt3Score[] = [
      // MAX (theoretical)
      {
        songId: 'testsong1000',
        songDifficulty: 2,
        score: 10_001_000,
        shinyPerfectCount: 1000,
        perfectCount: 1000,
        nearCount: 0,
        missCount: 0,
        date: 1,
        clearType: 3,
      },
      // Non-EX, Non-FR (has miss, score < 9.8M)
      {
        songId: 'testsong999',
        songDifficulty: 3,
        score: 9_750_000,
        shinyPerfectCount: 900,
        perfectCount: 980,
        nearCount: 10,
        missCount: 9,
        date: 1,
        clearType: 1,
      },
    ];

    const { charts, summary } = analyzeScores(scores, MOCK_DATASET);
    const maxChart = charts.find((c) => c.songId === 'testsong1000')!;
    const aaChart = charts.find((c) => c.songId === 'testsong999')!;

    expect(maxChart.isMax).toBe(true);
    expect(maxChart.isPm).toBe(true);
    expect(maxChart.isFr).toBe(true);
    expect(maxChart.isExPlus).toBe(true);
    expect(maxChart.isEx).toBe(true);
    expect(maxChart.grade).toBe('EX+');

    expect(aaChart.isMax).toBe(false);
    expect(aaChart.isPm).toBe(false);
    expect(aaChart.isFr).toBe(false);
    expect(aaChart.isExPlus).toBe(false);
    expect(aaChart.isEx).toBe(false);
    expect(aaChart.grade).toBe('AA');

    expect(summary.maxCount).toBe(1);
    expect(summary.notMaxCount).toBe(1);
    expect(summary.nonPmCount).toBe(1);
    expect(summary.notFrCount).toBe(1);
    expect(summary.notExPlusCount).toBe(1);
    expect(summary.notExCount).toBe(1);
  });
});
