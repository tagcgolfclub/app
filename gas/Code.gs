// TAGC会 Apps Script（GitHubの gas/Code.gs から自動で反映されます。ここを直接直さないでください）
/**
 * TAGC会アプリ データ用スクリプト（Googleスプレッドシート + Apps Script）
 *
 * 使い方
 *  1. 会専用のGoogleアカウントで新しいスプレッドシートを作る
 *  2. 「拡張機能」→「Apps Script」を開き、このファイルの中身を全部貼り付けて保存
 *  3. 上の関数の選択欄で「setup」を選んで「実行」（初回だけ権限の確認が出ます）
 *  4. 「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *       次のユーザーとして実行：自分 / アクセスできるユーザー：全員
 *     → 表示された「ウェブアプリのURL」をアプリの設定に入れる
 */

const SHEETS = {
  members: ['ID', '氏名', 'HC', '備考', '60歳以上', '写真', '本人の暗証番号（変換済み）'],
  events:  ['ID', '開催日', 'コース', '賞金（1位から順にカンマ区切り）', '年間プール', '中止', 'ポイント倍率', '過去の記録', '出場費（空欄＝基本）', 'その他の支出', '賞金を渡した人（ID）', 'ベスグロ賞金'],
  rsvp:    ['回ID', 'メンバーID', '氏名', '回答', '更新日時'],
  pairing: ['回ID', '組', 'OUT/IN', 'スタート', 'メンバーID', '氏名', 'HC'],
  results: ['回ID', '開催日', '順位', 'メンバーID', '氏名', 'グロス', 'HC', 'ネット', '後半', 'ポイント'],
  log:     ['日時', 'メンバーID', '氏名', '回ID', '変更前', '変更後', '確認済み'],
  settings:['項目', '値'],
  paid:    ['回ID', 'メンバーID', '氏名', '金額', '受け取り日時'],
  chat:    ['回ID', 'メンバーID', '氏名', '本文', '日時'],
};
const SHEET_NAMES = { members: 'メンバー', events: '予定', rsvp: '出欠', pairing: '組み合わせ', results: '成績', log: '出欠変更履歴', settings: '設定', paid: '出場費の受付', chat: 'チャット' };
const ANS = { y: '参加', n: '不参加', m: '未定' };
const ANS_R = { '参加': 'y', '不参加': 'n', '未定': 'm' };

/* ---------- 初期設定（最初に1回だけ実行） ---------- */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(k => {
    let sh = ss.getSheetByName(SHEET_NAMES[k]);
    if (!sh) sh = ss.insertSheet(SHEET_NAMES[k]);
    if (sh.getLastRow() === 0) {
      sh.appendRow(SHEETS[k]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, SHEETS[k].length).setFontWeight('bold').setBackground('#e3efe6');
    }
  });
  const def = ss.getSheetByName('シート1'); if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);

  const st = sheet('settings');
  if (st.getLastRow() === 1) {
    st.getRange(2, 1, 6, 2).setValues([
      ['合言葉', '1234'],
      ['最初の回の番号', 34],
      ['メール通知', 'しない'],
      ['通知先メール', ''],
      ['LINE通知', 'しない'],
      ['LINEチャネルアクセストークン', ''],
    ]);
    st.getRange(8, 1, 1, 2).setValues([['LINE通知先ユーザーID（カンマ区切り）', '']]);
  }

  // 初期データ：第34回（2026/12/11）の組み合わせ表
  if (sheet('members').getLastRow() === 1) {
    const list = [
      ['池田陽太',0],['玉置遼',5],['田中学',3],['平光隆一','','初'],
      ['森本孝憲',10],['松尾勝人',11],['鷲塚春男',9],['林尚輝',6],
      ['早川潤',18],['八木龍一',18],['安藤公彦',7],
      ['亀山強',1],['安部啓史郎',3],['福田弘樹','','初'],['小泉葵','','無'],
      ['関口英克',6],['小泉傑',15],['星光泰',34],
      ['平大昭',4],['北澤倫也',16],['門倉寛勝',14],['中基勝',36]];
    sheet('members').getRange(2, 1, list.length, 5).setValues(list.map((r, i) => ['m' + (i + 1), r[0], r[1], r[2] || '', '']));
    const eid = 'e' + Date.now();
    sheet('events').appendRow([eid, '2026-12-11', '茨城ゴルフ倶楽部 東コース']);
    sheet('events').getRange('B:B').setNumberFormat('@');
    const g = [[1,2,3,4],[5,6,7,8],[9,10,11],[12,13,14,15],[16,17,18],[19,20,21,22]];
    const t = [['OUT','9:10'],['OUT','9:18'],['OUT','9:25'],['IN','9:10'],['IN','9:18'],['IN','9:25']];
    const rows = [];
    g.forEach((ids, i) => ids.forEach(n => rows.push([eid, i + 1, t[i][0], t[i][1], 'm' + n, list[n - 1][0], list[n - 1][1] === '' ? (list[n - 1][2] || '') : list[n - 1][1]])));
    sheet('pairing').getRange(2, 1, rows.length, 7).setValues(rows);
    sheet('pairing').getRange('D:D').setNumberFormat('@');
  }
  return 'OK';
}

