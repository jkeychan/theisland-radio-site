#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const { execFileSync } = require('child_process');
const {
  PLAYLISTS_FILE, SHOW_NAME, HOST_NAME,
  formatDate, archiveUrl, generateDescription, trackLine,
  readPlaylists, upsertPlaylist, setAudio,
} = require('./archive-playlist.js');
const { extractPlaylistId, readSpotifyConfig, getUserToken, fetchSpotifyTracks } = require('./spotify-api.js');
const { writeFeed } = require('./generate-podcast-feed.js');

// ─── Fixed paths ─────────────────────────────────────────────────────────────
const WEB_DIR  = path.join(__dirname, '..');
const DB_DIR   = path.join(WEB_DIR, '..', 'db');
const ARCHIVES = '/Users/jeff/Documents/The Island/SHOW ARCHIVES';
const WART_DIR = path.join(ARCHIVES, 'downloaded from WART');
const LOGO     = path.join(ARCHIVES, 'dub-tractor-theisland-logo.png');

// ─── Month map (includes known folder-name typos) ─────────────────────────────
const MONTH_MAP = {
  january: '01', february: '02', feburary: '02', march: '03',
  april: '04', may: '05', june: '06', july: '07',
  august: '08', september: '09', october: '10', november: '11', december: '12',
};

/**
 * Parse a date string from a show folder name.
 * e.g. "The Island March 27 2026" → "2026-03-27"
 * Returns null if the folder name doesn't match the expected pattern.
 */
function parseDateFromFolderName(name) {
  const m = name.match(/The Island (\w+) (\d{1,2}) (\d{4})$/);
  if (!m) return null;
  const [, monthStr, day, year] = m;
  const month = MONTH_MAP[monthStr.toLowerCase()];
  if (!month) return null;
  return `${year}-${month}-${day.padStart(2, '0')}`;
}

// "2026-03-27" → "The Island with Dub Tractor - March 27, 2026"
function buildArchiveOrgTitle(dateStr) {
  return `${SHOW_NAME} - ${formatDate(dateStr)}`;
}

// ID3 title and output filename base: the archive.org title without the comma.
function buildId3Title(dateStr) {
  return buildArchiveOrgTitle(dateStr).replace(',', '');
}

/**
 * Find WART recording files matching a given show date.
 * WART files are named YYMMDD_NNNN.mp3.
 */
