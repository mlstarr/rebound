/**
 * Rebound trivia: shared leaderboard. Stores scores in a Google Sheet.
 *
 * Set up once:
 * 1. Make a new Google Sheet, then open Extensions > Apps Script.
 * 2. Replace everything there with this file and save.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 4. Copy the web app URL (it ends in /exec) into LEADERBOARD_URL near the
 *    top of index.html, between the quotes.
 *
 * After changing this code, use Deploy > Manage deployments > Edit > New version,
 * so the URL stays the same. To remove a score, delete its row in the Scores tab.
 */
const TAB = 'Scores';
const HEAD = ['id', 'board', 'name', 'score', 'coryat', 'ms', 'saved'];
const MAX = { quick: 60000, full: 150000, match: 600000 };
const SHOW = 25;

function doGet(e) {
  const board = String((e && e.parameter && e.parameter.board) || '');
  if (!okBoard(board)) return out({ ok: false, error: 'Unknown board' });
  return out({ ok: true, rows: top(board) });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'Bad request' }); }
  const board = String(d.board || ''), id = String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 30), daily = board.indexOf('daily-') === 0;
  const name = cleanName(d.n), s = Math.round(Number(d.s)), c = Math.round(Number(d.c) || 0), ms = Math.round(Number(d.ms) || 0);
  if (!okBoard(board) || !id || !name || !isFinite(s)) return out({ ok: false, error: 'Bad score' });
  if (daily ? s < 0 || s > 10 || ms < s * 400 || !freshDay(board) : Math.abs(s) > MAX[board] || Math.abs(c) > MAX[board]) return out({ ok: false, error: 'Bad score' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out({ ok: false, retry: true });
  try {
    const cache = CacheService.getScriptCache(), n = Number(cache.get('posts') || 0);
    if (n > 120) return out({ ok: false, retry: true }); // about a minute of flooding
    cache.put('posts', String(n + 1), 60);
    const sh = sheet(), ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
    if (!ids.some(function (r) { return String(r[0]) === id; })) {
      const row = sh.getLastRow() + 1;
      sh.getRange(row, 1, 1, 3).setNumberFormat('@'); // keep text as text
      sh.getRange(row, 1, 1, HEAD.length).setValues([[id, board, name, s, c, ms, new Date()]]);
      SpreadsheetApp.flush();
    }
    return out({ ok: true, rows: top(board) });
  } finally { lock.releaseLock(); }
}

/** Best score for each name, highest first. The daily ties break on time, the others on Coryat. */
function top(board) {
  const sh = sheet(), n = sh.getLastRow() - 1; if (n < 1) return [];
  const daily = board.indexOf('daily-') === 0, seen = {};
  return sh.getRange(2, 1, n, HEAD.length).getValues()
    .filter(function (r) { return String(r[1]) === board; })
    .map(function (r) { return { id: String(r[0]), n: String(r[2]), s: Number(r[3]), c: Number(r[4]), ms: Number(r[5]), t: new Date(r[6]).getTime() }; })
    .sort(function (a, b) { return b.s - a.s || (daily ? a.ms - b.ms : b.c - a.c) || a.t - b.t; })
    .filter(function (r) { const k = r.n.toLowerCase(); if (seen[k]) return false; return (seen[k] = true); })
    .slice(0, SHOW);
}
function okBoard(b) { return Object.prototype.hasOwnProperty.call(MAX, b) || /^daily-\d{4}-\d{2}-\d{2}$/.test(b); }
function freshDay(b) { return Math.abs(Date.now() - Date.parse(b.slice(6) + 'T12:00:00Z')) < 2 * 864e5; }
function cleanName(v) { return String(v || '').replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').replace(/^[ ._'-]+/, '').trim().slice(0, 16); }
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); let sh = ss.getSheetByName(TAB);
  if (!sh) { sh = ss.insertSheet(TAB); sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]); sh.setFrozenRows(1); }
  return sh;
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