/* ---------- 共通 ---------- */
function sheet(k) { return SpreadsheetApp.getActive().getSheetByName(SHEET_NAMES[k]); }
function rows(k) { const sh = sheet(k); const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, SHEETS[k].length).getValues(); }
function setting(name) { const r = rows('settings').find(x => x[0] === name); return r ? r[1] : ''; }
function setSetting(name, val) {
  const sh = sheet('settings'); const data = rows('settings');
  const i = data.findIndex(x => x[0] === name);
  // 「30000,20000」のような値をスプレッドシートが1つの数字に変えないよう、文字として保存する
  const r = i >= 0 ? i + 2 : sh.getLastRow() + 1;
  if (i < 0) sh.getRange(r, 1).setValue(name);
  sh.getRange(r, 2).setNumberFormat('@').setValue(typeof val === 'string' ? val : String(val));
}
function ymd(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Tokyo', 'yyyy-MM-dd') : String(v); }
function hm(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Tokyo', 'H:mm') : String(v); }
function num(v) { return v === '' || v === null || v === undefined || isNaN(+v) ? null : +v; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function deleteWhere(k, col, val) {
  const sh = sheet(k); const data = rows(k);
  for (let i = data.length - 1; i >= 0; i--) if (String(data[i][col]) === String(val)) sh.deleteRow(i + 2);
}
function memberName(id) { const r = rows('members').find(x => x[0] === id); return r ? r[1] : id; }

/* ---------- 読み込み ---------- */
function ensureCols() {
  const fix = (k, col, label) => { const sh = sheet(k); if (sh && sh.getRange(1, col).getValue() === '') sh.getRange(1, col).setValue(label).setFontWeight('bold').setBackground('#e3efe6'); };
  fix('members', 6, '写真'); fix('members', 7, SHEETS.members[6]); [4, 5, 6, 7, 8, 9, 10, 11, 12].forEach(c => fix('events', c, SHEETS.events[c - 1]));
}
function viewKey() {
  let k = String(setting('閲覧用の合言葉') || '');
  if (!k) { k = Math.random().toString(36).slice(2, 8); setSetting('閲覧用の合言葉', k); }
  return k;
}
function doGet(e) {
  try {
    ensureCols();
    if (String((e && e.parameter && e.parameter.k) || '') !== viewKey()) return out({ ok: false, error: 'key' });
    // 中身はログインした会員（または幹事）にだけ返す。読み込みは POST の get で行う
    return out({ ok: false, error: 'login' }); }
  catch (err) { return out({ ok: false, error: String(err) }); }
}
function load() {
  try { seedCourses(); } catch (e) { }
  try { repairPrizes(); } catch (e) { }
  try { seedPrizes(); } catch (e) { }
  try { fillPastWeather(); } catch (e) { }
  const members = rows('members').filter(r => r[0]).map(r => ({ id: String(r[0]), name: String(r[1]), hc: num(r[2]), note: String(r[3] || ''), senior: r[4] === true || r[4] === '○' || r[4] === 'はい', photo: String(r[5] || ''), hasPin: !!r[6] }));
  const evs = rows('events').filter(r => r[0]).map(r => ({ id: String(r[0]), date: ymd(r[1]), course: String(r[2] || 'コース未定'), prizes: pzList(r[3]), pzBad: pzBroken(r[3]), pool: num(r[4]) || 0, cancel: r[5] === true || r[5] === '中止', mult: num(r[6]) > 1 ? num(r[6]) : undefined, hist: r[7] === true || r[7] === 'はい', fee: num(r[8]), other: num(r[9]) || 0, pzPaid: String(r[10] || '').split(',').filter(Boolean), bgPz: num(r[11]) || 0, rsvp: {}, pairing: null, results: null }));
  evs.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const first = num(setting('最初の回の番号')) || 1;
  evs.forEach((e, i) => { e.no = first + i; e.season = +e.date.slice(0, 4); });
  const byId = {}; evs.forEach(e => byId[e.id] = e);
  if (sheet('paid')) rows('paid').forEach(r => { const e = byId[r[0]]; if (e && num(r[3]) != null) (e.paid = e.paid || {})[String(r[1])] = num(r[3]); });
  rows('rsvp').forEach(r => { const e = byId[r[0]]; if (e && ANS_R[r[3]]) e.rsvp[String(r[1])] = ANS_R[r[3]]; });
  rows('pairing').forEach(r => {
    const e = byId[r[0]]; if (!e) return;
    e.pairing = e.pairing || [];
    const gi = (+r[1]) - 1; e.pairing[gi] = e.pairing[gi] || { side: String(r[2]), time: hm(r[3]), ids: [] };
    e.pairing[gi].ids.push(String(r[4]));
  });
  evs.forEach(e => { if (e.pairing) e.pairing = e.pairing.filter(Boolean); });
  rows('results').forEach(r => {
    const e = byId[r[0]]; if (!e) return;
    const x = { id: String(r[3]), gross: num(r[5]), hc: num(r[6]), back: num(r[8]) }; if (String(r[6]).trim() === '無') { x.nq = true; x.hc = null; } if (e.hist) x.pf = num(r[9]) || 0;
    (e.results = e.results || []).push(x);
  });
  const log = rows('log').map(r => ({ t: new Date(r[0]).getTime(), id: String(r[1]), eid: String(r[3]), from: ANS_R[r[4]], to: ANS_R[r[5]], seen: r[6] === true || r[6] === '済' }))
    .filter(x => x.from && x.to).sort((a, b) => b.t - a.t).slice(0, 200);
  log.forEach(x => { const e = byId[x.eid]; x.no = e ? e.no : null; });
  return { members, events: evs, log, annual: annualPrizes(), apaid: annualPaid(), courses: jsonSetting('コース情報', {}), wx: jsonSetting('過去の天気', {}), notices: jsonSetting('お知らせ', []), chatQ: jsonSetting('チャットの定型文', []), pairMode: String(setting('組み方') || 'hc'), pairReq: jsonSetting('同じ組の希望', {}), fee: num(setting('出場費')) || 3000, notify: { line: setting('LINE通知') === 'する', mail: setting('メール通知') === 'する', addr: '' } };
}

/* ---------- 書き込み ---------- */
// ログインなしで使えるのは、名前の確認と暗証番号の登録・照合だけ
const PUBLIC = { findName: 1, claim: 1 };
function authed(q) { return adminOk(q) || (!!q.am && memberOk(q.am, q.ap)); }
function doPost(e) {
  let q = {}; try { q = JSON.parse(e.postData.contents); } catch (x) { }
  const lock = q.action === 'get' || q.action === 'chatget' ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    const fn = ACTIONS[q.action];
    if (!fn) throw new Error('不明な操作です');
    if (String(q.k || '') !== viewKey()) return out({ ok: false, error: 'key' });
    ensureCols();
    if (fn.admin) { tooMany('admin'); if (String(q.pin) !== String(setting('合言葉'))) { failed('admin'); return out({ ok: false, error: 'pin' }); } }
    else if (!PUBLIC[q.action] && !authed(q)) {
      if (q.am) { tooMany('m:' + q.am); failed('m:' + q.am); }
      return out({ ok: false, error: 'login' });
    }
    const r = fn(q);
    if (fn.light) return out({ ok: true, result: r });
    if (PUBLIC[q.action] && !authed(q) && !(q.action === 'claim' && (r === 'ok' || r === 'set'))) return out({ ok: true, data: null, result: r || null });
    const data = load(); if (fn.admin) { data.viewKey = viewKey(); data.pinDefault = String(setting('合言葉')) === '1234'; data.notify.addr = String(setting('通知先メール') || ''); }
    return out({ ok: true, data: data, result: r || null });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  } finally { if (lock) lock.releaseLock(); }
}

const ACTIONS = {};
function hashPin(mid, pin) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'tagc:' + mid + ':' + pin, Utilities.Charset.UTF_8)); }
function memberRow(mid) { return rows('members').findIndex(r => String(r[0]) === String(mid)); }
function memberOk(mid, mpin) { const i = memberRow(mid); if (i < 0 || !mpin) return false; const h = rows('members')[i][6]; return !!h && h === hashPin(mid, mpin); }
function adminOk(q) { return String(q.pin || '') !== '' && String(q.pin) === String(setting('合言葉')); }
// 暗証番号の総当たり対策：5回続けて間違えると15分止める
function tooMany(scope) { const c = CacheService.getScriptCache(); if ((+c.get('f:' + scope) || 0) >= 5) throw new Error('何度も間違えたため、15分ほど待ってからやり直してください'); }
function failed(scope) { const c = CacheService.getScriptCache(); c.put('f:' + scope, String((+c.get('f:' + scope) || 0) + 1), 900); }
function needMember(q) {
  if (adminOk(q)) return;
  tooMany('m:' + q.mid);
  if (!memberOk(q.mid, q.mpin)) { failed('m:' + q.mid); throw new Error('本人確認ができません。名前を選び直してください'); }
}
// 本人の暗証番号：未登録なら登録、登録済みなら照合
ACTIONS.claim = function (q) {
  tooMany('m:' + q.mid);
  if (!/^\d{4,8}$/.test(String(q.mpin || ''))) return 'ng';
  const i = memberRow(q.mid); if (i < 0) throw new Error('メンバーが見つかりません');
  ensureCols();
  const h = rows('members')[i][6];
  if (!h) { sheet('members').getRange(i + 2, 7).setValue(hashPin(q.mid, q.mpin)); return 'set'; }
  if (h === hashPin(q.mid, q.mpin)) return 'ok';
  failed('m:' + q.mid); return 'ng';
};
function admin(f) { f.admin = true; return f; }

