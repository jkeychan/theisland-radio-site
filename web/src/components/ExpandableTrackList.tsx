"use client";

import { useState } from "react";
import type { Track } from "@/types/content";
import { TrackList } from "@/components/TrackList";

const PREVIEW_COUNT = 5;

export function ExpandableTrackList({ tracks }: { tracks: Track[] }) {
  const [showAll, setShowAll] = useState(false);
  const visibleTracks = showAll ? tracks : tracks.slice(0, PREVIEW_COUNT);

  return (
    <>
      <TrackList tracks={visibleTracks} />
      {tracks.length > PREVIEW_COUNT && (
        <button
          onClick={() => setShowAll((a) => !a)}
          aria-expanded={showAll}
          className="text-link"
          style={{ marginTop: 16 }}
        >
          {showAll ? "Show fewer tracks" : `Show all ${tracks.length} tracks`}
        </button>
      )}
    </>
  );
}
