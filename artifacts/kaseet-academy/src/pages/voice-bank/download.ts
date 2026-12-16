import { jsonFetch } from "./shared";

let startingUntil = 0;
/** True while a download is starting, so the editor's "unsaved changes" prompt stays quiet. */
export const isStartingDownload = () => Date.now() < startingUntil;

/** Ask the server (staff session required) for a short-lived link, then save the original file. */
export async function downloadSample(sampleId: number): Promise<void> {
  const { url } = await jsonFetch<{ url: string }>(`/api/admin/voices/samples/${sampleId}/download`);
  startingUntil = Date.now() + 3000;
  // Storage answers with "attachment", so the browser saves the file and stays on this page.
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