// メンバーの出欠回答（合言葉不要）
// 出欠の締切＝開催の14日前。締切の翌日からは幹事だけが変更できる
function rsvpClosed(eid) {
  const r = rows('events').find(x => x[0] === eid); if (!r) return false;
  const d = new Date(ymd(r[1]) + 'T00:00:00+09:00'); d.setDate(d.getDate() - 13);
  return Date.now() >= d.getTime();
}
ACTIONS.rsvp = function (q) {
  needMember(q);
  const byAdmin = adminOk(q);
  if (!byAdmin && rsvpClosed(q.eid)) throw new Error('出欠の締切を過ぎたため変更できません。幹事に連絡してください');
  const sh = sheet('rsvp'); const data = rows('rsvp');
  const i = data.findIndex(r => r[0] === q.eid && String(r[1]) === q.mid);
  const prev = i >= 0 ? ANS_R[data[i][3]] : null;
  if (prev === q.v) return;
  const row = [q.eid, q.mid, memberName(q.mid), ANS[q.v], new Date()];
  if (i >= 0) sh.getRange(i + 2, 1, 1, 5).setValues([row]); else sh.appendRow(row);
  if (prev) {
    sheet('log').appendRow([new Date(), q.mid, memberName(q.mid), q.eid, ANS[prev], ANS[q.v], byAdmin ? '幹事が入力' : '']);
    if (!byAdmin) notify(q.mid, q.eid, prev, q.v);
  }
};
ACTIONS.checkPin = admin(function () { });
ACTIONS.get = function () { };
// フルネームで会員を探す（空白・全角半角の違いは無視）
function nkey(t) { return String(t || '').normalize('NFKC').replace(/[\s　・.]/g, '').toLowerCase(); }
ACTIONS.findName = function (q) {
  const k = nkey(q.name); if (!k) return null;
  const L = rows('members').filter(r => r[0] && nkey(r[1]) === k);
  return L.length === 1 ? { id: String(L[0][0]), name: String(L[0][1]), hasPin: !!L[0][6] } : null;
};
ACTIONS.resetMemberPin = admin(function (q) { const i = memberRow(q.mid); if (i >= 0) sheet('members').getRange(i + 2, 7).setValue(''); });
ACTIONS.setViewKey = admin(function (q) { if (String(q.newKey).length < 4) throw new Error('4文字以上にしてください'); setSetting('閲覧用の合言葉', String(q.newKey)); });
ACTIONS.setPin = admin(function (q) { if (String(q.newPin).length < 4) throw new Error('合言葉は4文字以上にしてください'); setSetting('合言葉', String(q.newPin)); });
ACTIONS.setNotify = admin(function (q) { setSetting('LINE通知', q.line ? 'する' : 'しない'); setSetting('メール通知', q.mail ? 'する' : 'しない'); setSetting('通知先メール', q.addr || ''); });
ACTIONS.logSeen = admin(function (q) {
  const sh = sheet('log'); const data = rows('log');
  data.forEach((r, i) => { if (!q.mid || (String(r[1]) === q.mid && r[3] === q.eid)) if (!r[6]) sh.getRange(i + 2, 7).setValue('済'); });
});
ACTIONS.saveEvent = admin(function (q) {
  const sh = sheet('events'); const data = rows('events');
  const i = data.findIndex(r => r[0] === q.eid); if (i < 0) throw new Error('回が見つかりません');
  sh.getRange(i + 2, 2, 1, 2).setValues([[q.date, q.course]]);
  ensureCols();
  if (q.cancel !== undefined) sh.getRange(i + 2, 6).setValue(q.cancel ? '中止' : '');
  if (q.mult !== undefined) sh.getRange(i + 2, 7).setValue(+q.mult > 1 ? +q.mult : '');
});
ACTIONS.addEvent = admin(function (q) {
  if (rows('events').some(r => ymd(r[1]) === q.date)) throw new Error('その日はもう登録されています');
  const sh = sheet('events'); sh.appendRow(['e' + Date.now(), q.date, q.course || 'コース未定']);
  sh.getRange(sh.getLastRow(), 2).setNumberFormat('@').setValue(q.date);
});
ACTIONS.delEvent = admin(function (q) {
  if (rows('results').some(r => r[0] === q.eid)) throw new Error('結果がある回は削除できません');
  ['events', 'rsvp', 'pairing'].forEach(k => deleteWhere(k, 0, q.eid));
});
ACTIONS.savePairing = admin(function (q) {
  deleteWhere('pairing', 0, q.eid);
  const mem = {}; rows('members').forEach(r => mem[r[0]] = r);
  const out = [];
  q.pairing.forEach((g, i) => g.ids.forEach(id => { const m = mem[id] || []; out.push([q.eid, i + 1, g.side, g.time, id, m[1] || id, m[2] === '' ? (m[3] || '') : m[2]]); }));
  if (out.length) { const sh = sheet('pairing'); sh.getRange(sh.getLastRow() + 1, 1, out.length, 7).setNumberFormat('@').setValues(out); }
});
ACTIONS.saveResults = admin(function (q) {
  deleteWhere('results', 0, q.eid);
  const ev = rows('events').find(r => r[0] === q.eid);
  const out = q.rows.map(r => [q.eid, ev ? ymd(ev[1]) : '', r.pos || '', r.id, memberName(r.id), r.gross, r.nq ? '無' : r.hc, r.net == null ? '' : r.net, r.back == null ? '' : r.back, r.p || '']);
  if (out.length) { const sh = sheet('results'); sh.getRange(sh.getLastRow() + 1, 1, out.length, 10).setValues(out); }
  // HC未設定（初参加など）の人は入力されたHCを名簿にも入れる
  const msh = sheet('members'); const mr = rows('members');
  q.rows.forEach(r => { const i = mr.findIndex(m => m[0] === r.id); if (i >= 0 && mr[i][2] === '' && r.hc != null) msh.getRange(i + 2, 3).setValue(r.hc); });
});
// 過去の記録の取り込み（幹事。同じファイルを2回入れても重複しない）
const ALIAS = { '森本考憲': '森本孝憲', '安部啓史郎': '安倍啓史郎', '鷲塚春男': '鷲塚春生', '冨永政雄': '富永政雄', '細川けいし': '細川恵嗣', '中基勝': '中䑓勝' };
function nameKey(n) { n = String(n || '').replace(/[\s　]/g, ''); return ALIAS[n] || n; }
function rewrite(k, keep, add, textCols) {
  const sh = sheet(k); const w = SHEETS[k].length;
  const data = rows(k).filter(keep).concat(add);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, w).clearContent();
  if (!data.length) return;
  const rg = sh.getRange(2, 1, data.length, w);
  (textCols || []).forEach(c => sh.getRange(2, c, data.length, 1).setNumberFormat('@'));
  rg.setValues(data.map(r => { const o = r.slice(0, w); while (o.length < w) o.push(''); return o; }));
}
ACTIONS.importHistory = admin(function (q) {
  const H = q.data;
  if (!H || H.format !== 'tagc-history-v1' || !Array.isArray(H.members) || !Array.isArray(H.events)) throw new Error('取り込み用のファイルではありません');
  ensureCols();
  let seq = Date.now();
  // メンバー：名前で突き合わせ（表記ゆれは同じ人として扱う）
  const msh = sheet('members'); const mr = rows('members'); const byKey = {}; const addM = [];
  mr.forEach(r => { byKey[nameKey(r[1])] = String(r[0]); });
  H.members.forEach(m => {
    const k = nameKey(m.name); const i = mr.findIndex(r => nameKey(r[1]) === k);
    if (i >= 0) { msh.getRange(i + 2, 2).setValue(String(m.name)); if (mr[i][2] === '' && m.hc != null) msh.getRange(i + 2, 3).setValue(m.hc); }
    else if (!byKey[k]) { const id = 'm' + (seq++).toString(36); byKey[k] = id; addM.push([id, String(m.name), m.hc == null ? '' : m.hc, m.note || '', m.senior ? '○' : '']); }
  });
  if (addM.length) msh.getRange(msh.getLastRow() + 1, 1, addM.length, 5).setValues(addM);
  const mid = n => byKey[nameKey(n)];
  // 予定：開催日で突き合わせ
  const esh = sheet('events'); const er = rows('events'); const ids = {}; const addE = [];
  H.events.forEach(e => {
    const i = er.findIndex(r => ymd(r[1]) === e.date);
    const flags = [e.pool || 0, e.cancel ? '中止' : '', e.mult > 1 ? e.mult : '', 'はい'];
    if (i >= 0) { ids[e.date] = String(er[i][0]); esh.getRange(i + 2, 3).setValue(e.course); esh.getRange(i + 2, 5, 1, 4).setValues([flags]); }
    else { const id = 'e' + (seq++).toString(36); ids[e.date] = id; addE.push([id, e.date, e.course, ''].concat(flags)); }
  });
  if (addE.length) { const r0 = esh.getLastRow() + 1; esh.getRange(r0, 2, addE.length, 1).setNumberFormat('@'); esh.getRange(r0, 1, addE.length, 8).setValues(addE); }
  const mine = new Set(Object.values(ids));
  // 組み合わせ・成績は取り込む回の分を入れ替え、出欠は無い分だけ「参加」を足す
  const pr = [], rr = [], vr = []; const have = new Set(rows('rsvp').map(r => r[0] + '|' + r[1])); const now = new Date();
  const mrow = {}; rows('members').forEach(r => mrow[r[0]] = r);
  H.events.forEach(e => {
    const eid = ids[e.date];
    (e.pairing || []).forEach((g, gi) => (g.names || []).forEach(n => { const id = mid(n); if (id) pr.push([eid, gi + 1, g.side, g.time, id, mrow[id] ? mrow[id][1] : n, (mrow[id] && mrow[id][2] !== '') ? mrow[id][2] : '']); }));
    (e.results || []).forEach(r => {
      const id = mid(r.name); if (!id) return;
      rr.push([eid, e.date, '', id, mrow[id] ? mrow[id][1] : r.name, r.gross == null ? '' : r.gross, r.hc == null ? '' : r.hc, r.gross != null && r.hc != null ? r.gross - r.hc : '', '', r.pf || 0]);
      if (!have.has(eid + '|' + id)) { vr.push([eid, id, mrow[id] ? mrow[id][1] : r.name, '参加', now]); have.add(eid + '|' + id); }
    });
  });
  rewrite('pairing', r => !mine.has(String(r[0])), pr, [4]);
  rewrite('results', r => !mine.has(String(r[0])), rr, [2]);
  if (vr.length) { const sh = sheet('rsvp'); sh.getRange(sh.getLastRow() + 1, 1, vr.length, 5).setValues(vr); }
  Object.keys(H.annual || {}).forEach(y => { if (!setting('年間賞金' + y)) setSetting('年間賞金' + y, H.annual[y].join(',')); });
  const first = H.events.map(e => e.date).sort()[0];
  if (!rows('events').some(r => ymd(r[1]) < first)) setSetting('最初の回の番号', 1);
  return { members: addM.length, events: H.events.length, results: rr.length };
});
// 集計表の写真の文字読み取り（GoogleドライブのOCR。Apps Scriptの「サービス」でDrive APIを追加しておく）
ACTIONS.ocrSheet = admin(function (q) {
  const m = String(q.image || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('写真の形式が正しくありません');
  if (typeof Drive === 'undefined') throw new Error('写真の読み取りを使うには、Apps Scriptの左の「サービス」で「Drive API」を追加してください');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', 'tagc-ocr.jpg');
  const f = Drive.Files.create
    ? Drive.Files.create({ name: 'tagc-ocr-tmp', mimeType: 'application/vnd.google-apps.document' }, blob, { ocrLanguage: 'ja' })
    : Drive.Files.insert({ title: 'tagc-ocr-tmp', mimeType: 'application/vnd.google-apps.document' }, blob, { ocr: true, ocrLanguage: 'ja' });
  try { return DocumentApp.openById(f.id).getBody().getText(); }
  finally { try { Drive.Files.remove(f.id); } catch (e) { } }
});
ACTIONS.saveMember = admin(function (q) {
  const m = q.member; const sh = sheet('members'); const data = rows('members');
  const row = [m.id, m.name, m.hc == null ? '' : m.hc, m.note || '', m.senior ? '○' : ''];
  const i = data.findIndex(r => r[0] === m.id);
  if (i >= 0) sh.getRange(i + 2, 1, 1, 5).setValues([row]); else sh.appendRow(row);
});
// 顔写真（本人または幹事。小さく縮めた画像を「写真」列に保存）
ACTIONS.setPhoto = function (q) {
  needMember(q);
  const ph = String(q.photo || '');
  if (ph && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(ph) || ph.length > 49000)) throw new Error('写真の形式が正しくありません');
  ensureCols();
  const i = rows('members').findIndex(r => String(r[0]) === q.mid); if (i < 0) throw new Error('メンバーが見つかりません');
  sheet('members').getRange(i + 2, 6).setValue(ph);
};
ACTIONS.setPrizes = admin(function (q) {
  const sh = sheet('events'); const i = rows('events').findIndex(r => r[0] === q.eid); if (i < 0) throw new Error('回が見つかりません');
  sh.getRange(i + 2, 4).setNumberFormat('@');
  sh.getRange(i + 2, 4, 1, 2).setValues([[(q.prizes || []).map(v => Math.max(0, +v || 0)).join(','), Math.max(0, +q.pool || 0)]]);
  if ('bg' in q) { ensureCols(); sh.getRange(i + 2, 12).setValue(Math.max(0, +q.bg || 0)); }
  if ('fee' in q) { ensureCols(); sh.getRange(i + 2, 9, 1, 2).setValues([[q.fee == null || q.fee === '' ? '' : Math.max(0, +q.fee || 0), Math.max(0, +q.other || 0)]]); }
});
ACTIONS.setPaid = admin(function (q) {
  let sh = sheet('paid');
  if (!sh) { sh = SpreadsheetApp.getActive().insertSheet(SHEET_NAMES.paid); sh.appendRow(SHEETS.paid); sh.setFrozenRows(1); sh.getRange(1, 1, 1, SHEETS.paid.length).setFontWeight('bold').setBackground('#e3efe6'); }
  const data = rows('paid');
  for (let i = data.length - 1; i >= 0; i--) if (String(data[i][0]) === q.eid && String(data[i][1]) === q.mid) sh.deleteRow(i + 2);
  if (+q.amount > 0) sh.appendRow([q.eid, q.mid, memberName(q.mid), Math.max(0, +q.amount), new Date()]);
});
ACTIONS.setFee = admin(function (q) { setSetting('出場費', Math.max(0, +q.fee || 0)); });
ACTIONS.setAnnualPrize = admin(function (q) { setSetting('年間賞金' + (+q.year), (q.prizes || []).map(v => Math.max(0, +v || 0)).join(',')); });
// ゴルフ場の住所・電話・位置（2026-12-25 楽天GORAの案内ページと国土地理院の住所検索で調べたもの）。
// まだ入っていない所・英語の住所の所だけに1回入れる（HPなど幹事が入れた分は残す）。
const COURSE_SEED_VER = '2026-12-25';
const COURSE_SEED = {"太平洋クラブ市原コース":{"url":"","addr":"〒290-0513 千葉県市原市奥野151","lat":35.3908,"lon":140.1939,"phone":"0436-88-3311"},"ジャパンPGA ゴルフクラブ":{"url":"","addr":"〒292-1167 千葉県君津市平田223","lat":35.2451,"lon":139.9884,"phone":"0439-37-3700"},"森永高滝カントリー倶楽部":{"url":"","addr":"〒290-0528 千葉県市原市古敷谷1919","lat":35.3256,"lon":140.1605,"phone":"0436-96-1266"},"PGM 総成ゴルフクラブ":{"url":"","addr":"千葉県成田市西和泉729","lat":35.8108,"lon":140.345,"phone":""},"PGM 石岡ゴルフクラブ":{"url":"","addr":"〒311-3401 茨城県小美玉市世楽1050-1","lat":36.2112,"lon":140.3749,"phone":"0299-58-5111"},"PGM石岡ゴルフクラブ":{"url":"","addr":"〒311-3401 茨城県小美玉市世楽1050-1","lat":36.2112,"lon":140.3749,"phone":"0299-58-5111"},"鶴舞カントリー倶楽部":{"url":"","addr":"〒290-0515 千葉県市原市田尾1293-2","lat":35.3686,"lon":140.179,"phone":"0436-88-2211"},"東千葉カントリークラブ 西コース":{"url":"","addr":"〒283-0825 千葉県東金市滝503","lat":35.5842,"lon":140.3305,"phone":"0475-54-2681"},"東千葉カントリークラブ":{"url":"","addr":"〒283-0825 千葉県東金市滝503","lat":35.5842,"lon":140.3305,"phone":"0475-54-2681"},"グラン アコーディア・東千葉カントリークラブ 西コース":{"url":"","addr":"〒283-0825 千葉県東金市滝503","lat":35.5842,"lon":140.3305,"phone":"0475-54-2681"},"東千葉カントリークラブ東コース":{"url":"","addr":"〒283-0825 千葉県東金市滝503","lat":35.5842,"lon":140.3305,"phone":"0475-54-2681"},"東千葉カントリークラブ西コース":{"url":"","addr":"〒283-0825 千葉県東金市滝503","lat":35.5842,"lon":140.3305,"phone":"0475-54-2681"},"大多喜カントリークラブ 南コース":{"url":"","addr":"〒298-0202 千葉県夷隅郡大多喜町下大多喜2419","lat":35.3033,"lon":140.2623,"phone":"0470-82-3011"},"南茂原カントリークラブ":{"url":"","addr":"〒297-0135 千葉県長生郡長南町地引742","lat":35.3613,"lon":140.2744,"phone":"0475-47-1111"},"ザ・ゴルフクラブ竜ヶ崎":{"url":"","addr":"〒301-0857 茨城県龍ケ崎市泉町1592-77","lat":35.9559,"lon":140.1966,"phone":"0297-64-0110"},"千葉よみうりカントリークラブ":{"url":"","addr":"〒290-0228 千葉県市原市岩字三重山1","lat":35.3762,"lon":140.1471,"phone":"0436-92-2611"},"立野クラシックゴルフ倶楽部":{"url":"","addr":"〒290-0242 千葉県市原市中高根1166","lat":35.4441,"lon":140.0981,"phone":"0436-95-1111"},"新君津ベルグリーンカントリー倶楽部":{"url":"","addr":"〒292-1161 千葉県君津市東猪原12","lat":35.2539,"lon":140.0172,"phone":"0439-70-5130"},"紫カントリークラブあやめコース 東":{"url":"","addr":"〒278-0003 千葉県野田市鶴奉463-1","lat":35.954,"lon":139.894,"phone":"04-7124-1177"},"太平洋クラブ成田コース":{"url":"","addr":"〒286-0125 千葉県成田市川栗240","lat":35.768,"lon":140.3379,"phone":"0476-35-8820"},"千葉カントリークラブ川間コース":{"url":"","addr":"〒270-0237 千葉県野田市中里3477","lat":35.9993,"lon":139.8415,"phone":"04-7129-4111"},"平川カントリークラブ":{"url":"","addr":"〒266-0004 千葉県千葉市緑区平川町405","lat":35.5531,"lon":140.2532,"phone":"043-292-5625"},"南総カントリークラブ 東コース":{"url":"","addr":"〒290-0243 千葉県市原市上高根1683-1","lat":35.4148,"lon":140.0941,"phone":"0436-95-1816"},"総武カントリークラブ 総武コース":{"url":"","addr":"〒270-1337 千葉県印西市草深302","lat":35.7848,"lon":140.1527,"phone":"0476-46-7111"},"太平洋クラブ 美野里コース":{"url":"","addr":"〒319-0104 茨城県小美玉市三箇952","lat":36.2075,"lon":140.3388,"phone":"0299-49-1177"},"江戸崎カントリークラブ東コース":{"url":"","addr":"〒300-0525 茨城県稲敷市羽賀2048","lat":35.9439,"lon":140.2832,"phone":"029-892-2711"},"鳩山カントリークラブ":{"url":"","addr":"〒350-0302 埼玉県比企郡鳩山町大橋1186-2","lat":35.9944,"lon":139.3442,"phone":"049-296-5511"},"美浦ゴルフ倶楽部":{"url":"","addr":"〒300-0404 茨城県稲敷郡美浦村土浦2568-19","lat":36.016,"lon":140.3364,"phone":"029-840-0001"},"アコーディア・ゴルフ 習志野カントリークラブ キングコース":{"url":"","addr":"〒270-1327 千葉県印西市大森7","lat":35.8128,"lon":140.1423,"phone":"0476-46-3111"},"習志野カントリークラブキングコース":{"url":"","addr":"〒270-1327 千葉県印西市大森7","lat":35.8128,"lon":140.1423,"phone":"0476-46-3111"},"茨城ゴルフ倶楽部 東コース":{"url":"","addr":"〒300-2352 茨城県つくばみらい市小島新田102","lat":36.0013,"lon":140.0537,"phone":"0297-58-1216"}};
function seedCourses() {
  if (setting('コース情報の初期値') === COURSE_SEED_VER) return;
  const c = jsonSetting('コース情報', {});
  Object.keys(COURSE_SEED).forEach(n => { const o = c[n] || {}; if (!/[ぁ-ん一-龥]/.test(o.addr || '')) c[n] = Object.assign({}, COURSE_SEED[n], { url: o.url || '' }); });
  setSetting('コース情報', JSON.stringify(c)); setSetting('コース情報の初期値', COURSE_SEED_VER);
}
function jsonSetting(name, def) { try { const v = setting(name); return v ? JSON.parse(String(v)) : def; } catch (e) { return def; } }
ACTIONS.setCourse = admin(function (q) {
  const url = String(q.url || '').trim(); if (url && !/^https:\/\//.test(url)) throw new Error('アドレスは https:// で始まるものを入れてください');
  const c = jsonSetting('コース情報', {}); c[String(q.name)] = { url: url.slice(0, 300), addr: String(q.addr || '').trim().slice(0, 200), lat: num(q.lat), lon: num(q.lon), phone: String(q.phone || '').replace(/[^0-9+\-() ]/g, '').slice(0, 30) };
  setSetting('コース情報', JSON.stringify(c));
});
ACTIONS.addNotice = admin(function (q) {
  const t = String(q.text || '').trim().slice(0, 1000); if (!t) throw new Error('お知らせの文を入れてください');
  const N = jsonSetting('お知らせ', []); N.push({ id: 'n' + Date.now().toString(36), date: new Date().toISOString(), text: t });
  setSetting('お知らせ', JSON.stringify(N.slice(-30)));
});
ACTIONS.delNotice = admin(function (q) { setSetting('お知らせ', JSON.stringify(jsonSetting('お知らせ', []).filter(n => n.id !== q.id))); });
function annualPaid() {
  const o = {}; rows('settings').forEach(r => { const m = String(r[0]).match(/^年間賞金を渡した(\d{4})$/); if (m) o[m[1]] = String(r[1]).split(',').filter(Boolean); }); return o;
}
ACTIONS.setPzPaid = admin(function (q) {
  const i = rows('events').findIndex(r => r[0] === q.eid); if (i < 0) throw new Error('回が見つかりません');
  ensureCols(); sheet('events').getRange(i + 2, 11).setValue((q.ids || []).map(String).join(','));
});
ACTIONS.setApaid = admin(function (q) { setSetting('年間賞金を渡した' + (+q.year), (q.ids || []).map(String).join(',')); });
// 以前の保存で「30000,20000,10000」が 300002000010000 のような1つの数字に変わってしまったものは壊れた値として扱う
function pzBroken(v) { return typeof v === 'number' && v >= 1000000; }
function pzList(v) { return pzBroken(v) ? [] : String(v === null || v === undefined ? '' : v).split(',').filter(x => x.trim() !== '').map(x => +x || 0); }
// 開催日の天気（Open-Meteo の過去の気象データ、キー不要）。成績が入った回を1回だけ調べて残す
function fillPastWeather() {
  const W = jsonSetting('過去の天気', {}), C = jsonSetting('コース情報', {});
  const done = {}; rows('results').forEach(r => { done[r[0]] = 1; });
  const lim = new Date(Date.now() - 6 * 864e5);
  const todo = rows('events').filter(r => r[0] && done[r[0]] && !W[r[0]] && r[5] !== true && r[5] !== '中止' && new Date(ymd(r[1]) + 'T00:00:00+09:00') < lim)
    .map(r => ({ id: String(r[0]), d: ymd(r[1]), c: C[String(r[2])] || {} })).filter(x => x.c.lat && x.c.lon).slice(0, 40);
  if (!todo.length) return;
  const res = UrlFetchApp.fetchAll(todo.map(x => ({ url: 'https://archive-api.open-meteo.com/v1/archive?latitude=' + x.c.lat + '&longitude=' + x.c.lon + '&start_date=' + x.d + '&end_date=' + x.d + '&daily=weather_code,precipitation_sum,temperature_2m_max,wind_speed_10m_max&hourly=precipitation&timezone=Asia%2FTokyo', muteHttpExceptions: true })));
  let n = 0;
  res.forEach((r, i) => {
    if (r.getResponseCode() !== 200) return;
    const j = JSON.parse(r.getContentText()), d = j.daily || {}, h = (j.hourly || {}).precipitation || [];
    if (d.weather_code == null || d.weather_code[0] == null) return;
    // プレー中（7時〜15時）の雨量も残す
    const play = h.slice(7, 16).reduce((t, v) => t + (+v || 0), 0);
    W[todo[i].id] = { c: d.weather_code[0], p: +(+d.precipitation_sum[0] || 0).toFixed(1), pp: +play.toFixed(1), t: d.temperature_2m_max[0], w: d.wind_speed_10m_max[0] }; n++;
  });
  if (n) setSetting('過去の天気', JSON.stringify(W));
}
// 天気の取得が動かないときに、エディタでこの関数を1回実行して外部への接続を許可する
function setupWeather() { UrlFetchApp.fetch('https://archive-api.open-meteo.com/v1/archive?latitude=35.7&longitude=140.1&start_date=2025-01-01&end_date=2025-01-01&daily=weather_code'); fillPastWeather(); }
// 過去の賞金（過去データの各月シートの右下の配分。2025年1月〜2026年1月）。賞金が空の回だけに1回入れる
const PRIZE_SEED = {
  '2025-01-27': [[15000, 5000, 3000], 2000], '2025-02-21': [[5000, 5000, 3000], 2000], '2025-03-17': [[20000, 10000, 5000], 2000],
  '2025-04-11': [[20000, 10000, 5000, 3000, 2000], 3000], '2025-05-19': [[20000, 15000, 10000, 8000, 5000], 3000], '2025-06-13': [[15000, 10000, 5000], 2000],
  '2025-07-14': [[20000, 15000, 10000, 8000, 5000], 3000], '2025-08-08': [[10000, 5000, 3000], 2000], '2025-09-08': [[20000, 10000, 5000], 3000],
  '2025-10-06': [[20000, 10000, 8000, 3000, 3000], 3000], '2025-11-07': [[30000, 20000, 10000, 8000, 5000], 3000], '2025-12-08': [[30000, 20000, 10000, 8000, 7000], 3000],
  '2026-01-23': [[20000, 10000, 7000, 5000, 3000], 3000, 6000],
  // 2026年2月〜：morickの指示で「1位2万・2位1万・3位8千・4位5千・ベスグロ3千、貯金5千以上」を人数から計算（足りない回は貯金5千を残して比例で減らす）
  '2026-02-20': [[20000, 10000, 8000, 5000], 3000, 5000],
  '2026-03-23': [[20000, 10000, 8000, 5000], 3000, 8000],
  '2026-04-17': [[20000, 10000, 8000, 5000], 3000, 20000],
  '2026-05-22': [[20000, 8000, 6000, 4000], 2000, 5000],
  '2026-06-15': [[20000, 10000, 8000, 5000], 3000, 5000],
  '2026-07-27': [[20000, 10000, 8000, 5000], 3000, 14000],
  '2026-08-10': [[12000, 4000, 3000, 2000], 1000, 5000],
  '2026-10-26': [[17000, 7000, 5000, 3000], 2000, 5000],
  '2026-11-13': [[15000, 6000, 5000, 3000], 2000, 5000],
  '2026-12-11': [[20000, 10000, 8000, 5000], 3000, 8000]
};
function seedPrizes() {
  // 入れた回の日付を覚えておき、同じ回には二度と入れない（あとで幹事が直した値を上書きしない）
  const done = jsonSetting('賞金の初期値済み', []); const R = rows('events');
  const todo = R.map((r, i) => [r, i]).filter(([r]) => PRIZE_SEED[ymd(r[1])] && done.indexOf(ymd(r[1])) < 0);
  if (!todo.length) return;
  ensureCols(); const sh = sheet('events');
  todo.forEach(([r, i]) => {
    const d = ymd(r[1]), v = PRIZE_SEED[d]; done.push(d);
    if (r[5] === true || r[5] === '中止') return;
    if (pzList(r[3]).length && !pzBroken(r[3])) return;
    sh.getRange(i + 2, 4).setNumberFormat('@').setValue(v[0].join(','));
    if (v[2] && !num(r[4])) sh.getRange(i + 2, 5).setValue(v[2]);
    if (!num(r[11])) sh.getRange(i + 2, 12).setValue(v[1]);
  });
  setSetting('賞金の初期値済み', JSON.stringify(done));
}
function annualPrizes() {
  const o = {}; rows('settings').forEach(r => { const m = String(r[0]).match(/^年間賞金(\d{4})$/); if (m) o[m[1]] = pzList(r[1]); }); return o;
}
// 2025年の年間賞金は過去の記録（積み立て表）で分かっているので直す
function repairPrizes() {
  if (setting('賞金の修復') === '2026-12-25') return;
  const v = setting('年間賞金2025'); if (pzBroken(v) && String(v) === '300002000010000') setSetting('年間賞金2025', '30000,20000,10000');
  setSetting('賞金の修復', '2026-12-25');
}

/* ---------- 通知 ---------- */
function notify(mid, eid, from, to) {
  const ev = load().events.find(e => e.id === eid);
  const when = ev ? `第${ev.no}回 ${+ev.date.slice(5, 7)}/${+ev.date.slice(8)}` : '';
  const text = `【TAGC会 出欠変更】\n${memberName(mid)}さん ${when}\n${ANS[from]} → ${ANS[to]}`;
  try {
    if (setting('メール通知') === 'する' && setting('通知先メール')) {
      MailApp.sendEmail(String(setting('通知先メール')), `TAGC会 出欠変更：${memberName(mid)}さん`, text);
    }
  } catch (e) { console.error(e); }
  try {
    const token = String(setting('LINEチャネルアクセストークン') || '');
    const to2 = String(setting('LINE通知先ユーザーID（カンマ区切り）') || '').split(',').map(s => s.trim()).filter(Boolean);
    if (setting('LINE通知') === 'する' && token && to2.length) {
      to2.forEach(uid => UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
        method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + token },
        payload: JSON.stringify({ to: uid, messages: [{ type: 'text', text }] }), muteHttpExceptions: true,
      }));
    }
  } catch (e) { console.error(e); }
}

