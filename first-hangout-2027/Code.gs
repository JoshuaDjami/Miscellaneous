/**
 * The First Hangout 2027: bridge between the Google Sheet and the invitation page.
 *
 * SETUP (once, about 3 minutes):
 * 1. Open the spreadsheet → Extensions → Apps Script.
 * 2. Replace the default Code.gs with this whole file and click Save.
 * 3. Deploy → New deployment → gear icon → "Web app".
 *      Execute as:      Me
 *      Who has access:  Anyone
 *    Deploy, authorize, and copy the "Web app URL" (ends in /exec).
 * 4. Put that URL in CONFIG.SCRIPT_URL in index.html.
 *
 * After editing this file, redeploy with Deploy → Manage deployments → Edit →
 * Version: New version (the URL stays the same).
 *
 * PRIVACY / SECURITY DESIGN (see SECURITY.md):
 * - The public GET returns ONLY name, wish, category, item and portions of guests
 *   who ticked the consent box. Timestamps, private notes to the host and edit
 *   tokens never leave the sheet.
 * - Each browser gets a random edit token. Only the SHA-256 hash is stored, and an
 *   RSVP can only be changed or deleted with the token that created it.
 * - Input is validated, length-limited and protected against spreadsheet formula
 *   injection. A honeypot field and a row cap limit spam.
 * - purgeAfterEvent() deletes all RSVP data. Run it manually or via a time trigger
 *   once the retention period in SECURITY.md has passed.
 */

var RSVP_SHEET = 'RSVP';
var RUNDOWN_SHEET = 'Rundown';
var RSVP_HEADERS = ['Timestamp', 'Nama', 'Mau jadi apa di 2027', 'Kategori', 'Bawa apa', 'Porsi',
                    'Pesan (privat)', 'Persetujuan', 'Token hash (jangan diubah)'];
var COL = { ts: 0, name: 1, wish: 2, category: 3, item: 4, portions: 5, note: 6, consent: 7, token: 8 };
var CATEGORIES = ['Makanan Berat', 'Camilan', 'Dessert', 'Minuman', 'Perlengkapan'];
var MAX_RSVPS = 300;
var DEFAULT_RUNDOWN = [
  ['Mulai', 'Selesai', 'Acara', 'Keterangan'],
  ['16.00', '16.30', 'Datang & peluk-peluk', 'Taruh potluck-mu di meja, tulis label namanya.'],
  ['16.30', '17.30', 'Meja potluck dibuka', ''],
  ['17.30', '18.30', 'RSVP reveal: mau jadi apa di 2027?', ''],
  ['18.30', '19.30', 'Jeopardy: 2026 WAS LAST WEEK!', ''],
  ['20.30', '21.00', 'Beres-beres & bungkus sisa', 'Bawa pulang wadahmu sendiri ya.']
];

function rsvpSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(RSVP_SHEET);
  if (!sh) sh = ss.insertSheet(RSVP_SHEET);
  // Create or extend the header row (older versions had fewer columns).
  var head = sh.getRange(1, 1, 1, RSVP_HEADERS.length).getValues()[0];
  if (head.join('') === '' || head[COL.consent] === '' || head[COL.token] === '') {
    sh.getRange(1, 1, 1, RSVP_HEADERS.length).setValues([RSVP_HEADERS]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function rundownSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(RUNDOWN_SHEET);
  if (!sh) {
    sh = ss.insertSheet(RUNDOWN_SHEET);
    sh.getRange(1, 1, DEFAULT_RUNDOWN.length, DEFAULT_RUNDOWN[0].length).setValues(DEFAULT_RUNDOWN);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Strip control characters, cap length, and block formula injection (=, +, -, @).
function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  s = s.slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function findRow_(sh, name) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var names = sh.getRange(2, COL.name + 1, last - 1, 1).getValues();
  var key = name.toLowerCase();
  for (var i = 0; i < names.length; i++) {
    if (String(names[i][0]).replace(/^'/, '').trim().toLowerCase() === key) return i + 2;
  }
  return -1;
}

// Public data only: never include timestamps, private notes or token hashes.
function readPublic_() {
  var rows = rsvpSheet_().getDataRange().getDisplayValues().slice(1);
  var rsvps = rows
    .filter(function (r) { return r[COL.name] && r[COL.consent] === 'Ya'; })
    .map(function (r) {
      return { name: r[COL.name], wish: r[COL.wish], category: r[COL.category],
               item: r[COL.item], portions: r[COL.portions] };
    });
  var rundownTable = rundownSheet_().getDataRange().getDisplayValues()
    .filter(function (r, i) { return i === 0 || r.join('').trim(); });
  return { ok: true, rsvps: rsvps, rundownTable: rundownTable };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_(readPublic_());
}

function doPost(e) {
  var d;
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'BAD_REQUEST' }); }

  // Honeypot: real people never see or fill this field.
  if (d.website) return json_(readPublic_());

  var name = clean_(d.name, 60);
  var token = String(d.token || '');
  if (!name) return json_({ ok: false, error: 'NAME_REQUIRED' });
  if (!/^[A-Za-z0-9-]{20,64}$/.test(token)) return json_({ ok: false, error: 'BAD_TOKEN' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = rsvpSheet_();
    var row = findRow_(sh, name);
    var tokenHash = hash_(token);
    if (row > 0) {
      var stored = String(sh.getRange(row, COL.token + 1).getValue());
      // Rows without a token (made by older versions) can be claimed once.
      if (stored && stored !== tokenHash) return json_({ ok: false, error: 'NAME_TAKEN' });
    }

    if (d.action === 'delete') {
      if (row > 0) sh.deleteRow(row);
      var del = readPublic_(); del.deleted = row > 0;
      return json_(del);
    }

    if (d.consent !== true) return json_({ ok: false, error: 'CONSENT_REQUIRED' });
    var category = CATEGORIES.indexOf(d.category) >= 0 ? d.category : '';
    var portions = parseInt(d.portions, 10);
    portions = portions >= 1 && portions <= 99 ? String(portions) : '';
    var values = [new Date(), name, clean_(d.wish, 160), category, clean_(d.item, 80),
                  portions, clean_(d.note, 200), 'Ya', tokenHash];

    if (row > 0) {
      sh.getRange(row, 1, 1, values.length).setValues([values]);
    } else {
      if (sh.getLastRow() - 1 >= MAX_RSVPS) return json_({ ok: false, error: 'FULL' });
      sh.appendRow(values);
    }
    var out = readPublic_(); out.updated = row > 0;
    return json_(out);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'SERVER_ERROR' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Deletes every RSVP row (keeps the header). Run it manually from the Apps Script
 * editor, or add a time-driven trigger for the date in SECURITY.md.
 */
function purgeAfterEvent() {
  var sh = rsvpSheet_();
  var last = sh.getLastRow();
  if (last > 1) sh.deleteRows(2, last - 1);
}
