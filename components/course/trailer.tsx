"use client";

import { useState } from "react";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { LessonVideo } from "@/components/course/lesson-video";

/**
 * The course page's preview video, loaded only when asked for. Until then it's
 * just the thumbnail and a play button, so a visit doesn't download the player
 * or request any signed URLs.
 */
export function Trailer({
  lessonId,
  src,
  title,
  imagekitId,
  thumbnailUrl,
  glyph,
}: {
  lessonId: string;
  src: string;
  title: string;
  imagekitId: string;
  thumbnailUrl?: string;
  glyph: string;
}) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return <LessonVideo lessonId={lessonId} src={src} title={title} imagekitId={imagekitId} trackProgress={false} autoPlay />;
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} className="group relative block w-full" aria-label={`Play free preview: ${title}`}>
      <CourseThumb course={{ thumbnailUrl, glyph }} lit="left" />
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/30">
        <span className="grid size-16 place-items-center rounded-full bg-mint-50 text-mint-900 shadow-lg transition-transform group-hover:scale-105">
          <svg viewBox="0 0 16 16" className="ml-1 size-6 fill-current">
            <path d="M4 2.5v11l9-5.5z" />
          </svg>
        </span>
      </span>
      <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-micro text-white">Free preview</span>
    </button>
  );
}