// 写真の読み取りを初めて使う前に、Apps Scriptの画面でこの関数を選んで「実行」を1回押し、許可してください。
function setupOcr() {
  if (typeof Drive === 'undefined') throw new Error('左の「サービス」で「Drive API」を追加してください');
  const id = DocumentApp.create('tagc-ocr-test').getId();
  Drive.Files.remove ? Drive.Files.remove(id) : Drive.Files.trash(id);
  Logger.log('準備できました');
}

/* ---------- 当日の参加者チャット ---------- */
// 見られるのは、その回に「参加」と答えた人・組み合わせに入っている人・幹事だけ
function chatSh() { let sh = sheet('chat'); if (!sh) { sh = SpreadsheetApp.getActive().insertSheet(SHEET_NAMES.chat); sh.appendRow(SHEETS.chat); sh.getRange('E:E').setNumberFormat('@'); } return sh; }
function chatCan(q) {
  if (adminOk(q)) return true;
  if (!q.am || !memberOk(q.am, q.ap)) return false;
  const eid = String(q.eid || '');
  return rows('rsvp').some(r => String(r[0]) === eid && String(r[1]) === String(q.am) && r[3] === '参加') || rows('pairing').some(r => String(r[0]) === eid && String(r[4]) === String(q.am));
}
function chatList(eid) {
  const sh = chatSh(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 5).getValues().filter(r => String(r[0]) === String(eid)).slice(-200).map(r => ({ mid: String(r[1]), name: String(r[2]), text: String(r[3]), t: String(r[4]) }));
}
ACTIONS.chatget = function (q) { if (!chatCan(q)) throw new Error('この回に参加する人だけが見られます'); return chatList(q.eid); };
ACTIONS.chatget.light = true;
ACTIONS.chat = function (q) {
  if (!chatCan(q)) throw new Error('この回に参加する人だけが書き込めます');
  const text = String(q.text || '').trim().slice(0, 300); if (!text) throw new Error('メッセージを入れてください');
  const me = q.am && memberOk(q.am, q.ap) ? String(q.am) : '';
  chatSh().appendRow([String(q.eid), me || '幹事', me ? memberName(me) + (adminOk(q) ? '（幹事）' : '') : '幹事', text, new Date().toISOString()]);
  return chatList(q.eid);
};
ACTIONS.chat.light = true;
// 自分の書き込み（幹事は誰のでも）を消す
ACTIONS.chatdel = function (q) {
  if (!chatCan(q)) throw new Error('消せません');
  const admin = adminOk(q), sh = chatSh(), n = sh.getLastRow();
  if (n >= 2) { const v = sh.getRange(2, 1, n - 1, 5).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === String(q.eid) && String(v[i][4]) === String(q.t) && (admin || String(v[i][1]) === String(q.am))) { sh.deleteRow(i + 2); break; } }
  return chatList(q.eid);
};
ACTIONS.chatdel.light = true;

