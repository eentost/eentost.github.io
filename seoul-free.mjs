import {loadSeoul} from './seoul-feed.mjs';
import {kstDay} from './core.mjs';
const $=s=>document.getElementById(s);
const range=$('seoulRange');
let data;
function item(tag,text){
 const el=document.createElement(tag);el.textContent=text;return el;
}
function render(){
 if(!data)return;
 const today=kstDay();
 const candidates=data.deals.filter(d=>d.region==='서울'&&d.kind==='free'&&d.origin==='seoul_api'&&d.end>=today&&(range.value!=='today'||d.start<=today)).sort((a,b)=>a.start.localeCompare(b.start));
 const checked=data.sources?.seoul_api?.fetched_at;
 const dt=checked?new Date(checked):null;
 const label=dt&&Number.isFinite(dt.getTime())?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'}).format(dt)+' KST':'미확인';
 $('seoulState').textContent='공개 샘플 마지막 반영: '+label+' · 표시 후보 '+candidates.length+'건 · 실시간 잔여석 미확인';
 const list=$('seoulCandidates');list.replaceChildren();
 if(!candidates.length){list.append(item('p','이 날짜의 공개 샘플에는 표시할 무료 후보가 없습니다. 서울 전체에 행사가 없다는 뜻은 아닙니다. 주말판이나 서울문화포털을 확인하세요.'));return;}
 for(const d of candidates){
  const card=item('article','');card.className='extra-card';
  card.append(item('h3',d.title),item('p',d.start+' ~ '+d.end+' · '+[d.district,d.place].filter(Boolean).join(' · ')),item('p','이 행사 확인일 '+(d.fetched_at?kstDay(new Date(d.fetched_at)):'미확인')+' · 운영 시간·예약·체험 비용은 원문 확인'));
  try{const u=new URL(d.url);if(u.protocol==='https:'&&u.hostname==='culture.seoul.go.kr'){const a=item('a','공식 행사 안내');a.href=u.href;card.append(a);}}catch{}
  list.append(card);
 }
}
range.addEventListener('change',render);
try{const r=await fetch('./deals.json');if(!r.ok)throw Error();data=await r.json();if(!Array.isArray(data.deals)||!data.sources)throw Error();render();const merged=await loadSeoul(data);if(merged!==data){data=merged;render();}}
catch{$('seoulState').textContent='공개 행사 목록을 읽지 못했습니다. 위 주말판 또는 공식 출처를 확인하세요.';}
