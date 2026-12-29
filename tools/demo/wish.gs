/**
 * デモ版の「要望」を保存するプログラム（デモ専用の新しいスプレッドシートに付けて使う）
 * シートの使い方：「非表示」に何か入れるとデモの画面から消えます。「返信」に書いた文はデモの画面に出ます。
 * @OnlyCurrentDoc
 */
const HEAD = ['日時', '名前', '要望', 'いいね', '非表示', '返信', 'ID'];
const MAX_TEXT = 300, MAX_NAME = 20, PER_10MIN = 10, PER_DAY = 60;

function sh() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName('要望');
  if (!s) { s = ss.insertSheet('要望', 0); s.appendRow(HEAD); s.setFrozenRows(1); }
  return s;
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows() { const s = sh(), n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, HEAD.length).getValues(); }
function list() {
  return rows().filter(r => r[6] && r[2] !== '' && (r[4] === '' || r[4] === false)).slice(-200).reverse()
    .map(r => ({ id: String(r[6]), t: new Date(r[0]).getTime(), name: String(r[1]), text: String(r[2]), like: +r[3] || 0, reply: String(r[5]) }));
}
// 式として実行されないように、先頭の記号の前に ' を付ける（表示には出ない）
function cell(t) { return /^[=+\-@']/.test(t) ? "'" + t : t; }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max); }
function check(t) {
  const n = t.normalize('NFKC');
  if (/https?:|www\.|[a-z0-9-]+\.(com|net|jp|org|info|xyz|site|link|ly|me|cn|ru)\b/i.test(n)) return 'アドレス（URL）は書き込めません';
  if (/[\w.+-]+@[\w-]+/.test(n) || /0\d{1,4}[-ー−‐ ()]*\d{1,4}[-ー−‐ ()]*\d{3,4}/.test(n)) return '電話番号やメールアドレスは書き込めません';
  return '';
}
function doGet() { try { return out({ ok: true, list: list() }); } catch (e) { return out({ ok: false, error: '読み込めませんでした' }); } }
function doPost(e) {
  let q = {}; try { q = JSON.parse(e.postData.contents) || {}; } catch (x) { }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    if (q.action === 'like') {
      const i = rows().findIndex(r => String(r[6]) === String(q.id)); if (i < 0) return out({ ok: false, error: '見つかりません' });
      const c = sh().getRange(i + 2, 4); c.setValue(Math.max(0, (+c.getValue() || 0) + (q.off ? -1 : 1)));
      return out({ ok: true, list: list() });
    }
    if (q.action !== 'add') return out({ ok: false, error: '不明な操作です' });
    if (q.hp) return out({ ok: true, list: list() });   // 自動の書き込みよけ
    const text = clean(q.text, MAX_TEXT), name = clean(q.name, MAX_NAME).replace(/\n/g, ' ');
    if (text.length < 3) return out({ ok: false, error: '要望を入れてください' });
    const bad = check(text) || check(name); if (bad) return out({ ok: false, error: bad });
    const R = rows(), now = Date.now(), age = r => now - new Date(r[0]).getTime();
    if (R.filter(r => age(r) < 6e5).length >= PER_10MIN || R.filter(r => age(r) < 864e5).length >= PER_DAY) return out({ ok: false, error: '書き込みが多いため、時間をおいてからもう一度お試しください' });
    if (R.some(r => age(r) < 864e5 && String(r[2]) === text)) return out({ ok: false, error: '同じ要望がもう書き込まれています' });
    sh().appendRow([new Date(), cell(name), cell(text), 0, '', '', 'w' + now.toString(36) + Math.random().toString(36).slice(2, 6)]);
    return out({ ok: true, list: list() });
  } catch (err) { return out({ ok: false, error: '保存できませんでした。もう一度お試しください' }); }
  finally { try { lock.releaseLock(); } catch (x) { } }
}
