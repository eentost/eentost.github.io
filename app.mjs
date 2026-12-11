import {loadSeoul} from './seoul-feed.mjs';
import {kstDay,daysBetween,state,selectDeals,refund} from './core.mjs';
const $=s=>document.getElementById(s);
const ids=['query','region','channel','period','free','easy','sort','benefitKind'];
const categories=['','편의점','배달·외식','장보기','쇼핑·지역화폐','여행·숙박','멤버십','문화·여가','전국 축제 일정'];
const labels={active:'기간상 이용 가능',future:'예정',ended:'종료',check:'원문 확인'};
const fmt=new Intl.NumberFormat('ko-KR');
const params=new URLSearchParams(location.search);
let strictRegion=params.get('strict_region')==='1',category='',data=null;
function node(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;}
function safeLink(raw){
  try {const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;} catch{return null;}
}
function card(d,day){
  const a=node('article','card');a.dataset.kind=d.kind;
  const content=node('div','deal-content');a.append(content);
  const m=node('div','meta');m.append(node('span','',d.category),node('span','badge',labels[state(d,day)]));content.append(m);
  content.append(node('h3','',d.title),node('p','benefit',d.benefit),node('p','minor',[d.region,d.channel,d.place].filter(Boolean).join(' · ')));
  content.append(node('p','minor',d.evergreen?'상시 안내 · 방문 전 운영 확인':d.start&&d.end?d.start+' ~ '+d.end:d.end?'안내상 사용 기한 '+d.end:'공식 일정 확인'));
  if(Number.isInteger(d.min_spend))content.append(node('p','minor','공식 최소 구매 조건 '+fmt.format(d.min_spend)+'원'));
  if(d.conditions?.length){const t=node('ul','tags');for(const x of d.conditions)t.append(node('li','',x));content.append(t);}
  content.append(node('p','steps',d.steps));
  if(d.note)content.append(node('p','minor',d.note));
  if(d.kind==='refund'&&Number.isFinite(d.cap)){
    const detail=node('details');const calc=node('div','calc');
    const label=node('label','','예상 결제금액 (원)');
    const input=node('input');input.type='number';input.min='0';input.max='1000000000';input.inputMode='numeric';input.placeholder='예: 50000';label.append(input);
    const output=node('output','','금액을 입력해 주세요.');
    input.addEventListener('input',()=>{const x=input.value===''?null:refund(input.valueAsNumber,d.percent,d.cap);output.textContent=x===null?'유효한 정수 금액을 입력해 주세요.':'예상 환급 '+fmt.format(x)+'원 · 조건 충족 시';});
    calc.append(label,output);detail.append(node('summary','','환급액 계산하기'),calc);content.append(detail);
  }
  const url=safeLink(d.url);if(url){const link=node('a','sourceLink','공식 조건 확인');link.href=url;link.target='_blank';link.rel='noopener noreferrer';a.append(link);}
  const merchant=safeLink(d.merchant_url);if(merchant){const link=node('a','sourceInfo deal-secondary','참여 매장 목록');link.href=merchant;link.target='_blank';link.rel='noopener noreferrer';a.append(link);}
  a.append(node('p','sourceInfo deal-date',d.source+' · '+(d.fetched_at?'수집 '+kstDay(new Date(d.fetched_at)):'편집 확인 '+d.reviewed)));
  return a;
}
for(const c of categories){
  const b=node('button','',c||'전체 혜택');b.type='button';b.dataset.category=c;
  b.addEventListener('click',()=>{category=c;render()});$('cats').append(b);
}
function render(){
  for(const b of $('cats').children)b.setAttribute('aria-pressed',String(b.dataset.category===category));
  if(!data)return;
  const day=kstDay(), deals=data.deals;
  const f={category,strictRegion,kind:$('benefitKind').value,q:$('query').value,region:$('region').value,channel:$('channel').value,period:$('period').value,sort:$('sort').value,free:$('free').checked,easy:$('easy').checked};
  for(const [id,query] of [['activeN',{period:'active'}],['soonN',{period:'soon'}],['freeN',{free:true}]]){
    $(id).textContent=fmt.format(selectDeals(deals,query,day).length);
  }
  const list=selectDeals(deals,f,day);
  $('count').textContent='조건에 맞는 혜택 '+fmt.format(list.length)+'건';
  $('sourceGrid').replaceChildren(...(data.coverage||[]).map(([name,mode,detail,url],i)=>{
    const box=node('div','sourceTile');box.append(node('b','',name),node('span','badge',mode),node('p','minor',detail));
    const key=i===0?'seoul_api':i===1?'national_festival':null;
    if(key){const t=data.sources?.[key], stamp=t?.fetched_at?timeKst(t.fetched_at):null;
      box.append(node('p','sourceInfo',t?.status==='ok'&&stamp?'스냅샷 수집 '+stamp+' KST · '+t.count+'건':(stamp?'마지막 성공 '+stamp+' KST · 재확인 필요':'수집 미확인')));}
    const href=safeLink(url);if(href){const a=node('a','sourceInfo','출처 열기');a.href=href;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
    return box;
  }));
  $('cards').replaceChildren(...(list.length?list.map(d=>card(d,day)):[node('p','empty','조건에 맞는 혜택이 없어요. 지역이나 기간을 넓혀 보세요.')]));
}
for(const id of ids)$(id).addEventListener(id==='query'?'input':'change',render);
$('reset').addEventListener('click',()=>{category='';strictRegion=false;for(const id of ids){const x=$(id);if(x.type==='checkbox')x.checked=false;else x.value=id==='sort'?'practical':'';}render();});
const timeKst=x=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(x));
function checkText(s){
  if(!s?.fetched_at)return '공개 데이터 수집 확인 중';
  const dt=new Date(s.fetched_at);
  const t=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(dt);
  if(s.status!=='ok'||Date.now()-dt.getTime()>86400000)return '서울 공개 샘플 마지막 반영 '+t+' KST · 최신 조건은 공식 출처 확인';
  return '서울 공개 샘플 반영 '+t+' KST · 최대 5행 조회';
}
async function load(){
  try{const r=await fetch('./deals.json',{cache:'no-store'});if(!r.ok)throw Error();const latest=await r.json();if(!Array.isArray(latest.deals))throw Error();
    const changed=!data||data.updated_at!==latest.updated_at;data=latest;
    $('fresh').textContent=checkText(data.source);if(changed)render();
    const merged=await loadSeoul(latest);if(merged!==latest&&data===latest){data=merged;$('fresh').textContent=checkText(data.source);render();}
  }catch{$('fresh').textContent='데이터 갱신 실패'+(data?' · 마지막 목록 표시':' · 새로고침 후 다시 확인해 주세요');}
}
const regionParam=params.get('region');
if([...$('region').options].some(o=>o.value===regionParam))$('region').value=regionParam;
$('free').checked=params.get('free')==='1';
category=categories.includes(params.get('category'))?params.get('category'):'';
$('region').addEventListener('change',()=>{if(strictRegion){strictRegion=false;render();}});
render();load();
