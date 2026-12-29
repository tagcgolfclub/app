/* ===== デモ版の案内と切り替え ===== */
async function demoAs(kind,h){
  $('#pin').hidden=$('#whod').hidden=true;hdOpen=false;
  S.me=DEMO.me;S.mpin=DEMO.mpin;S.pin=kind==='a'?DEMO.pin():'';S.unlocked=!!S.pin;S.admin=kind==='a';save();
  const j=await api(kind==='a'?'checkPin':'get');if(!j){demoTop();return}
  S.admin=kind==='a';save();go(h||(kind==='a'?'admin':'schedule'));demoBar()}
function demoTop(){hdOpen=false;S.me=null;S.mpin='';S.pin='';S.admin=S.unlocked=false;save();go('schedule');demoBar()}
function demoBar(){const on=meOk()||S?.unlocked;$('#demobar').innerHTML=`<div class="db"><b>デモ版</b><span>すべて架空のデータです。入力はこの端末の中だけに残ります。</span></div>${on?`<div class="dbb"><button data-demo="m" aria-pressed="${!S.admin}">メンバー画面</button><button data-demo="a" aria-pressed="${!!S.admin}">幹事画面</button><button data-demo="top">試し方</button><button data-demo="reset">最初に戻す</button></div>`:''}`}
function vLogin(){const st=(n,t,b)=>`<div class="hs"><div class="hn">${n}</div><div><b>${t}</b><p>${b}</p></div></div>`;
  return`<div class="card" style="margin-top:16px;text-align:center"><h3 style="font-size:20px">ゴルフ会アプリ デモ版</h3>
  <p class="note" style="margin:0 0 14px">月例ゴルフ会の出欠・組み合わせ・成績・お金の管理をまとめたアプリです。ログインなしで、両方の画面を自由に触れます。</p>
  <button type="button" class="btn" data-demo="m" style="width:100%">メンバーとして試す</button>
  <button type="button" class="btn" data-demo="a" style="width:100%;margin-top:10px;background:var(--gold);border-color:var(--gold);color:#1b1500">幹事として試す</button></div>
  <div class="card"><h3>おすすめの試し方</h3>
  ${st(1,'メンバー画面で「参加」を押す','次回（10月16日）の出欠です。答えると、参加者チャットも使えるようになります。')}
  ${st(2,'幹事画面で組み合わせを作る','「組み合わせを作る」→「自動作成」。メンバーのトップに組み合わせ表が出ます。')}
  ${st(3,'第21回の成績を見る','「成績」タブで順位・ポイント・賞金が見られます。幹事は入力や修正もできます。')}
  ${st(4,'年間ポイントとランキングを見る','「成績」タブの「年間ポイント」「いろいろランキング」です。')}</div>
  <div class="card"><h3>ログインの流れも試せます</h3><p class="note" style="margin:0 0 8px">実際のアプリでは、名簿にある人だけが名前と4桁の暗証番号でログインします。<br>登録済みの人：青葉 太郎（暗証番号 1234）<br>初めての人：空野 翼（好きな4桁を登録）<br>幹事の合言葉：${esc(DEMO.pin())}</p>
  <button type="button" class="btn s o" data-act="who">名前でログインする</button> <button type="button" class="btn s o" data-act="hadm">幹事の合言葉で入る</button></div>
  <p class="note" style="margin:10px 2px">このデモの中の「今日」は2026年10月1日です。メンバー・成績・賞金・ゴルフ場・天気はすべて見本で、「ANA会」は仮の名前です。航空会社の公式ページではありません。</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-demo]');if(!b)return;const k=b.dataset.demo;
  if(k==='m'||k==='a')demoAs(k);
  else if(k==='top')demoTop();
  else if(k==='ocr')readSheet(null);
  else if(k==='reset'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='もう一度押すと初期化';return}S=null;DEMO.reset();history.replaceState(null,'',location.pathname);location.reload()}});
