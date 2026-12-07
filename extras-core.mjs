export const monthly = [
  ['딸기 · 설향','500g · 상품',16716,13992,'strawberry-seolhyang-500g'],
  ['양배추','1포기 · 상품',4384,3930,'cabbage-one'],
  ['쌀','10kg · 상품',35208,34457,'rice-10kg'],
  ['배추 · 가을','1포기 · 상품',2710,2677,'fall-napa-one'],
  ['무 · 가을','1개 · 상품',1850,1916,'fall-radish-one'],
  ['양파','1kg · 상품',1982,2217,'onion-1kg'],
];
export const baseline={previous:'2026년 11월',current:'2026년 12월 집계분',checked:'2026-12-07',source:'https://www.kamis.or.kr/customer/price/agricultureRetail/catalogue.do?action=monthly'};
export const sourceUrls={
  emart:'https://www.shinsegaegroupnewsroom.com/e-mart-launches-e-reward-loyalty-program/',
  shinsegaemall:'https://www.shinsegaegroupnewsroom.com/shinsegae-mall-celebrates-launch-as-independent-company/',
  hana:'https://qpay.hanacard.co.kr/MKEVT1010M.web?EVN_SEQ=60689',
  lotte:'https://m.lpoint.com/app/benefit/LWBA400100.do',
  hyundai:'https://www.h-point.co.kr/stack/joy.nhd',
  kb:'https://card.kbcard.com/BON/DVIEW/HBBMCXCRVNEC0001?eventNum=1002814&mainCC=a',
  shinhan:'https://www.shinhancard.com/pconts/html/benefit/event/1237331_2239.html',
};
const dayMS=86400000;
const validWon=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
export function trend(before,now){
  if(!validWon(before)||!validWon(now)||before===0||now===0)return null;
  return {delta:now-before,rate:(now-before)/before*100};
}
export function unitCompare(before,now){
  if(!before||!now||!validWon(before.paid)||!validWon(now.paid)||!Number.isSafeInteger(before.size)||!Number.isSafeInteger(now.size)||before.size<=0||now.size<=0||before.size>1e7||now.size>1e7||before.paid===0)return null;
  const left=BigInt(now.paid)*BigInt(before.size), right=BigInt(before.paid)*BigInt(now.size);
  return {before:before.paid*100/before.size,now:now.paid*100/now.size,direction:left===right?0:left<right?-1:1,rate:Number(left-right)/Number(right)*100};
}
export function hana(day,prior){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isInteger(prior)||prior<0||prior>13)return null;
  const t=Date.parse(day), start=Date.parse('2026-12-01'), end=Date.parse('2026-12-13'), award=Date.parse('2026-12-17'), expires=Date.parse('2026-12-27');
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)return null;
  const remaining=t>end?0:1+Math.round((end-Math.max(t,start))/dayMS);
  if(prior>13-remaining)return null;
  const maximum=prior+remaining;
  const reward=n=>n>=13?5000:n>=7?3000:0;
  return {remaining,maximum,potential:reward(maximum),earned:reward(prior),phase:t<start?'future':t<=end?'join':t<award?'waiting':t<=expires?'redeem':'ended'};
}
