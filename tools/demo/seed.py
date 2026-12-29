"""デモ版の架空データ。乱数の種を固定しているので毎回同じ内容になる。"""
import random
from datetime import date
R = random.Random(2026)
M = [  # 氏名, HC, 60歳以上, 参加しやすさ, 癖(ネットの平均とのずれ)
 ("青葉 太郎",14,0,.95,-.4),("緑川 花子",22,0,.8,.3),("若草 一郎",8,0,.85,.2),("松風 健",5,0,.9,.1),("白砂 誠",18,1,.8,-.3),
 ("朝霧 豊",11,0,.75,.4),("夕凪 薫",26,0,.7,-.2),("春風 学",9,0,.8,.5),("夏木 涼",16,0,.7,0),("秋月 実",12,1,.75,-.5),
 ("冬野 雪子",28,0,.6,.2),("海野 渚",20,0,.6,.6),("山野 大地",3,0,.75,.3),("川瀬 清",15,1,.65,0),("森野 茂",19,1,.6,.7),
 ("丘野 昇",10,0,.6,-.1),("岩清水 剛",7,0,.55,.4),("竹林 直",24,0,.5,-.6),("梅園 幸子",30,0,.45,.5),("桃井 さくら",25,0,.5,0),
 ("桐島 亮",13,0,.55,.8),("柏葉 徹",17,0,.45,.2),("藤棚 聡",21,1,.4,.9),("萩野 恵",23,0,.35,.3),("楓山 光",6,0,.4,.6),
 ("葦原 修",27,1,.3,.4),("月岡 望",12,0,.3,1),("空野 翼","",0,0,0)]
C = [("デモの森カントリークラブ","千葉県市原市",35.40,140.14),("サンプルヒルズゴルフ倶楽部","茨城県笠間市",36.34,140.25),("見本の丘カントリークラブ","千葉県君津市",35.25,140.00),
 ("デモレイクゴルフクラブ","茨城県石岡市",36.19,140.28),("サンプル海岸ゴルフリンクス","千葉県茂原市",35.43,140.29),("見本高原カントリー倶楽部","埼玉県比企郡鳩山町",35.98,139.33)]
D = ["2025-01-10","2025-02-14","2025-03-14","2025-04-11","2025-05-16","2025-06-13","2025-07-11","2025-08-08","2025-09-12","2025-10-10","2025-11-14","2025-12-12",
     "2026-01-16","2026-02-13","2026-03-13","2026-04-10","2026-05-15","2026-06-12","2026-07-10","2026-08-07","2026-09-11","2026-10-16","2026-11-13","2026-12-11"]
RAIN = {3:8.2, 6:12.5, 9:2.4, 14:3.1, 18:9.6, 21:1.8}
ME, MPIN, PIN = "m1", "1234", "5678"
TM = ["9:10","9:18","9:25","9:33"]

