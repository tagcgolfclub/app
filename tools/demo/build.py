#!/usr/bin/env python3
"""デモ版(demo/)を、本番の index.html と gas/Code.gs から作り直す:  python3 tools/demo/build.py
本番の画面と処理をそのまま使い、保存先だけを端末の中の架空データに置き換える。置き換え箇所が見つからなければ止まる。"""
import json, re, pathlib, sys
H = pathlib.Path(__file__).parent; ROOT = H.parent.parent; sys.path.insert(0, str(H)); import seed
NAME = "ANA会"
WISH = (H/"wish-url.txt").read_text("utf8").strip() if (H/"wish-url.txt").exists() else ""   # 要望の保存先（デモ専用）。空なら要望の画面は出ない
h = (ROOT/"index.html").read_text("utf8"); g = (ROOT/"gas/Code.gs").read_text("utf8")

def sub(s, a, b, n=1):
    c = s.count(a); assert c == n if n else c, f"{c}件: {a[:70]}"
    return s.replace(a, b)
def rsub(s, p, b, n=1, f=re.S):
    r, c = re.subn(p, lambda m: b, s, flags=f); assert c == n, f"{c}件: {p[:70]}"
    return r

# --- サーバー側の処理：初期データ（実在の名前・コース・賞金）を取り除く
g = rsub(g, r"/\* -+ 初期設定.*?(?=/\* -+ 共通)", "")
g = rsub(g, r"const ALIAS = \{.*?\};", "const ALIAS = {};")
g = rsub(g, r"const COURSE_SEED = .*?\n(?=function seedCourses)", "const COURSE_SEED = {};\n")
g = rsub(g, r"const PRIZE_SEED = \{.*?\n\};", "const PRIZE_SEED = {};")
g = rsub(g, r"function repairPrizes\(\) \{.*?\n\}", "function repairPrizes() {}")
g = rsub(g, r"ACTIONS\.ocrSheet = .*?\n\}\);\n", "")
g = rsub(g, r"// 写真の読み取りを初めて使う前に.*?\n\}\n", "")
g = rsub(g, r"function notify\(.*?\n\}\n", "function notify() {}\n")
g = rsub(g, r"// 天気の取得が動かないときに.*?\n(function setupWeather[^\n]*\n)", "")
g = rsub(g, r"function hashPin\([^\n]*", "function hashPin(mid, pin) { return 'demo:' + mid + ':' + pin; }")
SH = dict((k, re.findall(r"'([^']*)'", v)) for k, v in re.findall(r"^  (\w+):\s*\[(.*?)\],$", g, re.M))
SN = dict(re.findall(r"(\w+): '([^']*)'", re.search(r"const SHEET_NAMES = \{(.*?)\};", g).group(1)))
g = re.sub(r"^\s*//.*\n", "", re.sub(r"/\*.*?\*/", "", g, flags=re.S), flags=re.M)

eng = (H/"engine.js").read_text("utf8")
eng = sub(eng, "/*SEED*/null", json.dumps(seed.build(SH, SN), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))
eng = sub(eng, "/*GS*/", g)

