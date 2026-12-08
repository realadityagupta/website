"use client";

import "@imagekit/video-player/styles.css";
import "./lesson-video.css";
import type { Player } from "@imagekit/video-player";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const SAVE_EVERY_SECONDS = 15;
const COMPLETE_AT = 0.9;
const SETTLE_MS = 2500;
const MAX_SETUP_MS = 60_000;

/**
 * Removes a player without racing its plugin. ImageKit's player finishes
 * setting up asynchronously (signing the source, seek thumbnails, the loading
 * UI) and touches the player when that work lands. Disposing before then
 * throws "Cannot read properties of null". This happens when Next.js hides a
 * page during navigation. So the player stops and leaves the page at once,
 * and is disposed only after its setup has finished, or at the latest after
 * MAX_SETUP_MS.
 */
function retire(player: Player, settled: boolean) {
  player.pause();
  player.muted(true);
  player.el()?.remove();

  let done = false;
  const dispose = () => {
    if (done) return;
    done = true;
    try {
      if (!player.isDisposed()) player.dispose();
    } catch {
      // Already torn down by the plugin.
    }
  };
  if (settled) return dispose();
  player.one(["loadedmetadata", "error"], () => setTimeout(dispose, SETTLE_MS));
  setTimeout(dispose, MAX_SETUP_MS);
}

/**
 * ImageKit's video player (Video.js underneath) for one lesson.
 * - Private videos: every resource the player loads is signed by our server,
 *   which checks the viewer's access and that the URL is this lesson's file.
 * - Progress: saved every 15 s, on pause, at the end and when the page is
 *   hidden, so a learner resumes where they stopped on any device.
 */
export function LessonVideo({
  lessonId,
  src,
  title,
  imagekitId,
  startAt = 0,
  completed = false,
  trackProgress,
  autoPlay = false,
}: {
  lessonId: string;
  src: string;
  title: string;
  imagekitId: string;
  startAt?: number;
  completed?: boolean;
  trackProgress: boolean;
  /** Start playing at once. Use only after a click, e.g. the course trailer. */
  autoPlay?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  // Read in callbacks without re-creating the player.
  const latest = useRef({ startAt, completed, trackProgress, router });
  useEffect(() => {
    latest.current = { startAt, completed, trackProgress, router };
  });
  // The last position this component saved. It survives Next.js hiding and
  // re-showing the page, when the server's startAt prop would be out of date.
  const resumeRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let player: Player | null = null;
    let disposed = false;
    let lastSaved = resumeRef.current ?? latest.current.startAt;
    let completeSent = latest.current.completed;
    let completing = false;
    let settled = false;

    const save = (options: { ended?: boolean; keepalive?: boolean } = {}) => {
      if (!player || !latest.current.trackProgress) return;
      const position = player.currentTime() ?? 0;
      const duration = player.duration();
      if (!Number.isFinite(position)) return;
      lastSaved = position;
      resumeRef.current = position;
      fetch("/api/progress", {
        method: "POST",
        keepalive: options.keepalive,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          positionSeconds: position,
          durationSeconds: duration && Number.isFinite(duration) ? duration : undefined,
          ended: options.ended,
        }),
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((result: { completed?: boolean } | null) => {
          completing = false;
          // First completion: refresh so the sidebar checkmarks and progress bar update.
          if (result?.completed && !completeSent) {
            completeSent = true;
            latest.current.router.refresh();
          }
        })
        .catch(() => {
          completing = false;
        });
    };

    const onHidden = () => {
      if (document.visibilityState === "hidden") save({ keepalive: true });
    };

    (async () => {
      const { videoPlayer } = await import("@imagekit/video-player");
      if (disposed) return;
      const element = document.createElement("video");
      element.className = "video-js";
      element.setAttribute("playsinline", "");
      container.appendChild(element);

      player = videoPlayer(
        element,
        {
          imagekitId,
          seekThumbnails: true,
          hideContextMenu: true,
          signerFn: async (url: string) => {
            const response = await fetch("/api/media/sign", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lessonId, url }),
            });
            const body = await response.text();
            if (!response.ok) throw new Error(body || "This video couldn't be authorised.");
            return body;
          },
        },
        { controls: true, fluid: true, preload: "metadata", autoplay: autoPlay, playbackRates: [0.75, 1, 1.25, 1.5, 2] },
      );
      player.src({ src, info: { title, description: "" } });

      // The plugin finishes its setup (seek thumbnails, loading UI) shortly after metadata.
      player.one("loadedmetadata", () => setTimeout(() => (settled = true), SETTLE_MS));

      // Resume, unless the saved spot is right at the start or the end.
      player.one("loadedmetadata", () => {
        const duration = player?.duration() ?? 0;
        const resumeAt = resumeRef.current ?? latest.current.startAt;
        if (resumeAt > 5 && (!duration || resumeAt < duration - 10)) player?.currentTime(resumeAt);
      });
      player.on("timeupdate", () => {
        const position = player?.currentTime() ?? 0;
        const duration = player?.duration() ?? 0;
        if (Math.abs(position - lastSaved) >= SAVE_EVERY_SECONDS) save();
        else if (!completeSent && !completing && duration > 0 && position / duration >= COMPLETE_AT) {
          completing = true;
          save();
        }
      });
      player.on("pause", () => save());
      player.on("ended", () => save({ ended: true }));
      document.addEventListener("visibilitychange", onHidden);
    })();

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onHidden);
      if (player) {
        save({ keepalive: true });
        retire(player, settled);
      }
      container.replaceChildren();
    };
  }, [lessonId, src, title, imagekitId, autoPlay]);

  return <div ref={containerRef} className="lesson-video overflow-hidden rounded-table bg-black" />;
}
