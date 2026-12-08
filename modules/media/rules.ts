/** Shared by the browser uploader (early feedback) and the server (enforcement). */
export const MEDIA_RULES = {
  courseThumbnail: {
    kind: "IMAGE" as const,
    isPrivate: false,
    folder: "images",
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    maxBytes: 10 * 1024 * 1024,
    hint: "JPG, PNG, WebP or AVIF, up to 10 MB. 16:9 works best.",
  },
  lessonVideo: {
    kind: "VIDEO" as const,
    // Plan.md: lesson videos are always private and played through signed URLs.
    isPrivate: true,
    folder: "videos",
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
    // Your ImageKit plan may set a lower limit. ImageKit's own error is shown if so.
    maxBytes: 2 * 1024 * 1024 * 1024,
    hint: "MP4, WebM or MOV, up to 2 GB. Stored as a private file.",
  },
};

export type MediaKind = keyof typeof MEDIA_RULES;

export function mediaFolder(courseId: string, kind: MediaKind): string {
  return `/courses/${courseId}/${MEDIA_RULES[kind].folder}`;
}
