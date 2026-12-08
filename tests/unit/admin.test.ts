import { describe, expect, it } from "vitest";
import { isAdmin, isAdminEmail } from "@/lib/auth/admin-access";
import { courseSchema, formatPrice, slugify } from "@/modules/courses/validation";
import { MEDIA_RULES, mediaFolder } from "@/modules/media/rules";

const user = { id: "u1", name: "Ada", email: "ada@example.com", image: null, emailVerified: true };

describe("admin access", () => {
  it("matches listed emails regardless of case and spacing", () => {
    expect(isAdminEmail("Ada@Example.com", " ada@example.com , ops@example.com")).toBe(true);
    expect(isAdminEmail("eve@example.com", "ada@example.com")).toBe(false);
    expect(isAdminEmail("ada@example.com", "")).toBe(false);
  });

  it("refuses an unverified email even when it is listed", () => {
    process.env.ADMIN_EMAILS = "ada@example.com";
    expect(isAdmin(user)).toBe(true);
    expect(isAdmin({ ...user, emailVerified: false })).toBe(false);
  });
});

describe("course input", () => {
  const valid = { title: "Systems Programming in Rust", slug: "", outcome: "", description: "", topic: "", level: "INTERMEDIATE", price: "25" };

  it("derives the slug from the title and stores price in cents", () => {
    const result = courseSchema.parse(valid);
    expect(result.slug).toBe("systems-programming-in-rust");
    expect(result.priceCents).toBe(2500);
  });

  it("rejects bad slugs and negative prices with field messages", () => {
    const result = courseSchema.safeParse({ ...valid, slug: "Bad Slug!", price: "-1" });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["slug", "price"]));
  });

  it("slugifies accents and punctuation", () => {
    expect(slugify("Café: TypeScript, From the Type System Up!")).toBe("cafe-typescript-from-the-type-system-up");
  });

  it("formats prices for display", () => {
    expect(formatPrice(0)).toBe("Free");
    expect(formatPrice(2500)).toBe("$25");
    expect(formatPrice(1999)).toBe("$19.99");
  });
});

describe("media rules", () => {
  it("keeps lesson videos private and thumbnails public", () => {
    expect(MEDIA_RULES.lessonVideo.isPrivate).toBe(true);
    expect(MEDIA_RULES.courseThumbnail.isPrivate).toBe(false);
  });

  it("scopes uploads to the course's folder", () => {
    expect(mediaFolder("c1", "lessonVideo")).toBe("/courses/c1/videos");
  });
});
