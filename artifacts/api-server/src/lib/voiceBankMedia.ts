import { parseWebStream } from "music-metadata";
import { mediaId, signProjectObject, validMedia } from "./projectStorage";

const cache = new Map<string, { duration: number | null; until: number }>();
/** Read actual media bytes from our own storage, never a client-supplied external URL. */
export async function voiceMediaMetadata(objectPath: string, kind: "audio" | "cover") {
  const id = mediaId(objectPath);
  if (!id) throw new Error("مسار الملف غير صالح");
  const key = `${kind}:${id}`;
  const cached = cache.get(key);
  if (cached && cached.until > Date.now()) return { duration: cached.duration };
  const head = await fetch(await signProjectObject(id, "HEAD"), {
    method: "HEAD", signal: AbortSignal.timeout(15000),
  });
  const mimeType = head.headers.get("content-type")?.split(";")[0] ?? "";
  const size = Number(head.headers.get("content-length"));
  if (!head.ok || !validMedia(mimeType, size, kind === "audio")) throw new Error("الملف غير مكتمل أو صيغته أو حجمه غير مسموح");
  let duration: number | null = null;
  const response = await fetch(await signProjectObject(id, "GET"), { signal: AbortSignal.timeout(120000) });
  if (!response.ok || !response.body) throw new Error("تعذّر قراءة الملف من التخزين");
  if (kind === "audio") {
    const metadata = await parseWebStream(response.body, { mimeType, size }, { duration: true });
    duration = metadata.format.duration ?? null;
    if (duration === null || !Number.isFinite(duration) || duration <= 0 || duration > 86400) {
      throw new Error("تعذّر قراءة مدة الصوت الحقيقية؛ ارفع ملفاً صوتياً صالحاً");
    }
  } else {
    const reader = response.body.getReader();
    const { value } = await reader.read();
    await reader.cancel();
    const b = Buffer.from(value ?? []);
    const valid = mimeType === "image/png" ? b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      : mimeType === "image/jpeg" ? b[0] === 255 && b[1] === 216 && b[2] === 255
      : b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP";
    if (!valid) throw new Error("محتوى الصورة لا يطابق صيغة الملف");
  }
  if (cache.size >= 500) cache.clear();
  cache.set(key, { duration, until: Date.now() + 300000 });
  return { duration };
}
