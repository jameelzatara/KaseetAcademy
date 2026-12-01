import { jsonFetch } from "./shared";

export const AUDIO_MAX = 100 * 1024 * 1024;
export const IMAGE_MAX = 10 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Upload to object storage via signed URL, then ask the server to verify media. */
export async function uploadMedia(
  file: File,
  kind: "audio" | "cover",
  onProgress: (pct: number) => void,
): Promise<{ objectPath: string; duration: number | null }> {
  const { uploadUrl, objectPath } = await jsonFetch<{ uploadUrl: string; objectPath: string }>("/api/admin/voices/upload-url", {
    method: "POST",
    body: JSON.stringify({ name: file.name, contentType: file.type, size: file.size }),
  });
  await new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", uploadUrl);
    x.setRequestHeader("Content-Type", file.type);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error("فشل رفع الملف (" + x.status + ").")));
    x.onerror = () => reject(new Error("انقطع الاتصال أثناء الرفع."));
    x.send(file);
  });
  const meta = await jsonFetch<{ duration: number | null }>("/api/admin/voices/media-metadata", {
    method: "POST",
    body: JSON.stringify({ objectPath, kind }),
  });
  return { objectPath, duration: meta.duration ?? null };
}
