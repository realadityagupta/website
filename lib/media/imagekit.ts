import "server-only";
import { createHmac } from "node:crypto";
import { getUploadAuthParams } from "@imagekit/next/server";

type ImageKitEnv = { publicKey: string; privateKey: string; urlEndpoint: string };

/** Returns null when ImageKit isn't configured, so the admin still works without uploads. */
export function imagekitEnv(): ImageKitEnv | null {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim().replace(/\/+$/, "");
  if (!publicKey || !privateKey || !urlEndpoint) return null;
  return { publicKey, privateKey, urlEndpoint };
}

export function requireImagekitEnv(): ImageKitEnv {
  const env = imagekitEnv();
  if (!env) {
    throw new Error(
      "ImageKit is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT (see .env.example).",
    );
  }
  return env;
}

/** Short-lived parameters that let the browser upload one file directly to ImageKit. */
export function createUploadAuth() {
  const { publicKey, privateKey } = requireImagekitEnv();
  const expire = Math.floor(Date.now() / 1000) + 10 * 60;
  return { ...getUploadAuthParams({ publicKey, privateKey, expire }), publicKey };
}

export type ImageKitFile = {
  fileId: string;
  filePath: string;
  url: string;
  fileType: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  isPrivateFile: boolean;
};

/**
 * Reads a file's details from ImageKit with the private key. The browser only
 * sends a file ID, so this is what proves the upload really exists and is
 * the right kind of file, in the right folder, with the right privacy.
 */
export async function getFileDetails(fileId: string): Promise<ImageKitFile | null> {
  const { privateKey } = requireImagekitEnv();
  const response = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}/details`, {
    headers: { Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}` },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`ImageKit file lookup failed with HTTP ${response.status}.`);
  return (await response.json()) as ImageKitFile;
}

/**
 * Signs a URL for a private file. ImageKit checks the signature and expiry, so
 * the link stops working after `expiresInSeconds`. The query string is kept
 * byte-for-byte, because ImageKit signs exactly what it receives.
 */
export function signedUrl(url: string, expiresInSeconds = 30 * 60): string {
  const { privateKey, urlEndpoint } = requireImagekitEnv();
  const expire = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const path = url.startsWith(`${urlEndpoint}/`) ? url.slice(urlEndpoint.length + 1) : url;
  const signature = createHmac("sha1", privateKey).update(`${path}${expire}`).digest("hex");
  return `${url}${url.includes("?") ? "&" : "?"}ik-t=${expire}&ik-s=${signature}`;
}

/**
 * The account ID the ImageKit video player needs. Read from IMAGEKIT_ID, or
 * from the default endpoint, e.g. https://ik.imagekit.io/<id>.
 */
export function imagekitId(): string | null {
  const explicit = process.env.IMAGEKIT_ID?.trim();
  if (explicit) return explicit;
  const env = imagekitEnv();
  if (!env) return null;
  const url = new URL(env.urlEndpoint);
  return url.hostname === "ik.imagekit.io" ? (url.pathname.split("/").filter(Boolean)[0] ?? null) : null;
}

/** A resized version of a public image, using ImageKit's URL transformations. */
export function imageUrl(url: string, width: number): string {
  const resized = new URL(url);
  resized.searchParams.set("tr", `w-${width},q-80`);
  return resized.toString();
}
