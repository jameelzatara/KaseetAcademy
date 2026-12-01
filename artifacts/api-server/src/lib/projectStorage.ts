import { randomUUID } from "node:crypto";

const PREFIX = "/api/graduation-projects/media/";
const idPattern = /^[a-f0-9-]{36}$/;

export function mediaId(path: string): string | null {
  const id = path.startsWith(PREFIX) ? path.slice(PREFIX.length) : "";
  return idPattern.test(id) ? id : null;
}

export async function signProjectObject(id: string, method: "GET" | "HEAD" | "PUT") {
  if (!idPattern.test(id)) throw new Error("Invalid object");
  const dir = process.env.PRIVATE_OBJECT_DIR?.replace(/^\/|\/$/g, "");
  if (!dir) throw new Error("Storage not configured");
  const [bucket, ...parts] = dir.split("/");
  const response = await fetch("http://127.0.0.1:1106/object-storage/signed-object-url", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bucket_name: bucket,
      object_name: [...parts, "graduation-projects", id].join("/"),
      method, expires_at: new Date(Date.now() + 900_000).toISOString(),
    }), signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("Unable to sign storage URL");
  return (await response.json() as { signed_url: string }).signed_url;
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