ACTIONS.setChatQ = admin(function (q) {
  const L = (Array.isArray(q.list) ? q.list : []).map(x => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 12);
  setSetting('チャットの定型文', JSON.stringify(L));
});

// 組み合わせの自動作成の設定：組み方（全回）と、同じ組にしたい人（回ごと）
ACTIONS.setPairPref = admin(function (q) {
  if (q.mode === 'mix' || q.mode === 'hc') setSetting('組み方', q.mode);
  if (q.eid) {
    const all = jsonSetting('同じ組の希望', {});
    const L = (Array.isArray(q.req) ? q.req : []).filter(x => Array.isArray(x) && x.length === 2).map(x => [String(x[0]), String(x[1])]).slice(0, 30);
    if (L.length) all[String(q.eid)] = L; else delete all[String(q.eid)];
    setSetting('同じ組の希望', JSON.stringify(all));
  }
});

// 幹事：この回のチャットの書き込みを全部消す
ACTIONS.chatclr = admin(function (q) {
  const sh = chatSh(), n = sh.getLastRow();
  if (n >= 2) { const v = sh.getRange(2, 1, n - 1, 1).getValues(); for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === String(q.eid)) sh.deleteRow(i + 2); }
  return chatList(q.eid);
});
ACTIONS.chatclr.light = true;