def groups(ids, eid):
    n = -(-len(ids)//4); b, x = divmod(len(ids), n); half = -(-n//2); out = []; k = 0
    for g in range(n):
        for i in ids[k:k+b+(g < x)]:
            out.append([eid, g+1, "OUT" if g < half else "IN", TM[g if g < half else g-half], i, M[int(i[1:])-1][0], M[int(i[1:])-1][1]])
        k += b+(g < x)
    return out

def build(SH, SN):
    T = {SN[k]: [list(v)] for k, v in SH.items()}
    a = lambda k, r: T[SN[k]].append(r)
    ids = [f"m{i+1}" for i in range(len(M))]
    for i, m in zip(ids, M):
        a("members", [i, m[0], m[1], "初" if m[1] == "" else "", "○" if m[2] else "", "", "" if m[1] == "" else f"demo:{i}:{MPIN}"])
    wx = {}
    for n, d in enumerate(D, 1):
        eid = f"e{n}"; y = int(d[:4]); cancel = n == 19; done = n <= 21
        ev = [eid, d, C[(n-1) % 6][0], "", "", "中止" if cancel else "", 2 if d[5:7] == "12" else "", "", "", "", "", ""]
        if done and not cancel:
            P = [i for i, m in zip(ids, M) if R.random() < m[3]]
            if n in (1, 21) and ME not in P: P.insert(0, ME)
            S = sorted(P, key=lambda i: M[int(i[1:])-1][1])
            for r in groups(S, eid): a("pairing", r)
            rs = []
            for i in P:
                hc, bias = M[int(i[1:])-1][1], M[int(i[1:])-1][4]
                g = round(72+hc+3+bias+(2 if n in RAIN else 0)+R.gauss(0, 3+hc*.13)); back = g//2+R.randint(-3, 3)
                rs.append((g-hc, hc, back, i, g))
            rs.sort()
            for p, (net, hc, back, i, g) in enumerate(rs, 1):
                a("results", [eid, d, p, i, M[int(i[1:])-1][0], g, hc, net, back, ""])
                a("rsvp", [eid, i, M[int(i[1:])-1][0], "参加", d]); a("paid", [eid, i, M[int(i[1:])-1][0], 3000, d])
            for i in ids[:-1]:
                if i not in P and R.random() < .8: a("rsvp", [eid, i, M[int(i[1:])-1][0], "不参加", d])
            pz = [15000, 8000, 5000, 3000]; bg = 2000; tot = 3000*len(P)
            ev[3] = ",".join(map(str, pz)); ev[11] = bg; ev[4] = tot-sum(pz)-bg
            low = min(r[4] for r in rs); W = [r[3] for r in rs[:4]]+[r[3] for r in rs if r[4] == low]
            W = list(dict.fromkeys(W)); ev[10] = ",".join(W[:-1] if n == 21 else W)   # 第21回は1人だけ未渡しにしておく
            mm = RAIN.get(n, 0)
            wx[eid] = {"c": 61 if mm else R.choice([0,1,2,3,2]), "p": mm, "pp": mm, "t": [6,8,13,19,23,26,31,33,29,22,16,10][int(d[5:7])-1]+R.randint(-2,2), "w": R.randint(8, 24)}
        a("events", ev)
    ans = {22: ("yn yyyyny ymynyy yyn n  ym", ), 23: ("  y y  n  y   y           ", )}
    for n, (s,) in ans.items():
        for i, c in zip(ids[1:], s):
            if c != " ": a("rsvp", [f"e{n}", i, M[int(i[1:])-1][0], {"y":"参加","n":"不参加","m":"未定"}[c], "2026-09-28"])
    a("log", ["2026-09-30T10:20:00Z", "m3", "若草 一郎", "e22", "参加", "不参加", ""])
    for t, i, x in [("2026-09-29T11:02:00Z","m4","10月もよろしくお願いします！"),("2026-09-29T11:10:00Z","m5","乗り合わせできる方いますか？"),("2026-09-29T11:24:00Z","m7","市原方面なら乗れますよ🚗"),("2026-09-30T02:15:00Z","m5","助かります🙏")]:
        a("chat", ["e22", i, M[int(i[1:])-1][0], x, t])
    import json
    st = {"合言葉": PIN, "閲覧用の合言葉": "demo", "最初の回の番号": 1, "メール通知": "しない", "LINE通知": "しない", "通知先メール": "", "出場費": "3000", "年間賞金2025": "30000,20000,10000,5000,3000", "組み方": "hc",
      "コース情報": {n: {"url": "", "addr": ad, "lat": la, "lon": lo, "phone": ""} for n, ad, la, lo in C}, "過去の天気": wx,
      "お知らせ": [{"id":"n1","date":"2026-09-14T03:00:00Z","text":"第21回おつかれさまでした。成績と年間ポイントを更新しました。"},{"id":"n2","date":"2026-09-29T03:00:00Z","text":"10月の回の出欠を受付中です。締切は10月2日です。\n集合は8:10、クラブハウス前でお願いします。"}]}
    for k, v in st.items(): a("settings", [k, v if not isinstance(v, (dict, list)) else json.dumps(v, ensure_ascii=False)])
    T["me"], T["mpin"] = ME, MPIN
    return T
