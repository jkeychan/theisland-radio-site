#!/usr/bin/env node
'use strict';

// Builds public/podcast.xml from playlists.json. Offline: every episode's file,
// size and duration are recorded in the data when it is uploaded (island-show).

const fs = require('fs');
const path = require('path');
const { readPlaylists, SITE_URL, SHOW_NAME, HOST_NAME } = require('./archive-playlist.js');

const OUTPUT_FILE = path.join(__dirname, '..', 'public', 'podcast.xml');
const FEED_URL = `${SITE_URL}/podcast.xml`;
const IMAGE_URL = `${SITE_URL}/images/podcast-cover.png`;
const OWNER_EMAIL = 'dubtractor@theisland.radio.fm';
const SHOW_SUMMARY = 'Weekly dub, reggae, and dancehall selections on WART-FM 95.5 community radio — Madison County, NC. Hosted by Dub Tractor.';
const EPISODE_SUMMARY = "Dub Tractor's Island vibes with classic reggae, dub, and dancehall tracks";

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function secondsToHms(totalSeconds) {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, '0'))).join(':');
}

function buildItemXml(playlist) {
  const identifier = playlist.archiveUrl.split('/').pop();
  const { audio } = playlist;
  const trackLines = playlist.tracks.map((t) => `${t.artist} - ${t.title}${t.album ? ` (${t.album})` : ''}`);
  const bodyText = [EPISODE_SUMMARY, '', 'Tracklist:', ...trackLines].join('\n');
  const enclosureUrl = `https://archive.org/download/${identifier}/${encodeURIComponent(audio.file)}`;
  const pubDate = new Date(`${playlist.id}T12:00:00Z`).toUTCString();

  return `    <item>
      <title>${escapeXml(playlist.title)}</title>
      <link>${escapeXml(playlist.archiveUrl)}</link>
      <guid isPermaLink="false">${escapeXml(identifier)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${bodyText}]]></description>
      <content:encoded><![CDATA[${bodyText}]]></content:encoded>
      <enclosure url="${escapeXml(enclosureUrl)}" length="${audio.bytes}" type="audio/mpeg"/>
      <itunes:title>${escapeXml(playlist.title)}</itunes:title>
      <itunes:summary>${escapeXml(EPISODE_SUMMARY)}</itunes:summary>
      <itunes:duration>${secondsToHms(audio.seconds)}</itunes:duration>
      <itunes:explicit>true</itunes:explicit>
      <itunes:episodeType>full</itunes:episodeType>
      <itunes:image href="${escapeXml(IMAGE_URL)}"/>
    </item>`;
}

function buildFeed(playlists, buildDate = new Date()) {
  const items = playlists.filter((p) => p.archiveUrl && p.audio).map(buildItemXml);
  return {
    count: items.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
     xmlns:content="http://purl.org/rss/1.0/modules/content/"
     xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SHOW_NAME}</title>
    <link>${SITE_URL}</link>
    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml"/>
    <language>en-us</language>
    <description>${escapeXml(SHOW_SUMMARY)}</description>
    <itunes:summary>${escapeXml(SHOW_SUMMARY)}</itunes:summary>
    <itunes:author>${HOST_NAME}</itunes:author>
    <itunes:owner>
      <itunes:name>${HOST_NAME}</itunes:name>
      <itunes:email>${OWNER_EMAIL}</itunes:email>
    </itunes:owner>
    <itunes:image href="${IMAGE_URL}"/>
    <image>
      <url>${IMAGE_URL}</url>
      <title>${SHOW_NAME}</title>
      <link>${SITE_URL}</link>
    </image>
    <itunes:category text="Music"/>
    <itunes:explicit>true</itunes:explicit>
    <itunes:type>episodic</itunes:type>
    <lastBuildDate>${buildDate.toUTCString()}</lastBuildDate>
    <generator>generate-podcast-feed.js</generator>
${items.join('\n')}
  </channel>
</rss>
`,
  };
}

function writeFeed() {
  const { xml, count } = buildFeed(readPlaylists());
  fs.writeFileSync(OUTPUT_FILE, xml);
  return count;
}

if (require.main === module) {
  console.log(`Wrote ${writeFeed()} episodes to ${OUTPUT_FILE}`);
}

module.exports = { escapeXml, secondsToHms, buildFeed, writeFeed };
