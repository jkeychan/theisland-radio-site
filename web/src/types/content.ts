export type Track = {
  artist: string;
  title: string;
  album?: string;
};

export type Playlist = {
  id: string; // ISO date string like 2025-01-10
  title: string;
  description?: string;
  archiveUrl?: string; // archive.org recording URL
  tracks: Track[];
};
