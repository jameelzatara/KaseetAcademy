import { mediaId, signProjectDownload, signProjectObject, validMedia } from "./projectStorage";

const EXTENSIONS: Record<string, string> = {
  mpeg: "mp3", mp3: "mp3", "x-mp3": "mp3", wav: "wav", "x-wav": "wav", wave: "wav", "vnd.wave": "wav",
  mp4: "m4a", "x-m4a": "m4a", m4a: "m4a", aac: "aac", ogg: "ogg", opus: "opus", webm: "webm",
  flac: "flac", "x-flac": "flac", aiff: "aiff", "x-aiff": "aiff",
};

export const audioExtension = (mimeType: string) => {
  const subtype = mimeType.toLowerCase().replace(/^audio\//, "");
  return EXTENSIONS[subtype] ?? (subtype.replace(/^x-/, "").replace(/[^a-z0-9]/g, "") || "audio");
};

/** "Student - recording title - 2026-12-16.mp3", without characters Windows/macOS reject. */
export function downloadFilename(p: { name: string; title: string; added: Date | string; mimeType: string }) {
  const clean = (value: string) => Array.from(
    value.replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim(),
  ).slice(0, 60).join("").trim();
  const date = new Date(p.added);
  const day = Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
  return `${[clean(p.name), clean(p.title), day].filter(Boolean).join(" - ") || "kaseet"}.${audioExtension(p.mimeType)}`;
}

/** Short-lived link to the original file; null when the file is missing from storage. */
export async function voiceDownload(sample: { name: string; title: string; added: Date | string; audioUrl: string }) {
  const id = mediaId(sample.audioUrl);
  if (!id) return null;
  const head = await fetch(await signProjectObject(id, "HEAD"), { method: "HEAD", signal: AbortSignal.timeout(15_000) });
  if (head.status === 404) return null;
  const mimeType = head.headers.get("content-type")?.split(";")[0] ?? "";
  if (!head.ok || !validMedia(mimeType, Number(head.headers.get("content-length")), true)) {
    throw new Error(`Unexpected storage response ${head.status}`);
  }
  const filename = downloadFilename({ ...sample, mimeType });
  return { url: await signProjectDownload(id, filename), filename };
}