# --- 画面側
h = rsub(h, r"const API='[^']*';const BONUS_FROM=2026;", "const BONUS_FROM=2025;")
h = sub(h, "<script>\n{\n", "<script>\n{\n"+eng.replace("</script", "<\\/script")+"\n")
h = sub(h, "const PK='tagc-prefs-v1';", f"const WISH={json.dumps(WISH)};const PK='tagc-prefs-v1';")
h = sub(h, "else if(h==='help'){view='help';arg=null}", "else if(h==='help'){view='help';arg=null}else if(h==='wish'&&WISH){view='wish';arg=null}")
h = sub(h, "help:vHelp,schedule", "help:vHelp,wish:vWish,schedule")
h = sub(h, "view==='help'?vHelp():vLogin()", "view==='help'?vHelp():view==='wish'?vWish():vLogin()")
h = sub(h, "const PK='tagc-prefs-v1';", "const PK='golfdemo-prefs-v1';")
h = rsub(h, r"let K='';try\{K=localStorage.*?location\.hash\)\}\}\n", "let K=DEMO.key();\n")
h = sub(h, "try{localStorage.setItem('tagc-key',K)}catch(x){}", ""); h = sub(h, "try{localStorage.setItem('tagc-key',K)}catch(e){}", "")
h = rsub(h, r"const CSEED=\{.*?\};?\n", "const CSEED={};\n")
h = rsub(h, r"function vLogin\(\)\{.*?</div></div>`\}\n", (H/"ui.js").read_text("utf8"))
h = sub(h, "function render(){\n  hdMe();", "function render(){\n  hdMe();demoBar();")
h = sub(h, '<header><div class="hw">', '<div id="demobar" role="note"></div>\n<header><div class="hw">')
h = sub(h, "</style>\n</head>", """#demobar{background:#0a1f44;color:#fff;font-size:13px;padding:8px 16px}
.db,.dbb{max-width:720px;margin:auto;display:flex;gap:8px;align-items:center}.db b{flex:none;background:#e3b21b;color:#1b1500;border-radius:6px;padding:1px 8px;white-space:nowrap}
.dbb{margin-top:8px;flex-wrap:wrap}.dbb button{flex:1 1 auto;min-height:36px;border:1px solid #4f6da3;background:transparent;color:#fff;border-radius:8px;padding:4px 6px;white-space:nowrap}
.dbb button[aria-pressed=true]{background:#e3b21b;border-color:#e3b21b;color:#1b1500;font-weight:700}body.inchat #demobar{display:none}#w-tx{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}.wrep{margin-top:8px;padding:8px 12px;border-radius:10px;background:var(--g2)}
header{border-bottom:4px solid #00a5e3}.side.in{background:#0284c7!important;color:#fff!important}.gc li.me{color:light-dark(#13448f,#8fc4f5)}.tee.b{background:light-dark(#1e40af,#5b8def)!important;border-color:light-dark(#1e40af,#5b8def)!important}
</style>
</head>""")
h = sub(h, '<meta name="viewport"', '<meta name="robots" content="noindex,nofollow">\n<meta name="viewport"')
h = re.sub(r'(href="#chat-\$\{(?:n|e)\.no\}") target="_blank" rel="noopener"', r"\1", h)
h = sub(h, "window.close();setTimeout(()=>{location.hash='event-'+b.dataset.no},250)", "location.hash='event-'+b.dataset.no")
# 写真の読み取り：写真は使わない（端末の外にも出さない）
h = rsub(h, r"const blob=await shrink\(f\);const e=ev\(d\.no\);\n.*?\n", "const e=ev(d.no);await new Promise(r=>setTimeout(r,900));\n")
h = sub(h, "api('ocrSheet',{image:img})", "api('ocrSheet',{ids:d.rows.map(r=>r.id)})")
h = sub(h, "写真を読み取っています…（10〜30秒ほどかかります）", "写真を読み取っています…")
h = sub(h, "人分のスコアを読み取りました。紙と見比べて確認してください。`", "人分のスコアを読み取りました。（デモのため、写真の中身は使わず見本のスコアを入れています）`")
h = sub(h, '<input type="file" id="ocr" accept="image/*" hidden></div>', '<input type="file" id="ocr" accept="image/*" hidden><button type="button" class="btn s o" data-demo="ocr">写真なしで試す</button></div>')
h = sub(h, "toast('通知先を保存しました')", "toast('通知先を保存しました（デモでは送られません）')")
# 「組み合わせを作る」は、直前に見ていた回ではなく必ず次の回を開く
h = sub(h, """'data-go="pairing"','',n&&!n.pairing""", """n?`data-act="openpair" data-no="${n.no}"`:'data-go="pairing"','',n&&!n.pairing""")
# この会だけの事情が書かれた文を外す
h = sub(h, '<p class="note">2024年の記録はポイントだけなので、スコアのランキングには入っていません。</p>', "")
h = sub(h, """${y<2025?'<p class="note">2024年の記録はポイントだけなので、平均スコアは出ません。</p>':''}""", "")
h = sub(h, "（2024年は2,000円で計算しています）", ""); h = sub(h, "e.season<=2024?2000:", "")
h = rsub(h, r'<div class="card"><h3>過去の記録の取り込み</h3>.*?hidden>`\}</div>\n', "")
h = rsub(h, r"let imp=null;\ndocument\.addEventListener\('change'.*?render\(\)\}\)\}\);\n", "let imp=null;\n")
h = h.replace("tagc-history", "golfdemo-history")
h = h.replace("TAGC会", NAME)
h = sub(h, f"<title>{NAME}</title>", f"<title>{NAME}（デモ版）</title>")
h = sub(h, f'content="{NAME}">', f'content="{NAME}デモ">')

# --- 配色：ANAらしい青系に置き換える（本番の緑は変えない）。公式ロゴや機体のマークは使わない
BLUE = {"0f5132":"13448f","7fd3a3":"8fc4f5","1f7a4d":"2a66b8","e3efe6":"e4eefa","1b3326":"17294a","f4f6f2":"f3f6fa","0c1410":"0a111c","15201a":"131d2d","14201a":"111b2b","e8efe9":"e7edf6",
        "5d6b62":"5a6779","9aaba0":"9aaabf","dfe5dd":"dbe3ee","26332b":"25334a","cfe3d6":"c9dcf3","3d6b52":"3d5f92","e5e9e6":"e3e8ef","9aa59e":"98a3b3","8c9a91":"8a97a9",
        "5cc48a":"8fd0f5","2ea66a":"3d8fd6","23905b":"2a74c0","1a6e47":"1d59a8"}
for a, b in BLUE.items():
    h, c = re.subn(rf"(?i)(#|%23){a}\b", rf"\g<1>{b}", h); assert c, a

bad = re.findall(r"(?i).{20}(?:tagc|script\.google|macros/s/|実在).{20}", h.replace(json.dumps(WISH), "") if WISH else h)
assert not bad, bad
out = ROOT/"demo"; out.mkdir(exist_ok=True); (out/"index.html").write_text(h, "utf8")
(out/"manifest.json").write_text(json.dumps({"name": f"{NAME}（デモ版）", "short_name": f"{NAME}デモ", "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#13448f", "theme_color": "#13448f", "lang": "ja", "icons": [{"src": f"icon-{s}.png", "sizes": f"{s}x{s}", "type": "image/png"} for s in (192, 512)]}, ensure_ascii=False), "utf8")
print("demo/index.html", len(h))
