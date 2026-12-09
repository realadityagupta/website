import { describe, expect, it } from "vitest";
import { decideLessonAccess, type LessonAccessInput } from "@/modules/access/lesson-access";
import { isFileUrl, stripSignature } from "@/lib/media/file-url";
import { shouldComplete } from "@/modules/learning/completion";
import { nextFreeSlug } from "@/modules/courses/validation";

const base: LessonAccessInput = { isAdmin: false, courseStatus: "PUBLISHED", isFreePreview: false, ownsCourse: false };

describe("decideLessonAccess", () => {
  it.each([
    ["admin sees drafts", { isAdmin: true, courseStatus: "DRAFT" }, true, "admin"],
    ["visitors never see drafts, even previews", { courseStatus: "DRAFT", isFreePreview: true }, false, "unavailable"],
    ["anyone can watch a published free preview", { isFreePreview: true }, true, "preview"],
    ["a paid lesson is locked without ownership", {}, false, "locked"],
    ["an owner can watch a paid lesson", { ownsCourse: true }, true, "owner"],
    ["an archived course stays open to owners", { courseStatus: "ARCHIVED", ownsCourse: true }, true, "owner"],
    ["an archived course is closed to everyone else, previews included", { courseStatus: "ARCHIVED", isFreePreview: true }, false, "unavailable"],
  ] as const)("%s", (_, input, allowed, reason) => {
    expect(decideLessonAccess({ ...base, ...input })).toEqual({ allowed, reason });
  });
});

describe("isFileUrl", () => {
  const endpoint = "https://ik.imagekit.io/demo";
  const file = "/courses/c1/videos/intro_a1.mp4";

  it("accepts the file and the derived resources the player loads", () => {
    expect(isFileUrl(`${endpoint}${file}`, endpoint, file)).toBe(true);
    expect(isFileUrl(`${endpoint}${file}/ik-thumbnail.jpg?tr=so-5`, endpoint, file)).toBe(true);
    expect(isFileUrl(`${endpoint}/tr:w-640${file}`, endpoint, file)).toBe(true);
  });

  it("refuses other files, other folders and other hosts", () => {
    expect(isFileUrl(`${endpoint}/courses/c1/videos/other.mp4`, endpoint, file)).toBe(false);
    expect(isFileUrl(`${endpoint}${file}x`, endpoint, file)).toBe(false);
    expect(isFileUrl(`https://evil.example${file}`, endpoint, file)).toBe(false);
    expect(isFileUrl(`${endpoint}/courses/c1/videos/../videos/intro_a1.mp4`, endpoint, file)).toBe(false);
    expect(isFileUrl("not a url", endpoint, file)).toBe(false);
  });
});

describe("stripSignature", () => {
  it("removes existing ImageKit signatures and keeps other parameters as written", () => {
    expect(stripSignature("https://x/v.mp4/ik-thumbnail.jpg?updatedAt=1&ik-t=2&ik-s=abc")).toBe("https://x/v.mp4/ik-thumbnail.jpg?updatedAt=1");
    expect(stripSignature("https://x/v.mp4?ik-t=2&ik-s=abc")).toBe("https://x/v.mp4");
    expect(stripSignature("https://x/v.mp4?tr=w-300,h-200")).toBe("https://x/v.mp4?tr=w-300,h-200");
  });
});

describe("shouldComplete", () => {
  it("trusts the server's lesson length over anything the browser sends", () => {
    expect(shouldComplete({ positionSeconds: 30, serverDurationSeconds: 600, clientDurationSeconds: 31, ended: true })).toBe(false);
    expect(shouldComplete({ positionSeconds: 540, serverDurationSeconds: 600 })).toBe(true);
  });

  it("falls back to the browser's figures only when the length is unknown", () => {
    expect(shouldComplete({ positionSeconds: 91, serverDurationSeconds: null, clientDurationSeconds: 100 })).toBe(true);
    expect(shouldComplete({ positionSeconds: 40, serverDurationSeconds: null, clientDurationSeconds: 100 })).toBe(false);
    expect(shouldComplete({ positionSeconds: 0, serverDurationSeconds: null, ended: true })).toBe(true);
  });
});

describe("nextFreeSlug", () => {
  it("picks the lowest free suffix", () => {
    expect(nextFreeSlug("intro", [])).toBe("intro");
    expect(nextFreeSlug("intro", ["intro", "intro-2", "intro-4"])).toBe("intro-3");
    expect(nextFreeSlug("", ["lesson"])).toBe("lesson-2");
  });
});

describe("free courses", () => {
  it("open every published lesson, but never a draft's", () => {
    expect(decideLessonAccess({ ...base, isFreeCourse: true })).toEqual({ allowed: true, reason: "free" });
    expect(decideLessonAccess({ ...base, courseStatus: "DRAFT", isFreeCourse: true })).toEqual({ allowed: false, reason: "unavailable" });
  });
});
