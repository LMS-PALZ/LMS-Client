import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(
  input: Date | string | number,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  const d =
    typeof input === "string" || typeof input === "number"
      ? new Date(input)
      : input;
  return new Intl.DateTimeFormat(undefined, options).format(d);
}

export function formatDateDDMMYYYY(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function googleDriveFileId(url: URL): string | null {
  const fromPath = url.pathname.match(/\/file\/d\/([^/]+)/);
  if (fromPath?.[1]) return fromPath[1];

  if (url.pathname.includes("/folders/")) return null;

  return url.searchParams.get("id");
}

function withAutoplay(embedUrl: string, muted = false): string {
  const url = new URL(embedUrl);
  url.searchParams.set("autoplay", "1");
  url.searchParams.set("playsinline", "1");
  if (muted) url.searchParams.set("mute", "1");
  return url.toString();
}

/** True when the URL is a Google Drive / Docs file link. */
export function isGoogleDriveUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const host = new URL(trimmed).hostname.replace(/^www\./, "");
    return host === "drive.google.com" || host === "docs.google.com";
  } catch {
    return false;
  }
}

/**
 * Drive viewer URL for a full browser tab, where the student's Google sign-in
 * applies. Credentialless iframes never send Google cookies.
 */
export function toGoogleDriveOpenUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const id = googleDriveFileId(parsed);
    return id ? `https://drive.google.com/file/d/${id}/view` : trimmed;
  } catch {
    return trimmed;
  }
}

/** Turns a public video link into an embeddable player URL that starts when it loads. */
export function toVideoEmbedUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id
        ? withAutoplay(`https://www.youtube.com/embed/${id}`, true)
        : trimmed;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/"))
        return withAutoplay(trimmed, true);
      const fromQuery = parsed.searchParams.get("v");
      const fromPath = parsed.pathname.split("/").filter(Boolean).at(-1);
      const id = fromQuery || fromPath;
      return id
        ? withAutoplay(`https://www.youtube.com/embed/${id}`, true)
        : trimmed;
    }

    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (!id) return trimmed;
      const vimeo = new URL(`https://player.vimeo.com/video/${id}`);
      vimeo.searchParams.set("autoplay", "1");
      vimeo.searchParams.set("muted", "1");
      return vimeo.toString();
    }

    if (host === "drive.google.com" || host === "docs.google.com") {
      // No autoplay — mobile browsers block it and Drive then shows a blank
      // frame until the student taps. Let them start playback with a tap.
      const id = googleDriveFileId(parsed);
      return id ? `https://drive.google.com/file/d/${id}/preview` : trimmed;
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, Math.max(0, maxLength - 1))}…`;
}

export function getInitials(firstName?: string, lastName?: string): string {
  const a = firstName?.trim()?.charAt(0) ?? "";
  const b = lastName?.trim()?.charAt(0) ?? "";

  return (a + b).toUpperCase() || "?";
}

/** Placeholder for empty dashboard fields (never show "undefined"). */
export const EMPTY_DISPLAY = "-- -- --";

/**
 * Renders a safe display string for optional dashboard values.
 * Treats null, undefined, empty/whitespace, and the literal "undefined"/"null" as empty.
 */
export function displayValue(
  value: unknown,
  fallback: string = EMPTY_DISPLAY,
): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : fallback;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value !== "string") return fallback;

  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (/^(undefined|null)$/i.test(trimmed)) return fallback;
  return trimmed;
}

/** Join name parts without producing "undefined undefined". */
export function displayName(
  firstName?: string | null,
  lastName?: string | null,
  fallback: string = EMPTY_DISPLAY,
): string {
  const parts = [firstName, lastName]
    .map((part) => displayValue(part, ""))
    .filter(Boolean);
  return parts.length ? parts.join(" ") : fallback;
}

const units = ["B", "KB", "MB", "GB"] as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) {
    n /= 1024;
    u += 1;
  }
  return `${u === 0 ? n : n.toFixed(1)} ${units[u]}`;
}

export * from "./staff-roles";
export * from "./session-action-labels";
export * from "./staff-name";
