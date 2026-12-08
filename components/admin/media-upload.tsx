"use client";

import {
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitServerError,
  ImageKitUploadNetworkError,
  upload,
} from "@imagekit/next";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { attachUpload, detachMedia, type MediaTarget } from "@/modules/media/actions";
import { MEDIA_RULES, mediaFolder } from "@/modules/media/rules";
import { cn } from "@/lib/utils";

type Status = { state: "idle" } | { state: "uploading"; progress: number } | { state: "saving" } | { state: "error"; message: string };

const megabytes = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`;

const KEY_PROBLEM =
  "ImageKit rejected the upload. Check that IMAGEKIT_PRIVATE_KEY and IMAGEKIT_PUBLIC_KEY are from the same ImageKit account, then restart the server.";

/** Turns SDK and network failures into something an admin can act on. */
function describeUploadError(error: unknown): string {
  if (error instanceof ImageKitUploadNetworkError) return "The connection to ImageKit dropped. Check your network and try again.";
  if (error instanceof ImageKitInvalidRequestError || error instanceof ImageKitServerError) {
    // ImageKit answers a bad signature with 403 and sometimes an empty body.
    return error.message && !/JSON/i.test(error.message) ? `ImageKit: ${error.message}` : KEY_PROBLEM;
  }
  // An empty 403 body surfaces as a JSON parse error.
  if (error instanceof SyntaxError) return KEY_PROBLEM;
  if (error instanceof Error && error.message) return error.message;
  return "The upload failed. Please try again.";
}

/** Asks our server to sign one upload. Never assumes the reply is JSON. */
async function requestUploadAuth() {
  const response = await fetch("/api/admin/uploads/auth", { method: "POST" });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.signature) {
    throw new Error(body?.error ?? `Couldn't authorise the upload (HTTP ${response.status}). Reload the page and try again.`);
  }
  return body as { token: string; expire: number; signature: string; publicKey: string };
}

/** Reads a video's length in the browser, so it's known before ImageKit finishes processing. */
function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? Math.round(video.duration) : undefined);
    video.onerror = () => done(undefined);
    setTimeout(() => done(undefined), 8000);
    video.src = url;
  });
}

/**
 * Uploads straight from the browser to ImageKit with a server-issued signature,
 * shows progress, then asks the server to verify and attach the file.
 */
export function MediaUpload({
  target,
  previewUrl,
  enabled,
}: {
  target: MediaTarget;
  previewUrl: string | null;
  enabled: boolean;
}) {
  const rules = MEDIA_RULES[target.kind];
  const isVideo = target.kind === "lessonVideo";
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [dragging, setDragging] = useState(false);
  const [removing, startRemove] = useTransition();
  const busy = status.state === "uploading" || status.state === "saving";

  async function handleFile(file: File) {
    if (!rules.mimeTypes.includes(file.type)) {
      setStatus({ state: "error", message: `That file type isn't supported. ${rules.hint}` });
      return;
    }
    if (file.size > rules.maxBytes) {
      setStatus({ state: "error", message: `That file is over ${megabytes(rules.maxBytes)}.` });
      return;
    }

    setStatus({ state: "uploading", progress: 0 });
    const durationSeconds = isVideo ? await readDuration(file) : undefined;
    try {
      const auth = await requestUploadAuth();

      abortRef.current = new AbortController();
      const result = await upload({
        file,
        fileName: file.name,
        folder: mediaFolder(target.courseId, target.kind),
        isPrivateFile: rules.isPrivate,
        useUniqueFileName: true,
        token: auth.token,
        expire: auth.expire,
        signature: auth.signature,
        publicKey: auth.publicKey,
        abortSignal: abortRef.current.signal,
        onProgress: (event) => {
          if (event.lengthComputable) setStatus({ state: "uploading", progress: event.loaded / event.total });
        },
      });
      if (!result.fileId) throw new Error("ImageKit didn't return a file ID.");

      setStatus({ state: "saving" });
      const attached = await attachUpload({ fileId: result.fileId, target, durationSeconds });
      if (!attached.ok) throw new Error(attached.error);
      setStatus({ state: "idle" });
    } catch (error) {
      setStatus(
        error instanceof ImageKitAbortError ? { state: "idle" } : { state: "error", message: describeUploadError(error) },
      );
    } finally {
      abortRef.current = null;
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const remove = () => {
    if (confirm(isVideo ? "Remove this video from the lesson?" : "Remove this thumbnail?")) {
      startRemove(async () => {
        const result = await detachMedia(target);
        if (!result.ok) setStatus({ state: "error", message: result.error });
      });
    }
  };

  if (!enabled) {
    return (
      <div className="rounded-table border border-dashed border-input p-6 text-center text-caption text-muted-foreground">
        Uploads are off until the ImageKit keys are added to <code className="font-mono">.env.local</code>.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {previewUrl && (
        <div className="overflow-hidden rounded-table border border-border bg-black">
          {isVideo ? (
            // Signed, short-lived URL for a private file.
            <video src={previewUrl} controls preload="metadata" className="aspect-video w-full" />
          ) : (
            <Image src={previewUrl} alt="Current thumbnail" width={960} height={540} unoptimized className="aspect-video w-full object-cover" />
          )}
        </div>
      )}

      <label
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !busy) handleFile(file);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-table border border-dashed px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
          dragging ? "border-signal bg-signal/10" : "border-input hover:border-line hover:bg-glass",
          busy && "pointer-events-none opacity-70",
        )}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[1.25] text-muted-foreground">
          <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
        </svg>
        <span className="text-caption font-medium">
          {previewUrl ? "Replace" : "Upload"} {isVideo ? "video" : "thumbnail"}
        </span>
        <span className="text-micro text-muted-foreground">Drop a file here or click to choose. {rules.hint}</span>
        <input
          ref={inputRef}
          type="file"
          accept={rules.mimeTypes.join(",")}
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </label>

      {status.state === "uploading" && (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-micro text-muted-foreground">
            <span>Uploading… {Math.round(status.progress * 100)}%</span>
            <button type="button" onClick={() => abortRef.current?.abort()} className="underline underline-offset-2 hover:text-foreground">
              Cancel
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-signal transition-[width] duration-200" style={{ width: `${status.progress * 100}%` }} />
          </div>
        </div>
      )}
      {status.state === "saving" && (
        <p role="status" className="text-micro text-muted-foreground">
          Verifying with ImageKit…
        </p>
      )}
      {status.state === "error" && (
        <p role="alert" className="text-caption text-destructive">
          {status.message}
        </p>
      )}
      {previewUrl && !busy && (
        <Button variant="link" size="sm" onClick={remove} disabled={removing} className="text-muted-foreground">
          {removing ? "Removing…" : `Remove ${isVideo ? "video" : "thumbnail"}`}
        </Button>
      )}
    </div>
  );
}
