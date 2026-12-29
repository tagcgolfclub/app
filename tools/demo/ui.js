/* ===== デモ版の案内と切り替え ===== */
async function demoAs(kind,h){
  $('#pin').hidden=$('#whod').hidden=true;hdOpen=false;
  S.me=DEMO.me;S.mpin=DEMO.mpin;S.pin=kind==='a'?DEMO.pin():'';S.unlocked=!!S.pin;S.admin=kind==='a';save();
  const j=await api(kind==='a'?'checkPin':'get');if(!j){demoTop();return}
  S.admin=kind==='a';save();go(h||(kind==='a'?'admin':'schedule'));demoBar()}
function demoTop(){hdOpen=false;S.me=null;S.mpin='';S.pin='';S.admin=S.unlocked=false;save();go('schedule');demoBar()}
function demoBar(){const on=meOk()||S?.unlocked;$('#demobar').innerHTML=`<div class="db"><b>デモ版</b><span>すべて架空のデータです。入力はこの端末の中だけに残ります。${WISH?'「要望」に書いた文だけは、デモを見た人みんなに見えます。':''}</span></div>${on?`<div class="dbb"><button data-demo="m" aria-pressed="${!S.admin}">メンバー</button><button data-demo="a" aria-pressed="${!!S.admin}">幹事</button><button data-demo="top">試し方</button>${WISH?`<button data-demo="wish" aria-pressed="${view==='wish'}">要望</button>`:''}<button data-demo="reset">最初に戻す</button></div>`:''}`}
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
  ${WISH?`<div class="card"><h3>💡 要望・感想</h3><p class="note" style="margin:0 0 10px">「こんな機能がほしい」「うちの会はルールが違う」など、気づいたことを書いてください。ほかの人の要望も見られます。</p><button type="button" class="btn" data-demo="wish" style="width:100%">要望を書く・見る</button></div>`:''}
  <div class="card"><h3>ログインの流れも試せます</h3><p class="note" style="margin:0 0 8px">実際のアプリでは、名簿にある人だけが名前と4桁の暗証番号でログインします。<br>登録済みの人：青葉 太郎（暗証番号 1234）<br>初めての人：空野 翼（好きな4桁を登録）<br>幹事の合言葉：${esc(DEMO.pin())}</p>
  <button type="button" class="btn s o" data-act="who">名前でログインする</button> <button type="button" class="btn s o" data-act="hadm">幹事の合言葉で入る</button></div>
  <p class="note" style="margin:10px 2px">このデモの中の「今日」は2026年10月1日です。メンバー・成績・賞金・ゴルフ場・天気はすべて見本で、「ANA会」は仮の名前です。航空会社の公式ページではありません。</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-demo]');if(!b)return;const k=b.dataset.demo;
  if(k==='m'||k==='a')demoAs(k);
  else if(k==='top')demoTop();
  else if(k==='wish')go('wish');
  else if(k==='wsend')wishSend(b);
  else if(k==='wlike')wishLike(b.dataset.id);
  else if(k==='ocr')readSheet(null);
  else if(k==='reset'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='もう一度押すと初期化';return}S=null;DEMO.reset();history.replaceState(null,'',location.pathname);location.reload()}});
/* ----- 要望（ここだけは端末の外に保存して、見た人みんなで共有する） ----- */
let WL=null,wErr='',wTx='',wNm='',wBusy=false;
const wLiked=()=>{try{return JSON.parse(localStorage.getItem('golfdemo-liked'))||[]}catch(e){return[]}};
async function wishApi(q){const r=await globalThis.fetch(WISH,q?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(q)}:{});const j=await r.json();if(!j.ok)throw{msg:j.error};WL=j.list;return true}
async function wishLoad(){try{await wishApi();wErr=''}catch(e){wErr='要望を読み込めませんでした。電波の良い所で、もう一度開いてください。'}if(view==='wish')wishList()}
function vWish(){if(!wBusy)wishLoad();
  return`<button class="back" data-go="schedule">‹ 戻る</button><h2>要望・感想</h2>
  <div class="card"><label style="font-weight:700;font-size:14px">ほしい機能・気づいたこと<textarea id="w-tx" rows="4" maxlength="300" placeholder="例：ドラコンとニアピンの記録も残したい" style="width:100%;margin-top:4px">${esc(wTx)}</textarea></label>
  <label style="font-weight:700;font-size:14px;display:block;margin-top:8px">お名前（ニックネーム可・空欄でもよい）<input type="text" id="w-nm" maxlength="20" autocomplete="off" value="${esc(wNm)}" style="width:100%;margin-top:4px"></label>
  <input type="text" id="w-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
  <div class="warn" style="margin-top:10px">書いた文は、このデモを見た人みんなに見えます。本名、電話番号、メールアドレスなどの個人情報や、ほかの人のことは書かないでください。不適切な書き込みは、運営が消すことがあります。</div>
  <button type="button" class="btn" data-demo="wsend" style="width:100%;margin-top:10px">送る</button></div>
  <h2>みんなの要望</h2><div id="w-list">${wishHtml()}</div>`}
function wishHtml(){if(!WL)return`<p class="note">${wErr||'読み込み中…'}</p>`;if(!WL.length)return'<p class="note">まだありません。最初の要望を書いてください。</p>';const L=wLiked();
  return WL.map(w=>{const d=new globalThis.Date(w.t);return`<div class="card"><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(w.text)}</div>${w.reply?`<div class="wrep"><b>運営より</b><br>${esc(w.reply).replace(/\n/g,'<br>')}</div>`:''}<div class="row" style="justify-content:space-between;margin-top:8px"><span class="note">${esc(w.name||'匿名')} ・ ${d.getMonth()+1}/${d.getDate()}</span><button type="button" class="btn s ${L.includes(w.id)?'':'o'}" data-demo="wlike" data-id="${esc(w.id)}" aria-pressed="${L.includes(w.id)}">👍 ほしい ${+w.like||0}</button></div></div>`}).join('')}
function wishList(){const e=$('#w-list');if(e)e.innerHTML=wishHtml()}
async function wishSend(b){wTx=$('#w-tx').value.trim();wNm=$('#w-nm').value.trim();if(wTx.length<3){toast('要望を入れてください');return}
  b.disabled=wBusy=true;b.textContent='送っています…';
  try{await wishApi({action:'add',text:wTx,name:wNm,hp:$('#w-hp').value});wTx='';if($('#w-tx'))$('#w-tx').value='';toast('要望を送りました。ありがとうございます');wishList()}
  catch(e){toast(e.msg||'送れませんでした。もう一度お試しください','err')}
  wBusy=false;b.disabled=false;b.textContent='送る'}
async function wishLike(id){if(wBusy)return;wBusy=true;const L=wLiked(),off=L.includes(id);
  try{await wishApi({action:'like',id,off});try{localStorage.setItem('golfdemo-liked',JSON.stringify(off?L.filter(x=>x!==id):[...L,id]))}catch(e){}wishList()}catch(e){toast(e.msg||'送れませんでした。もう一度お試しください','err')}wBusy=false}
document.addEventListener('input',e=>{if(e.target.id==='w-tx')wTx=e.target.value;if(e.target.id==='w-nm')wNm=e.target.value});
