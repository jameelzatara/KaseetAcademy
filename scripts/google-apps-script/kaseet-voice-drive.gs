/**
 * Kaseet — "سمّعنا صوتك" recordings → Google Drive (standalone Apps Script, no sheet).
 *
 * The website server (Render) POSTs each new recording here:
 *   { token, fileName, mimeType, audio: <base64> }
 * The file is saved in the evaluations folder and the script answers
 *   { ok: true, fileId, url }
 * which the admin dashboard shows as "افتح في الدرايف". Requests without the right token are rejected.
 *
 * Setup (one time):
 *   1. script.google.com → New project → paste this file → Save (name: "Kaseet voice → Drive").
 *   2. Run "showToken" once (approve the Drive permission) → copy the token from the execution log.
 *   3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → Deploy.
 *   4. In Render, set VOICE_DRIVE_WEBHOOK_URL = the /exec URL and VOICE_DRIVE_WEBHOOK_TOKEN = the token.
 */

var FOLDER_ID = '1vfrSPTk1Qccj8M_yoYditf5QWxZ9xA6U';
var TOKEN_KEY = 'VOICE_DRIVE_TOKEN';
var MAX_BYTES = 12 * 1024 * 1024;
var ALLOWED = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/mpeg'];

function getOrCreateToken_() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty(TOKEN_KEY);
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty(TOKEN_KEY, token);
  }
  return token;
}

/** Run from the editor: prints the token to paste into Render as VOICE_DRIVE_WEBHOOK_TOKEN. */
function showToken() {
  DriveApp.getFolderById(FOLDER_ID); // also triggers the Drive permission prompt
  Logger.log('VOICE_DRIVE_WEBHOOK_TOKEN = ' + getOrCreateToken_());
}

/** Run from the editor to invalidate the old token (then update Render). */
function rotateToken() {
  PropertiesService.getScriptProperties().deleteProperty(TOKEN_KEY);
  showToken();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, service: 'kaseet-voice-drive' });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!body.token || body.token !== getOrCreateToken_()) return json_({ ok: false, error: 'UNAUTHORIZED' });

    var mime = String(body.mimeType || '');
    if (ALLOWED.indexOf(mime) < 0) return json_({ ok: false, error: 'BAD_TYPE' });

    var bytes = Utilities.base64Decode(String(body.audio || ''));
    if (!bytes.length || bytes.length > MAX_BYTES) return json_({ ok: false, error: 'BAD_SIZE' });

    // Keep the name readable but safe for Drive: no slashes/control chars, bounded length.
    var name = String(body.fileName || 'recording').replace(/[\\/\u0000-\u001f]/g, ' ').slice(0, 180);

    var file = DriveApp.getFolderById(FOLDER_ID).createFile(Utilities.newBlob(bytes, mime, name));
    return json_({ ok: true, fileId: file.getId(), url: file.getUrl() });
  } catch (err) {
    return json_({ ok: false, error: 'SERVER', message: String(err && err.message || err) });
  }
}
