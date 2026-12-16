import { randomUUID } from "node:crypto";
import { S3Client, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const PREFIX = "/api/graduation-projects/media/";
const idPattern = /^[a-f0-9-]{36}$/;

export function mediaId(path: string): string | null {
  const id = path.startsWith(PREFIX) ? path.slice(PREFIX.length) : "";
  return idPattern.test(id) ? id : null;
}

/**
 * S3-compatible object storage (Cloudflare R2 in production).
 *   S3_ENDPOINT          e.g. https://<account-id>.r2.cloudflarestorage.com
 *   S3_BUCKET            bucket name
 *   S3_ACCESS_KEY_ID     access key
 *   S3_SECRET_ACCESS_KEY secret key
 *   S3_REGION            optional, defaults to "auto" (correct for R2)
 */
let client: S3Client | null = null;
export function storage(): { s3: S3Client; bucket: string } {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
    throw new Error("Storage not configured");
  }
  client ??= new S3Client({
    endpoint: S3_ENDPOINT,
    region: process.env.S3_REGION || "auto",
    credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
    // R2 rejects the optional CRC checksums newer SDKs add to presigned PUTs.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { s3: client, bucket: S3_BUCKET };
}

/** Object key for a media id — same "graduation-projects/<id>" layout used on Replit. */
export const projectObjectKey = (id: string) => `graduation-projects/${id}`;

export async function signProjectObject(id: string, method: "GET" | "HEAD" | "PUT") {
  if (!idPattern.test(id)) throw new Error("Invalid object");
  const { s3, bucket } = storage();
  const input = { Bucket: bucket, Key: projectObjectKey(id) };
  const command = method === "PUT" ? new PutObjectCommand(input)
    : method === "HEAD" ? new HeadObjectCommand(input)
    : new GetObjectCommand(input);
  return getSignedUrl(s3, command, { expiresIn: 900 });
}

/** Short-lived GET link that makes the browser save the file under `filename`. */
export async function signProjectDownload(id: string, filename: string) {
  if (!idPattern.test(id)) throw new Error("Invalid object");
  const { s3, bucket } = storage();
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const fallback = `kaseet.${filename.split(".").pop()!.replace(/[^a-z0-9]/gi, "")}`;
  return getSignedUrl(s3, new GetObjectCommand({
    Bucket: bucket, Key: projectObjectKey(id),
    ResponseContentDisposition: `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`,
  }), { expiresIn: 900 });
}

/**
 * Cache-friendly GET link for public media (images, audio, video).
 *
 * A normal presigned URL changes on every request (the signature includes the
 * signing time), so browsers can never reuse a downloaded file and every page
 * view re-downloads every image. Here the signing time is rounded down to a
 * 6-hour window, so the same object gets the *same* URL for 6 hours and the
 * browser cache works. The link stays valid for 7 days from the window start
 * (the SigV4 maximum), so a cached redirect never points at an expired URL.
 */
const PUBLIC_URL_WINDOW_MS = 6 * 60 * 60 * 1000;
const PUBLIC_URL_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function signPublicProjectObject(id: string, now: number = Date.now()) {
  if (!idPattern.test(id)) throw new Error("Invalid object");
  const { s3, bucket } = storage();
  const signingDate = new Date(Math.floor(now / PUBLIC_URL_WINDOW_MS) * PUBLIC_URL_WINDOW_MS);
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: projectObjectKey(id) }), {
    expiresIn: PUBLIC_URL_TTL_SECONDS,
    signingDate,
  });
}

export async function createProjectUpload() {
  const id = randomUUID();
  return { uploadUrl: await signProjectObject(id, "PUT"), objectPath: PREFIX + id };
}

export function validMedia(type: string, size: number, audio: boolean) {
  return size > 0 && size <= (audio ? 100 : 10) * 1024 * 1024 &&
    (audio ? /^audio\/[a-z0-9.+-]+$/i.test(type) : ["image/jpeg", "image/png", "image/webp"].includes(type));
}

export async function verifyProjectMedia(path: string, audio: boolean) {
  const id = mediaId(path);
  if (!id) return false;
  const response = await fetch(await signProjectObject(id, "HEAD"), { method: "HEAD", signal: AbortSignal.timeout(15_000) });
  return response.ok && validMedia(
    response.headers.get("content-type")?.split(";")[0] ?? "",
    Number(response.headers.get("content-length")), audio,
  );
}
