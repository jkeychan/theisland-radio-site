The Island — WART 95.5 FM website built with Next.js. Static-exported for GitHub Pages.

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Key routes: `/`, `/playlists/`, `/recordings/`, `/contact/`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Development

### Running Tests

```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# E2E tests (requires dev server running)
npm run test:e2e
```

### Build and Export

```bash
npm run build
npx next export
```

Deployment via GitHub Actions automatically publishes `out/` to GitHub Pages when pushing to main branch.


## Weekly Show Workflow

Each show is archived with `scripts/island-show.js` (run as `island-show` from a show folder named "The Island <Month> <Day> <Year>"):

```bash
# 1. After the show: pull the tracklist from Spotify into playlists.json and the database
island-show --spotify-url https://open.spotify.com/playlist/XXXX

# 2. Once the WART recording is available: process the MP3, upload it to archive.org,
#    record the episode in playlists.json and add it to podcast.xml
island-show --mp3-only
```

Run `island-show --help` for all options. After each run, review and commit `src/data/playlists.json` and `public/podcast.xml`.

`src/data/playlists.json` is the single source of truth: the site imports it, the `db/` CLI imports it (`island shows import`), and `scripts/generate-podcast-feed.js` builds the feed from it offline.

## Deploy on GitHub Pages

The site is configured for static export and deployment to GitHub Pages.
