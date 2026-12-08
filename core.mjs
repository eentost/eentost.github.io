export const compact=s=>String(s||'').normalize('NFC').toLowerCase().replace(/\s+/gu,'');
export const kstDay=(time=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(time);
export const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
export function state(d,day){
  if(d.end&&d.end<day)return 'ended';
  if(d.start&&d.start>day)return 'future';
  if(d.kind==='notice'||d.kind==='schedule'||(!d.evergreen&&(!d.start||!d.end)))return 'check';
  if(d.origin==='seoul_api'&&(!d.fetched_at||daysBetween(kstDay(new Date(d.fetched_at)),day)>1))return 'check';
  return 'active';
}
export function selectDeals(deals,f,day){
  const rank={active:0,future:1,check:2,ended:3};
  const q=compact(f.q);
  const deadline=(a,b)=>(a.end||'9999').localeCompare(b.end||'9999');
  return deals.filter(d=>{
    const s=state(d,day);
    if(d.kind==='schedule'&&f.category!=='전국 축제 일정'&&!q)return false;
    if(f.kind&&d.kind!==f.kind)return false;
    if(f.period!=='archive'&&s==='ended')return false;
    if(f.period==='active'&&s!=='active')return false;
    if(f.period==='future'&&s!=='future')return false;
    if(f.period==='soon'&&(s!=='active'||!d.end||daysBetween(day,d.end)>7))return false;
    if(f.region&&d.region!==f.region&&(f.strictRegion||d.region!=='전국'))return false;
    if(f.category&&d.category!==f.category)return false;
    if(f.channel&&d.channel!==f.channel&&d.channel!=='온·오프라인')return false;
    if(f.free&&d.kind!=='free')return false;
    if(f.easy&&d.conditions?.length)return false;
    return !q||compact([d.title,d.place,d.region,d.category,d.channel,d.source,d.benefit,...(d.conditions||[])].join(' ')).includes(q);
  }).sort((a,b)=>f.sort==='deadline'?deadline(a,b):f.sort==='new'?(b.start||'').localeCompare(a.start||''):rank[state(a,day)]-rank[state(b,day)]||deadline(a,b));
}
export function refund(amount,rate,cap){
  if(!Number.isSafeInteger(amount)||amount<0||amount>1e9||!Number.isFinite(rate)||rate<0||rate>100||!Number.isFinite(cap)||cap<0)return null;
  return Math.min(Math.floor(amount*rate/100),cap);
}
