/**
 * @jest-environment node
 */
'use strict';
const fs   = require('fs');
const os   = require('os');
const path = require('path');

const { upsertPlaylist, setAudio, readPlaylists, archiveUrl } = require('./archive-playlist.js');
const { buildFeed } = require('./generate-podcast-feed.js');

const show = (id, extra = {}) => ({
  id,
  title: `Show ${id}`,
  archiveUrl: archiveUrl(id),
  tracks: [{ artist: 'King Tubby', title: 'Dub', album: '' }],
  ...extra,
});

describe('playlists.json updates', () => {
  let tmpFile;
  beforeEach(() => {
    tmpFile = path.join(os.tmpdir(), `playlists-test-${process.pid}-${Date.now()}.json`);
    fs.writeFileSync(tmpFile, '[]\n');
  });
  afterEach(() => fs.rmSync(tmpFile, { force: true }));

  it('adds a new show newest-first and reports a change', () => {
    upsertPlaylist(show('2026-03-13'), tmpFile);
    expect(upsertPlaylist(show('2026-03-27'), tmpFile)).toBe(true);
    expect(readPlaylists(tmpFile).map((p) => p.id)).toEqual(['2026-03-27', '2026-03-13']);
  });

  it('is a no-op when the same tracklist is written again', () => {
    upsertPlaylist(show('2026-03-27'), tmpFile);
    expect(upsertPlaylist(show('2026-03-27'), tmpFile)).toBe(false);
  });

  it('replaces the tracklist but keeps the stored archiveUrl and audio', () => {
    const legacyUrl = 'https://archive.org/details/the-island-with-dubtractor-march-27-2026';
    upsertPlaylist(show('2026-03-27', { archiveUrl: legacyUrl }), tmpFile);
    setAudio('2026-03-27', { file: 'a.mp3', bytes: 10, seconds: 60 }, tmpFile);

    const tracks = [{ artist: 'Scientist', title: 'Dub 2', album: 'X' }];
    expect(upsertPlaylist(show('2026-03-27', { tracks }), tmpFile)).toBe(true);
    const [saved] = readPlaylists(tmpFile);
    expect(saved.tracks).toEqual(tracks);
    expect(saved.archiveUrl).toBe(legacyUrl);
    expect(saved.audio).toEqual({ file: 'a.mp3', bytes: 10, seconds: 60 });
  });

  it('refuses to record audio for a show with no playlist', () => {
    expect(() => setAudio('2026-03-27', { file: 'a.mp3', bytes: 1, seconds: 1 }, tmpFile)).toThrow(/No playlist/);
  });
});

describe('buildFeed', () => {
  it('lists only shows with recorded audio, using their stored identifier', () => {
    const legacyUrl = 'https://archive.org/details/legacy-id';
    const { xml, count } = buildFeed([
      show('2026-03-27', { archiveUrl: legacyUrl, audio: { file: 'Show 1.mp3', bytes: 123, seconds: 3725 } }),
      show('2026-03-20'),
    ]);
    expect(count).toBe(1);
    expect(xml).toContain('<guid isPermaLink="false">legacy-id</guid>');
    expect(xml).toContain('url="https://archive.org/download/legacy-id/Show%201.mp3" length="123"');
    expect(xml).toContain('<itunes:duration>1:02:05</itunes:duration>');
    expect(xml).not.toContain('undefined');
  });
});

const {
  parseDateFromFolderName,
  buildId3Title,
  buildArchiveOrgTitle,
  findWartFiles,
} = require('./island-show.js');

describe('parseDateFromFolderName', () => {
  it('parses a standard folder name', () => {
    expect(parseDateFromFolderName('The Island March 27 2026')).toBe('2026-03-27');
  });
  it('handles single-digit day', () => {
    expect(parseDateFromFolderName('The Island January 2 2026')).toBe('2026-01-02');
  });
  it('handles zero-padded day in folder name', () => {
    expect(parseDateFromFolderName('The Island October 03 2025')).toBe('2025-10-03');
  });
  it('handles the "Feburary" typo', () => {
    expect(parseDateFromFolderName('The Island Feburary 6 2026')).toBe('2026-02-06');
  });
  it('returns null for unrecognized format', () => {
    expect(parseDateFromFolderName('some other folder')).toBeNull();
  });
});

describe('buildId3Title', () => {
  it('formats without comma and without zero-padding', () => {
    expect(buildId3Title('2026-03-27')).toBe('The Island with Dub Tractor - March 27 2026');
  });
  it('does not zero-pad single-digit days', () => {
    expect(buildId3Title('2025-10-03')).toBe('The Island with Dub Tractor - October 3 2025');
  });
});

describe('buildArchiveOrgTitle', () => {
  it('formats with comma after day', () => {
    expect(buildArchiveOrgTitle('2026-03-27')).toBe('The Island with Dub Tractor - March 27, 2026');
  });
});

describe('findWartFiles', () => {
  let tmpDir;
  beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wart-test-')); });
  afterEach(() => { fs.rmSync(tmpDir, { recursive: true }); });

  it('finds a file matching YYMMDD prefix', () => {
    fs.writeFileSync(path.join(tmpDir, '260327_0161.mp3'), '');
    expect(findWartFiles('2026-03-27', tmpDir)).toEqual(['260327_0161.mp3']);
  });
  it('returns empty array when no match', () => {
    expect(findWartFiles('2026-03-27', tmpDir)).toEqual([]);
  });
  it('returns all matches when multiple files match the same date', () => {
    fs.writeFileSync(path.join(tmpDir, '260327_0161.mp3'), '');
    fs.writeFileSync(path.join(tmpDir, '260327_0162.mp3'), '');
    expect(findWartFiles('2026-03-27', tmpDir)).toHaveLength(2);
  });
  it('does not match a different date', () => {
    fs.writeFileSync(path.join(tmpDir, '260313_0142.mp3'), '');
    expect(findWartFiles('2026-03-27', tmpDir)).toHaveLength(0);
  });
});
