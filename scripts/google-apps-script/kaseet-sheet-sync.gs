/**
 * Kaseet — Google Sheet sync receiver (Apps Script, bound to the "kaseet-orders" sheet).
 *
 * The website (Render) POSTs {token, tabs:[{title, rows}]} every 15 minutes.
 * Each listed tab is created if missing, cleared, and rewritten from row 1.
 * Requests without the right token are rejected.
 *
 * Setup (one time):
 *   1. Extensions → Apps Script → paste this file → Save.
 *   2. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → Deploy.
 *   3. Reload the sheet → menu "Kaseet sync" → "Show sync token".
 *      Paste that token into Render as SHEETS_WEBHOOK_TOKEN, and the /exec URL as SHEETS_WEBHOOK_URL.
 */

var TOKEN_KEY = 'SYNC_TOKEN';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Kaseet sync')
    .addItem('Show sync token', 'showSyncToken')
    .addItem('Make a new sync token', 'rotateSyncToken')
    .addToUi();
}

function getOrCreateToken_() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty(TOKEN_KEY);
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty(TOKEN_KEY, token);
  }
  return token;
}

function showSyncToken() {
  SpreadsheetApp.getUi().alert(
    'Kaseet sync token',
    'Copy this into Render as SHEETS_WEBHOOK_TOKEN:\n\n' + getOrCreateToken_(),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function rotateSyncToken() {
  PropertiesService.getScriptProperties().deleteProperty(TOKEN_KEY);
  showSyncToken();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, service: 'kaseet-sheet-sync' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var expected = PropertiesService.getScriptProperties().getProperty(TOKEN_KEY);
    if (!expected || body.token !== expected) {
      return json_({ ok: false, error: 'unauthorized' });
    }
    if (!Array.isArray(body.tabs)) {
      return json_({ ok: false, error: 'tabs missing' });
    }

    lock.waitLock(30000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var written = [];
    body.tabs.forEach(function (tab) {
      var title = String(tab.title || '').trim();
      var rows = Array.isArray(tab.rows) ? tab.rows : [];
      if (!title) return;
      var sheet = ss.getSheetByName(title) || ss.insertSheet(title);
      sheet.clearContents();
      if (rows.length === 0) { written.push({ title: title, rows: 0 }); return; }

      // setValues needs a rectangle: pad every row to the widest one.
      var width = rows.reduce(function (w, r) { return Math.max(w, (r || []).length); }, 1);
      var grid = rows.map(function (r) {
        var out = (r || []).map(function (v) { return v == null ? '' : String(v); });
        while (out.length < width) out.push('');
        return out;
      });
      sheet.getRange(1, 1, grid.length, width).setValues(grid);
      written.push({ title: title, rows: grid.length });
    });
    SpreadsheetApp.flush();
    return json_({ ok: true, written: written });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
