const FEED='https://raw.githubusercontent.com/eentost/eentost.github.io/master/seoul-auto.json';
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const LINK=/^https:\/\/culture\.seoul\.go\.kr\/culture\/culture\/cultureEvent\/view\.do\?cultcode=\d{1,10}&menuNo=\d{1,10}$/;
export function mergeSeoul(base, feed){
 const source=feed?.source, rows=feed?.deals;
 if(source?.status!=='ok'||source.scope!=='sample'||!Array.isArray(rows)||rows.length<1||rows.length>120||rows.length!==source.count)return base;
 const stamp=Date.parse(source.fetched_at), prev=Date.parse(base.sources?.seoul_api?.fetched_at);
 if(!Number.isFinite(stamp)||(Number.isFinite(prev)&&stamp<=prev))return base;
 const kept=base.deals.filter(r=>r.origin!=='seoul_api');
 const ids=new Set(kept.map(r=>r.id));
 for(const row of rows){
  if(row?.origin!=='seoul_api'||row.kind!=='free'||row.region!=='서울'||!/^seoul-[a-f0-9]{16}$/.test(row.id)||ids.has(row.id)||typeof row.title!=='string'||!DAY.test(row.start)||!DAY.test(row.end)||row.start>row.end||!LINK.test(row.url))return base;
  ids.add(row.id);
 }
 return {...base,source,sources:{...base.sources,seoul_api:source},updated_at:Date.parse(base.updated_at)>stamp?base.updated_at:source.fetched_at,deals:[...kept,...rows]};
}
export async function loadSeoul(base){
 try{
  const signal=typeof AbortSignal.timeout==='function'?AbortSignal.timeout(4500):undefined;
  const r=await fetch(FEED,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(r.ok)return mergeSeoul(base,await r.json());
 }catch{}
 return base;
}
