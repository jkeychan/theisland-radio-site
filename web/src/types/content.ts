export type Track = {
  artist: string;
  title: string;
  album?: string;
};

export type Playlist = {
  id: string; // ISO date string like 2025-01-10
  title: string;
  archiveUrl?: string; // archive.org recording URL
  // The uploaded recording, recorded once after upload; drives podcast.xml.
  audio?: { file: string; bytes: number; seconds: number };
  tracks: Track[];
};
