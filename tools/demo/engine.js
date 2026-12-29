/* ===== デモ版：サーバーの代わり（この端末の中だけで動く。外部のデータ保存先には一切つながらない） ===== */
const API='demo:local';
// デモの中の「今日」は 2026年10月1日 に固定（いつ開いても同じ見え方になるように）
class Date extends globalThis.Date{
  constructor(...a){if(a.length)super(...a);else super(Date.now())}
  static now(){const G=globalThis.Date,n=new G(),m=new G(n.getFullYear(),n.getMonth(),n.getDate());return new G(2026,9,1).getTime()+(n.getTime()-m.getTime())}
}
const DEMO=(()=>{
  const SEED=/*SEED*/null,SK='golfdemo-data-v1';
  const clone=o=>JSON.parse(JSON.stringify(o));
  let D=null;
  const pull=()=>{try{const t=localStorage.getItem(SK);if(t){D=JSON.parse(t);return}}catch(e){}if(!D)D=clone(SEED)};
  const push=()=>{try{localStorage.setItem(SK,JSON.stringify(D))}catch(e){}};
  const mk=name=>{const d=()=>D[name];const sh={
    getLastRow:()=>d().length,appendRow:r=>{d().push([...r])},deleteRow:i=>{d().splice(i-1,1)},setFrozenRows(){},
    getRange(a,b,nr=1,nc=1){if(typeof a==='string')return{setNumberFormat(){return this}};
      const cell=(i,j)=>(d()[a-1+i]||[])[b-1+j]??'';
      const set=(i,j,v)=>{const x=d();while(x.length<a+i)x.push([]);x[a-1+i][b-1+j]=v};
      const R={getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>cell(i,j))),getValue:()=>cell(0,0),
        setValues:v=>{v.forEach((r,i)=>r.forEach((x,j)=>set(i,j,x)));return R},setValue:v=>{set(0,0,v);return R},
        clearContent:()=>{for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)if(d()[a-1+i])set(i,j,'');const x=d();while(x.length&&x.at(-1).every(v=>v===''||v==null))x.pop();return R},
        setNumberFormat:()=>R,setFontWeight:()=>R,setBackground:()=>R};return R}};return sh};
  const SpreadsheetApp={getActive:()=>({getSheetByName:n=>D[n]?mk(n):null,insertSheet:n=>{D[n]=[];return mk(n)}})};
  const ContentService={MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})};
  const CC={},CacheService={getScriptCache:()=>({get:k=>CC[k]??null,put:(k,v)=>{CC[k]=v}})},LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
  const MailApp={sendEmail(){}},UrlFetchApp={fetch(){},fetchAll:()=>[]};
  const Utilities={formatDate:(d,tz,f)=>{const p=n=>String(n).padStart(2,'0');return f==='H:mm'?`${d.getHours()}:${p(d.getMinutes())}`:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`}};
  /*GS*/
  // 集計表の写真の読み取り：デモでは写真を使わず、見本のスコアを返す
  ACTIONS.ocrSheet=admin(q=>{const M=rows('members');return(q.ids||[]).map((id,i)=>{const m=M.find(r=>r[0]===id);if(!m)return'';
    const g=74+(+m[2]||18)+[2,-1,5,0,7,-3,3,1,9,-2,4,6][(i*5+id.length)%12],o=Math.floor(g/2)+[0,1,-1,2][i%4];return`${m[1]} ${o} ${g-o} ${g}`}).join('\n')});
  const post=async body=>{await new Promise(r=>setTimeout(r,120));pull();const t=doPost({postData:{contents:body}}).t;push();return{ok:true,json:async()=>JSON.parse(t)}};
  // 天気予報も見本（日付とコースから決まった値を返す）
  const wx=u=>{const p=new URL(u).searchParams,d=p.get('start_date'),h=[...d].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),c=[1,2,0,3][h%4],hr=Array.from({length:24},(_,i)=>i);
    return{ok:true,json:async()=>({daily:{weather_code:[c],temperature_2m_max:[22.4],temperature_2m_min:[14.2],precipitation_probability_max:[[10,20,0,30][h%4]],wind_speed_10m_max:[4.1]},hourly:{time:hr.map(i=>`${d}T${String(i).padStart(2,'0')}:00`),weather_code:hr.map(()=>c),temperature_2m:hr.map(i=>15+Math.max(0,7-Math.abs(13-i))),precipitation_probability:hr.map(()=>10)}})}};
  pull();
  return{post,wx,key:()=>viewKey(),pin:()=>{pull();return String(setting('合言葉'))},me:SEED.me,mpin:SEED.mpin,
    reset(){try{Object.keys(localStorage).filter(k=>k.startsWith('golfdemo-')).forEach(k=>localStorage.removeItem(k))}catch(e){}D=clone(SEED)}};
})();
// 保存先への通信はすべて端末の中で処理する。外に出るのは、ゴルフ場を名前で検索したときの地図データだけ
const fetch=(u,o)=>{u=String(u);if(u===API)return DEMO.post(o.body);
  if(u.startsWith('https://api.open-meteo.com/'))return Promise.resolve(DEMO.wx(u));
  if(/^https:\/\/(geocoding-api\.open-meteo\.com|photon\.komoot\.io|nominatim\.openstreetmap\.org)\//.test(u))return globalThis.fetch(u,o);
  return Promise.reject(new Error('デモでは外部につながりません'))};
