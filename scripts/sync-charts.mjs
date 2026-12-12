/**
 * Syncs open-source Arcaea chart metadata, constants, and note counts from
 * Arcaea Fan Wiki (Miraheze, CC BY-SA 4.0) via the MediaWiki API into
 * public/data/charts.json.
 *
 * Uses exact internal Arcaea `songId` keys from Data:Songlist.json for
 * 1:1 matching with local `st3` save files. No official jacket art is included.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WIKI_API = 'https://arcaea.miraheze.org/w/api.php';
const USER_AGENT = 'ArcSF-ChartSync/0.1 (https://github.com)';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../public/data/charts.json');

const CLASS_TO_DIFF = {
  2: 'FTR',
  3: 'BYD',
  4: 'ETR',
  5: 'INS',
};

function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function fetchWikiJson(title) {
  const url = `${WIKI_API}?action=query&prop=revisions&rvprop=content|timestamp&rvslots=main&format=json&titles=${encodeURIComponent(title)}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while fetching ${title}`);
  }
  const payload = await res.json();
  const page = Object.values(payload.query?.pages || {})[0];
  const rev = page?.revisions?.[0];
  const content = rev?.slots?.main?.['*'] || rev?.['*'];
  if (!content) {
    throw new Error(`Empty content for ${title}`);
  }
  return {
    timestamp: rev?.timestamp || new Date().toISOString(),
    data: JSON.parse(content),
  };
}

function compareVersions(a, b) {
  return a.localeCompare(b, undefined, { numeric: true });
}

async function main() {
  console.log('Fetching latest Arcaea v7+ data from Arcaea Fan Wiki (Miraheze)...');
  const [songlistRes, ccRes, notesRes, packlistRes] = await Promise.all([
    fetchWikiJson('Data:Songlist.json'),
    fetchWikiJson('Data:ChartConstant.json'),
    fetchWikiJson('Data:NoteCounts.json'),
    fetchWikiJson('Data:Packlist.json'),
  ]);

  const songs = Array.isArray(songlistRes.data.songs) ? songlistRes.data.songs : [];
  const ccMap = ccRes.data || {};
  const notesMap = notesRes.data.notes || notesRes.data || {};
  const packMap = new Map();
  for (const pack of packlistRes.data.packs || []) {
    if (pack.id) {
      packMap.set(pack.id, pack.name_localized?.en || pack.id);
    }
  }

  let latestVersion = '0.0';
  const charts = [];

  for (const song of songs) {
    const songId = String(song.id || '').trim();
    if (!songId) continue;

    if (song.version && compareVersions(String(song.version), latestVersion) > 0) {
      latestVersion = String(song.version);
    }

    const title = String(
      song.title_localized?.en || song.title_localized?.ja || songId
    ).trim();
    const artist = String(song.artist || '').trim();
    const pack = packMap.get(song.set) || String(song.set || '').trim();
    const normId = normalizeKey(songId);
    const ccArr = Array.isArray(ccMap[songId]) ? ccMap[songId] : [];
    const notesArr = Array.isArray(notesMap[songId]) ? notesMap[songId] : [];

    for (const diff of song.difficulties || []) {
      const ratingClass = Number(diff.ratingClass);
      const diffCode =
        ratingClass === 3 && Number(diff.ratingClassAlias) === 1
          ? 'INS'
          : CLASS_TO_DIFF[ratingClass];
      if (!diffCode) continue;

      if (diff.version && compareVersions(String(diff.version), latestVersion) > 0) {
        latestVersion = String(diff.version);
      }

      const ccEntry = ccArr[ratingClass];
      const constant =
        ccEntry && typeof ccEntry.constant === 'number' && !Number.isNaN(ccEntry.constant)
          ? Number(ccEntry.constant)
          : null;
      if (constant === null) continue;

      const noteCount =
        typeof notesArr[ratingClass] === 'number' && notesArr[ratingClass] > 0
          ? notesArr[ratingClass]
          : null;

      const level =
        typeof diff.rating === 'number'
          ? `${diff.rating}${diff.ratingPlus ? '+' : ''}`
          : constant.toFixed(1);

      const diffTitle = diff.title_localized?.en || title;
      const diffArtist = diff.artist || artist;

      charts.push({
        id: normId,
        slug: songId,
        title: diffTitle,
        artist: diffArtist,
        pack,
        difficulty: diffCode,
        ratingClass,
        level,
        constant,
        notes: noteCount,
      });
    }
  }

  const output = {
    schemaVersion: 1,
    source: 'Arcaea Fan Wiki (Miraheze)',
    sourceUrl: 'https://arcaea.miraheze.org/',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    modifications:
      'Merged Songlist, ChartConstant, NoteCounts, and Packlist; excluded PST/PRS; mapped ratingClassAlias=1 to INS; normalized songId keys; omitted artwork/credit fields.',
    gameVersion: latestVersion,
    generatedAt: ccRes.timestamp,
    syncedAt: new Date().toISOString(),
    songCount: songs.length,
    chartCount: charts.length,
    charts,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(
    `Wrote ${charts.length} charts across ${songs.length} songs (game v${output.gameVersion}, wiki rev ${ccRes.timestamp}) to ${OUTPUT_PATH}`
  );
}

main().catch((err) => {
  console.error('Failed to sync charts:', err);
  process.exit(1);
});
