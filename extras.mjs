import {shopLink} from './shop-links.mjs';
import {kstDay} from './core.mjs';
import {monthly,baseline,sourceUrls,trend,unitCompare,hana} from './extras-core.mjs';
const $=s=>document.getElementById(s);
const fmt=new Intl.NumberFormat('ko-KR');
const won=n=>fmt.format(n)+'원';
const pct=n=>(n>0?'+':'')+n.toFixed(1).replace('-0.0','0.0')+'%';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const link=(label,url)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
function renderPrices(){
  const mode=$('trendFilter').value;
  const list=$('prices');list.replaceChildren();
  if($('trendDate').textContent==='')$('trendDate').textContent=`${baseline.checked} 확인 · ${baseline.current} vs ${baseline.previous} 평균`;
  const sorted=monthly.map(([name,unit,before,now,id])=>({name,unit,before,now,id,...trend(before,now)})).filter(x=>mode==='all'||(mode==='lower'?x.delta<0:x.delta>0)).sort((a,b)=>a.rate-b.rate);
  for(const x of sorted){
    const item=node('article',null,'extra-card price-card');
    const header=node('header',null,'price-header');const chart=node('div',null,'price-chart');
    const cap=node('p',null,'extra-cap');cap.append(node('span',x.unit),node('strong',pct(x.rate),x.delta<0?'cheaper':'dearer'));
    header.append(cap,node('h3',x.name),node('p',`${won(Math.abs(x.delta))} ${x.delta<0?'하락':'상승'}`,'extra-delta'));
    for(const [label,value] of [['11월 평균',x.before],['12월 집계분',x.now]]){
      const row=node('div',null,'bar-row');
      const bar=node('meter');bar.min=0;bar.max=Math.max(x.before,x.now);bar.value=value;bar.setAttribute('aria-label',label+' '+won(value));row.append(node('span',label),bar,node('strong',won(value)));chart.append(row);
    }
    item.append(header,chart);
    const shop=shopLink(x.id,{siteOrigin:location.origin});
    if(shop){
      const actions=node('div',null,'shop-actions');
      actions.append(node('p',shop.title,'shop-name'));
      if(shop.note)actions.append(node('p',shop.note,'extra-note'));
      if(shop.affiliate)actions.append(node('p','이 링크를 통한 구매가 제휴 실적으로 인정되면 생활딜에 수수료가 지급됩니다.','extra-note'));
      const buy=link(shop.merchant+(shop.affiliate?' 제휴 구매':shop.direct?' 상품 정보 보기':'에서 상품 찾기'),shop.href);buy.className='shop-buy';
      buy.setAttribute('aria-label',shop.title+' '+buy.textContent);
      if(shop.affiliate)buy.rel='sponsored noopener noreferrer';
      item.append(actions,buy);
      if(shop.fallback){
        const fallback=link('다른 상품 찾기',shop.fallback);
        fallback.setAttribute('aria-label',x.name+' 이마트몰 다른 상품 찾기');fallback.className='shop-alt';item.append(fallback);
      }
    }
    list.append(item);
  }
}
const offers=[
 ['mission','이마트 e리워드 · 오프라인','적격 결제 3만원마다 스탬프 1개','매장 계산대에서 이마트 앱으로 신세계포인트 적립 또는 이마트페이 결제. 한 번에 6만원이면 2개. 교환 쿠폰은 오프라인 이마트 전용이며 온라인 이마트몰·트레이더스·이마트24는 제외됩니다.','스탬프는 다음 날부터 사용 · 품목과 앱 조건 확인','emart',null],
 ['mission','신세계몰 앱 웰컴 릴레이','앱 로그인 쿠폰과 구매 적립 신청','7만원 이상 10% 쿠폰(최대 5만원). 앱 알림 설정과 적립 신청 후 12월 대상 누적 구매액의 5% 적립(최대 5만원). 이마트몰과 별개이며 중복 적용·적립일은 앱에서 확인하세요.','12월 행사 · 앱에서 발급·신청 일정 확인','shinsegaemall','2026-12-31'],
 ['card','KB국민카드 × 컬리','최대 12,000원 즉시 할인','첫 구매 12,000원 / 최근 3개월 배송완료 이력 없는 고객 10,000원: 2만원 이상. 기존 고객 포함 3,000원: 6만원 이상. 배송비 제외 기준이며 일부 카드·상품 제외, 다른 쿠폰과 중복 불가.','12/31까지 발급 · 다운로드 후 7일 이내 사용','kb','2026-12-31'],
 ['card','신한 나라사랑카드 × 배민','첫 주문 전용 10,000원 쿠폰','신한 나라사랑 체크카드 대상. 카드 신청 때 마케팅 SMS에 동의한 경우 안내 링크 수신. 배민 앱 로그인 및 첫 주문·본인 인증 조건.','12/31까지 등록 · 등록 후 30일 이내 사용','shinhan','2026-12-31'],
 ['mission','신세계 × 하나카드','출석 7회부터 F&B 쿠폰','하나Pay에서 1일 1회 출석. 신백멤버스 및 신세계 제휴 하나카드 필요. 7~12회 3천원, 13회 5천원. 지정 F&B 브랜드 한 곳에서 해당 카드로 1만원 이상 전액 결제.','12/13 출석 마감 · 12/17 10:00 지급 · 12/17~27 사용','hana','2026-12-27'],
 ['mission','롯데 L.POINT','출석·일일 포인트 미션','출석체크와 일일 미션은 앱에서 참여. 적립액·지급 조건은 당일 앱 확인.','앱에서 조건 확인','lotte',null],
 ['mission','현대 H.Point','출첵룰렛·걷기·퀴즈','룰렛과 퀴즈는 포인트, 걷기 미션은 젤리 적립. 고정 금액 할인처럼 계산하지 않습니다.','앱에서 조건 확인','hyundai',null],
];
function renderOffers(){
 const mode=$('extraFilter').value; const list=$('perkCards');list.replaceChildren();
 const day=kstDay();
 for(const [type,title,benefit,conditions,clock,src,end] of offers){
  if(mode!=='all'&&mode!==type)continue;
  const card=node('article',null,'extra-card perk-card');
  const state=end&&day>end?'행사 종료':src==='hana'&&day>'2026-12-13'?'출석 종료':type==='mission'?'출석·미션':'카드 제휴';
  const heading=node('header',null,'perk-heading');heading.append(node('p',state,'extra-tag'),node('h3',title));
  const official=link('공식 조건 확인',sourceUrls[src]);official.className='perk-link';
  card.append(heading,node('p',benefit,'extra-delta perk-benefit'),node('p',conditions,'perk-body'),node('p',clock,'extra-note perk-note'),official);
  list.append(card);
 }
 $('missionTool').hidden=mode==='card';
}
function mission(){
 const day=kstDay(); const input=$('priorVisits');
 const max=day<'2026-12-01'?0:day>'2026-12-13'?13:Math.max(0,Number(day.slice(-2))-1);
 input.max=String(max);
 const total=hana(day,input.value===''?0:Number(input.value));
 if(!total){$('missionResult').textContent='어제까지 출석 횟수를 0~'+max+'회 사이로 입력하세요.';return;}
 const opt=total.phase==='join'||total.phase==='future';
 const amount=opt?total.potential:total.earned;
 const award=amount?won(amount)+' F&B 쿠폰':'F&B 지급 기준 미달';
 $('missionResult').textContent=opt?`오늘 포함 남은 ${total.remaining}회 · 최대 ${total.maximum}회 · ${award}`:`${total.phase==='ended'?'행사 종료':total.phase==='waiting'?'지급 전':'쿠폰함에서 사용 조건 확인'} · 입력 기준 ${award}`;
}
$('priceSource').append(link('aT KAMIS 월간 소매가격 원문',baseline.source));
$('trendFilter').addEventListener('change',renderPrices);
$('extraFilter').addEventListener('change',renderOffers);
$('priorVisits').addEventListener('input',mission);
$('unitForm').addEventListener('submit',event=>{
 event.preventDefault();
 const read=id=>Number($(id).value);
 const unit=$('compareUnit').value;
 const compared=unitCompare({paid:read('oldPrice'),size:read('oldSize')},{paid:read('newPrice'),size:read('newSize')});
 $('unitResult').textContent=compared?`100${unit}당 ${won(Math.round(compared.before))} → ${won(Math.round(compared.now))} · ${compared.direction===0?'동일 단가':pct(compared.rate)}`:'결제액과 용량을 확인하세요.';
});
renderPrices();renderOffers();mission();