function findWartFiles(dateStr, wartDir) {
  const [year, month, day] = dateStr.split('-');
  const prefix = `${year.slice(2)}${month}${day}`;
  return fs.readdirSync(wartDir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.mp3'))
    .sort();
}

module.exports = { parseDateFromFolderName, buildId3Title, buildArchiveOrgTitle, findWartFiles };

// ─── Colours & printer ────────────────────────────────────────────────────────
const C = { RED: '\x1b[31m', GREEN: '\x1b[32m', YELLOW: '\x1b[33m', BLUE: '\x1b[34m', NC: '\x1b[0m' };
const print = {
  status:  (m) => console.log(`${C.BLUE}[INFO]${C.NC} ${m}`),
  success: (m) => console.log(`${C.GREEN}[SUCCESS]${C.NC} ${m}`),
  warning: (m) => console.log(`${C.YELLOW}[WARNING]${C.NC} ${m}`),
  error:   (m) => console.error(`${C.RED}[ERROR]${C.NC} ${m}`),
};

// Stops the run: main() reports it and exits non-zero.
class StepError extends Error {}
const fail = (...lines) => { throw new StepError(lines.join('\n')); };

const HELP = `island-show — archive a show: process MP3, update website, upload to archive.org, update database

USAGE
  Run from a show folder named "The Island <Month> <Day> <Year>" (e.g. "The Island May 15 2026").
  The folder name determines the show date.

MODES (pick one playlist source)
  --spotify-url <url>   Fetch tracks from a Spotify playlist into playlists.json. Implies --no-mp3 and --no-upload.
  --mp3-only            Recording-only run: process, upload, and add the episode to podcast.xml.
                        Uses the tracklist already in playlists.json. Implies --no-website and --no-db.

MP3 PROCESSING
  --wart <filename>     Override WART recording (defaults to YYMMDD match in SHOW ARCHIVES/downloaded from WART).
  --trim-start <time>   ffmpeg -ss value (e.g. 00:00:30).
  --trim-end   <time>   ffmpeg -to value.
  --force-mp3           Overwrite the output MP3 if it already exists.

STEP SKIPS
  --no-mp3              Skip ffmpeg processing.
  --no-website          Skip playlists.json + archive.txt update.
  --no-upload           Skip archive.org upload.
  --no-db               Skip database import.
  --no-podcast          Skip podcast.xml regeneration.

OTHER
  -h, --help            Show this help and exit.

EXAMPLES
  island-show --spotify-url https://open.spotify.com/playlist/XXXX
  island-show --mp3-only
  island-show --mp3-only --no-upload --force-mp3
`;

function readOptions(argv) {
  const { values } = parseArgs({
    args: argv,
    strict: false,
    options: {
      'spotify-url': { type: 'string' },
      wart: { type: 'string' },
      'trim-start': { type: 'string' },
      'trim-end': { type: 'string' },
      'mp3-only': { type: 'boolean' },
      'force-mp3': { type: 'boolean' },
      'no-mp3': { type: 'boolean' },
      'no-website': { type: 'boolean' },
      'no-upload': { type: 'boolean' },
      'no-db': { type: 'boolean' },
      'no-podcast': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  // strict: false yields `true` for a value flag given without a value; treat that as unset.
  const str = (v) => (typeof v === 'string' ? v : null);
  const spotifyUrl = str(values['spotify-url']);
  const mp3Only = !!values['mp3-only'];
  return {
    help: !!values.help,
    spotifyUrl,
    mp3Only,
    wart: str(values.wart),
    trimStart: str(values['trim-start']),
    trimEnd: str(values['trim-end']),
    forceMp3: !!values['force-mp3'],
    // Each mode implies its own skips; explicit --no-* flags add to them.
    skip: {
      mp3: !!values['no-mp3'] || !!spotifyUrl,
      website: !!values['no-website'] || mp3Only,
      upload: !!values['no-upload'] || !!spotifyUrl,
      db: !!values['no-db'] || mp3Only,
      podcast: !!values['no-podcast'],
    },
  };
}

// ─── Steps ────────────────────────────────────────────────────────────────────

async function loadRecords(opts, show) {
  if (opts.mp3Only) {
    const entry = readPlaylists().find((p) => p.id === show.date);
    if (!entry) {
      print.warning('No playlist in playlists.json for this show — description will be generic');
      return [];
    }
    print.status(`Loaded ${entry.tracks.length} tracks from playlists.json for description`);
    return entry.tracks;
  }
  if (!opts.spotifyUrl) fail('No playlist source. Use --spotify-url <url> or --mp3-only.');

  const playlistId = extractPlaylistId(opts.spotifyUrl);
  const config = readSpotifyConfig();
  if (!config) fail(`Spotify credentials not found in ${path.join(DB_DIR, 'config.toml')}`);
  print.status(`Fetching Spotify playlist: ${playlistId}`);
  let records;
  try {
    records = await fetchSpotifyTracks(playlistId, await getUserToken(config));
  } catch (e) {
    fail(`Spotify fetch failed: ${e.message}`);
  }
  if (records.length === 0) fail('No tracks found in Spotify playlist.');
  print.status(`Fetched ${records.length} tracks from Spotify`);
  return records;
}

function processMp3(opts, show) {
  let wartName = opts.wart;
  if (!wartName) {
    const matches = findWartFiles(show.date, WART_DIR);
    if (matches.length === 0) {
      fail(`No WART recording found for ${show.date} in:`, `  ${WART_DIR}`, 'Use --wart <filename> to specify it.');
    }
    if (matches.length > 1) {
      fail(`Multiple WART recordings found for ${show.date}:`, ...matches.map((f) => `  ${f}`),
        'Use --wart <filename> to specify which one.');
    }
    wartName = matches[0];
  }
  const wartPath = path.isAbsolute(wartName) ? wartName : path.join(WART_DIR, wartName);
  if (!fs.existsSync(wartPath)) fail(`WART file not found: ${wartPath}`);

  if (fs.existsSync(show.mp3Path) && !opts.forceMp3) {
    print.warning('Output MP3 already exists — skipping ffmpeg step.');
    print.warning(`  ${show.mp3Name}`);
    print.warning('Use --force-mp3 to overwrite.');
    return 'skipped (already exists)';
  }

  print.status(`Processing: ${wartName} → ${show.mp3Name}`);
  const ffmpegArgs = [];
  if (opts.forceMp3) ffmpegArgs.push('-y');
  if (opts.trimStart) ffmpegArgs.push('-ss', opts.trimStart);
  if (opts.trimEnd) ffmpegArgs.push('-to', opts.trimEnd);
  ffmpegArgs.push(
    '-i', wartPath, '-i', LOGO,
    '-map', '0:0', '-map', '1:0',
    '-c', 'copy', '-id3v2_version', '3',
    '-metadata:s:v', 'title=Album cover',
    '-metadata:s:v', 'comment=Cover (front)',
    '-metadata', `title=${buildId3Title(show.date)}`,
    '-metadata', `artist=${HOST_NAME}`,
    '-metadata', 'album=The Island',
    '-metadata', `date=${show.date.split('-')[0]}`,
    '-metadata', 'track=1',
    '-metadata', 'genre=Dub Reggae',
    show.mp3Path,
  );
  try {
    execFileSync('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
  } catch (e) {
    fail(`ffmpeg failed: ${e.message}`);
  }
  return show.mp3Name;
}

function updateWebsite(records, show) {
  fs.writeFileSync(show.archiveTxtPath, ['Title | Artist | Album', ...records.map(trackLine)].join('\n'));
  print.status(`Wrote ${path.basename(show.archiveTxtPath)}`);

  const changed = upsertPlaylist({
    id: show.date,
    title: show.title,
    archiveUrl: show.archiveUrl,
    tracks: records.map(({ artist, title, album }) => ({ artist, title, album })),
  });
  return { status: changed ? 'playlists.json updated' : 'skipped (no changes)', changed };
}

function uploadToArchive(records, show) {
  try {
    execFileSync('ia', ['--version'], { stdio: 'ignore' });
  } catch {
    fail('`ia` not found. Install with: uv tool install internetarchive && ia configure');
  }
  if (!fs.existsSync(show.mp3Path)) {
    fail(`MP3 not found: ${show.mp3Path}`, 'Run --mp3-only (or without --no-mp3) to process it first.');
  }
  const uploadFiles = [show.mp3Path];
  if (fs.existsSync(show.archiveTxtPath)) uploadFiles.push(show.archiveTxtPath);
  else print.warning('archive.txt not found — skipping playlist text upload.');
  if (fs.existsSync(LOGO)) uploadFiles.push(LOGO);
  else print.warning(`Logo not found — skipping: ${LOGO}`);

  const identifier = show.archiveUrl.split('/').pop();
  const iaArgs = [
    'upload', identifier, ...uploadFiles,
    '--metadata=mediatype:audio',
    `--metadata=title:${buildArchiveOrgTitle(show.date)}`,
    `--metadata=creator:${HOST_NAME}`,
    '--metadata=publisher:WART-FM 95.5',
    '--metadata=language:English',
    `--metadata=description:${generateDescription(records, show.title)}`,
    '--metadata=subject:wartfm', '--metadata=subject:dub',
    '--metadata=subject:reggae', '--metadata=subject:community radio',
    '--metadata=subject:dancehall', '--metadata=subject:radio show',
    '--metadata=subject:reggae radio', '--metadata=subject:north carolina',
    '--metadata=subject:madison county',
    `--metadata=date:${show.date}`,
    '--metadata=collection:opensource_audio',
  ];
  print.status(`Uploading: ${identifier}`);
  try {
    execFileSync('ia', iaArgs, { stdio: 'inherit' });
  } catch (e) {
    fail(`Upload failed: ${e.message}`);
  }

  // The uploaded file is the one archive.org serves, so record it for the podcast feed.
  const seconds = parseFloat(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', show.mp3Path,
  ], { encoding: 'utf8' }));
  setAudio(show.date, {
    file: show.mp3Name,
    bytes: fs.statSync(show.mp3Path).size,
    seconds: Math.round(seconds),
  });
  return show.archiveUrl;
}

function importToDatabase(show) {
  print.status(`Updating database: show ${show.date}`);
  execFileSync(path.join(DB_DIR, 'island'), ['shows', 'import'], { stdio: 'inherit' });
  return `show ${show.date} imported`;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const opts = readOptions(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return 0;
  }

  const folderName = path.basename(process.cwd());
  const date = parseDateFromFolderName(folderName);
  if (!date) fail(`Cannot parse date from folder name: "${folderName}"`, 'Expected format: "The Island March 27 2026"');
  print.status(`Show date: ${date}`);

  const title = formatDate(date);
  const mp3Name = `${buildId3Title(date)}.mp3`;
  const show = {
    date,
    title,
    archiveUrl: readPlaylists().find((p) => p.id === date)?.archiveUrl ?? archiveUrl(date),
    mp3Name,
    mp3Path: path.join(ARCHIVES, mp3Name),
    archiveTxtPath: path.join(process.cwd(), `The Island ${title}_archive.txt`),
  };

  const records = await loadRecords(opts, show);
  const status = {
    MP3: 'skipped', Website: 'skipped', Upload: 'skipped', Database: 'skipped', Podcast: 'skipped',
  };
  let dataChanged = false;

  if (!opts.skip.mp3) status.MP3 = processMp3(opts, show);
  if (!opts.skip.website) {
    const result = updateWebsite(records, show);
    status.Website = result.status;
    dataChanged = result.changed;
  }
  const uploaded = !opts.skip.upload;
  if (uploaded) {
    status.Upload = uploadToArchive(records, show);
    dataChanged = true;
  }

  // The database and feed are rebuilt from playlists.json, so a failure here
  // leaves the archived show intact: report it, finish the run, exit non-zero.
  let failed = false;
  if (!opts.skip.db) {
    try {
      status.Database = importToDatabase(show);
    } catch (e) {
      print.error(`Database update failed: ${e.message}`);
      status.Database = 'FAILED';
      failed = true;
    }
  }
  if (!opts.skip.podcast && uploaded) {
    print.status('Regenerating podcast.xml');
    try {
      status.Podcast = `podcast.xml updated (${writeFeed()} episodes)`;
    } catch (e) {
      print.error(`Podcast feed regeneration failed: ${e.message}`);
      status.Podcast = 'FAILED';
      failed = true;
    }
  }

  console.log('');
  console.log('==================================================');
  if (failed) print.error('FINISHED WITH ERRORS');
  else print.success('DONE');
  console.log('==================================================');
  for (const [step, s] of Object.entries(status)) console.log(`  ${`${step}:`.padEnd(10)}${s}`);
  if (dataChanged) {
    const data = path.relative(WEB_DIR, PLAYLISTS_FILE);
    console.log('');
    print.status('Commit your changes:');
    const message = uploaded ? `Add ${title} episode to podcast feed` : `Archive playlist ${title}`;
    console.log(`  git -C "${WEB_DIR}" add ${data} public/podcast.xml && git -C "${WEB_DIR}" commit -m "${message}"`);
    console.log(`  git -C "${WEB_DIR}" pull --rebase origin main && git -C "${WEB_DIR}" push origin main`);
  }
  console.log('');
  return failed ? 1 : 0;
}

if (require.main === module) {
  main()
    .then((code) => process.exit(code))
    .catch((e) => {
      print.error(e.message);
      process.exit(1);
    });
}
