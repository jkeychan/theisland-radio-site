/**
 * Show data helpers shared by island-show.js and generate-podcast-feed.js:
 * naming, the archive.org description, and reading/writing playlists.json.
 */

const fs = require('fs');
const path = require('path');

const PLAYLISTS_FILE = path.join(__dirname, '..', 'src', 'data', 'playlists.json');
const SITE_URL = 'https://theisland.radio.fm';
const STATION_URL = 'https://wartfm.org';
const SHOW_NAME = 'The Island with Dub Tractor';
const HOST_NAME = 'Dub Tractor';

// "2026-03-27" → "March 27, 2026"
function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// "2026-03-27" → "the-island-with-dub-tractor-march-27-2026"
function archiveIdentifier(dateStr) {
  const [month, day, year] = formatDate(dateStr).replace(',', '').split(' ');
  return `the-island-with-dub-tractor-${month.toLowerCase()}-${day}-${year}`;
}

function archiveUrl(dateStr) {
  return `https://archive.org/details/${archiveIdentifier(dateStr)}`;
}

const trackLine = (r) =>
  `${(r.title ?? '').trim()} | ${(r.artist ?? '').trim()} | ${(r.album ?? '').trim()}`;

// HTML description for the archive.org item: backlinks, then the tracklist.
function generateDescription(records, playlistTitle) {
  const H2 = 'class="text-xl font-medium" style="font-family:\'Helvetica Neue\', Helvetica, Arial, sans-serif;font-weight:500;line-height:1.4;color:rgb(44,44,44);margin:0px;font-size:30px;background-color:rgb(255,255,255);border:0px solid;padding:0px;"';
  const LINK = 'style="background:transparent;color:rgb(75,100,255);"';

  const trackDivs = records
    .map(trackLine)
    .filter((l) => l !== ' |  | ')
    .map((l) => `<div>${l}</div>`)
    .join('');

  return (
    `<h2 ${H2}><a href="${SITE_URL}/" ${LINK} rel="ugc nofollow">${SHOW_NAME}</a> on <a href="${STATION_URL}/" ${LINK} rel="ugc nofollow">WART-FM 95.5</a> </h2>` +
    `<h2 ${H2}>${playlistTitle} Playlist</h2>` +
    `<div><br /></div>` +
    `<div><div>Title | Artist | Album</div>${trackDivs}</div>`
  );
}

function readPlaylists(file = PLAYLISTS_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writePlaylists(playlists, file = PLAYLISTS_FILE) {
  playlists.sort((a, b) => (a.id < b.id ? 1 : -1));
  fs.writeFileSync(file, JSON.stringify(playlists, null, 2) + '\n');
}

/**
 * Insert or replace a show's playlist. An existing show keeps its archiveUrl
 * (older items use one-off identifiers) and any recorded audio.
 * Returns true if the file changed (re-runs with the same tracklist are no-ops).
 */
function upsertPlaylist(entry, file = PLAYLISTS_FILE) {
  const playlists = readPlaylists(file);
  const existing = playlists.find((p) => p.id === entry.id);
  const next = existing
    ? { ...entry, archiveUrl: existing.archiveUrl ?? entry.archiveUrl, audio: existing.audio }
    : entry;
  if (existing && JSON.stringify(existing) === JSON.stringify(next)) return false;
  writePlaylists([...playlists.filter((p) => p.id !== entry.id), next], file);
  return true;
}

// Record the uploaded recording for a show so the podcast feed can list it.
function setAudio(id, audio, file = PLAYLISTS_FILE) {
  const playlists = readPlaylists(file);
  const show = playlists.find((p) => p.id === id);
  if (!show) throw new Error(`No playlist for ${id} in ${file} — run --spotify-url first`);
  show.audio = audio;
  writePlaylists(playlists, file);
}

module.exports = {
  PLAYLISTS_FILE, SITE_URL, SHOW_NAME, HOST_NAME,
  formatDate, archiveIdentifier, archiveUrl, generateDescription, trackLine,
  readPlaylists, upsertPlaylist, setAudio,
};
