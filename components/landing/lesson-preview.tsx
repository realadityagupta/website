"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { tokens } from "@/components/ui/code-window";
import { Stat } from "@/components/ui/stat";
import { cn } from "@/lib/utils";

/** A run of code text, optionally syntax-coloured. */
export type Segment = { t: string; k?: keyof typeof tokens };
type Line = Segment[];

const CHAR_MS = 17; // per typed character
const LINE_PAUSE_MS = 150; // after each line, like reaching for Enter
const COUNT_MS = 1100; // the progress readout counting up

const lineText = (line: Line) => line.map((segment) => segment.t).join("");
/** Leading spaces appear at once, as an editor's auto-indent would. */
const indentOf = (line: Line) => lineText(line).match(/^ */)?.[0].length ?? 0;

/**
 * "Inside a Lesson": the code types itself out once it scrolls into view,
 * with a blinking cursor, then the progress readout counts up. A Replay
 * button runs it again. Screen readers get the full code at once; reduced-
 * motion visitors and no-JS visitors see it finished. The card's height is
 * reserved from the start (an invisible copy of the full code), so nothing shifts.
 */
export function LessonPreview({
  filename,
  meta,
  lines,
  highlight = [],
  progress,
}: {
  filename: string;
  meta: string;
  lines: Line[];
  highlight?: number[];
  progress: number;
}) {
  const lengths = useMemo(() => lines.map((line) => lineText(line).length), [lines]);
  const total = useMemo(() => lengths.reduce((sum, length) => sum + length, 0), [lengths]);
  // Where each line starts in the typed character count.
  const starts = useMemo(() => lengths.map((_, i) => lengths.slice(0, i).reduce((sum, length) => sum + length, 0)), [lengths]);
  const [typed, setTyped] = useState(0);
  const [shown, setShown] = useState(0); // the progress readout
  const [started, setStarted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef(0);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
  };

  const countUp = useCallback(() => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      setShown(Math.round(progress * (1 - (1 - t) ** 3)));
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [progress]);

  const play = useCallback(() => {
    stop();
    setStarted(true);
    setShown(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(total);
      setShown(progress);
      return;
    }
    // Walk the lines: skip indentation instantly, type the rest, pause at each end.
    let line = 0;
    let col = 0;
    let done = 0;
    setTyped(0);
    const tick = () => {
      if (line >= lines.length) {
        countUp();
        return;
      }
      if (col === 0) {
        const indent = indentOf(lines[line]);
        col = indent;
        done += indent;
      }
      if (col < lengths[line]) {
        col += 1;
        done += 1;
        setTyped(done);
        timer.current = setTimeout(tick, CHAR_MS);
      } else {
        line += 1;
        col = 0;
        setTyped(done);
        timer.current = setTimeout(tick, LINE_PAUSE_MS);
      }
    };
    timer.current = setTimeout(tick, 300);
  }, [countUp, lengths, lines, progress, total]);

  // Start the first time the card is mostly on screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.45 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [play]);

  const finished = typed >= total;
  // Which line the cursor is on, and how much of each line is visible.
  const visible = lengths.map((length, i) => Math.max(0, Math.min(length, typed - starts[i])));
  const cursorLine = finished ? lines.length - 1 : Math.max(0, visible.findIndex((count, i) => count < lengths[i]));

  const renderLine = (line: Line, count: number, withCursor: boolean) => {
    let left = count;
    return (
      <>
        {line.map((segment, index) => {
          if (left <= 0) return null;
          const text = segment.t.slice(0, left);
          left -= segment.t.length;
          return (
            <span key={index} className={segment.k ? tokens[segment.k] : undefined}>
              {text}
            </span>
          );
        })}
        {withCursor && <span aria-hidden="true" className="ml-px inline-block h-[1.15em] w-[2px] translate-y-[0.2em] animate-caret bg-signal" />}
      </>
    );
  };

  return (
    <div ref={rootRef} className="relative">
      <figure className="overflow-hidden rounded-[10px] border border-input bg-code-bg text-code-text shadow-[0_40px_80px_-30px_rgb(0_0_0/0.75)]">
        <figcaption className="flex items-center justify-between border-b border-border px-4 py-3 font-mono text-micro">
          <span>{filename}</span>
          <span className="flex items-center gap-3 text-code-comment">
            {meta}
            {finished && started && (
              <button
                type="button"
                onClick={play}
                className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-code-text transition-colors hover:border-signal hover:text-foreground"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 fill-none stroke-current stroke-[1.5]">
                  <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.5h2.5" />
                </svg>
                Replay
              </button>
            )}
          </span>
        </figcaption>

        {/* The full code, for screen readers (always) and for sizing the card. */}
        <pre className="relative overflow-x-auto py-3 font-mono text-[0.8125rem] leading-[1.7]">
          <code className="block w-max min-w-full">
            <span className="sr-only">{lines.map(lineText).join("\n")}</span>
            {lines.map((line, i) => {
              const reached = visible[i] > 0 || i <= cursorLine;
              const complete = started && visible[i] >= lengths[i];
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className={cn(
                    "relative flex pr-5 transition-[background-color,box-shadow] duration-700",
                    highlight.includes(i + 1) && complete && "bg-code-highlight shadow-[inset_2px_0_0_var(--signal)]",
                  )}
                >
                  <span
                    className={cn(
                      "w-10 shrink-0 pr-3 text-right text-code-comment select-none transition-opacity duration-300",
                      // With JavaScript, wait for the typing; without it, show everything.
                      started ? !reached && "opacity-0" : "[[data-js]_&]:opacity-0",
                    )}
                  >
                    {i + 1}
                  </span>
                  {/* Invisible full line keeps the width and height; the typed text sits on top. */}
                  <span className="relative whitespace-pre">
                    <span className={cn(started ? "invisible" : "[[data-js]_&]:invisible")}>{renderLine(line, lengths[i], false)}</span>
                    {started && (
                      <span className="absolute inset-0">{renderLine(line, visible[i], i === cursorLine)}</span>
                    )}
                  </span>
                </span>
              );
            })}
          </code>
        </pre>
      </figure>

      <Stat
        label="Course Progress"
        value={`${started ? shown : progress}%`}
        className="mt-4 sm:absolute sm:right-0 sm:-bottom-14 sm:mt-0 sm:w-52 lg:-right-20"
      >
        Example of the progress you see as you work through a course.
      </Stat>
    </div>
  );
}
