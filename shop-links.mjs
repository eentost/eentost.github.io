import {kstDay} from './core.mjs';
// Editorial product links. A listing is not the source of the KAMIS survey value.
export const productLinks=Object.freeze({
 'strawberry-seolhyang-500g': {item:'1000633247140',siteNo:'7009',salestrNo:'2551',directThrough:'2026-12-09',title:'유명산지 설향 딸기 500g 1팩',search:'설향 딸기 500g 1팩'},
 'cabbage-one': {title:'양배추 1통',search:'양배추 1통'},
 'rice-10kg': {title:'쌀 10kg',search:'쌀 10kg'},
 'fall-napa-one': {item:'1000021228186',title:'손질 배추 1통',search:'배추 1통',note:'가을배추 여부는 상품 상세에서 확인하세요.'},
 'fall-radish-one': {item:'1000632833573',siteNo:'7009',salestrNo:'2551',title:'무 1입',search:'무 1입',note:'가을무 여부는 상품 상세에서 확인하세요.'},
 'onion-1kg': {title:'양파 1kg',search:'양파 1kg'},
});

// Populate only with publisher-approved URLs for the exact listing, after the
// approved site and merchant scope have been verified. No secrets go here.
export const affiliateLinks=Object.freeze({});
const merchant='https://emart.ssg.com';
const trackingHosts=new Set(['click.linkprice.com']);
function affiliateUrl(record,sku,origin){
 if(!record||record.state!=='approved'||record.provider!=='linkprice'||record.merchantItemId!==sku||record.siteOrigin!==origin)return null;
 try{
  const url=new URL(record.url);
  if(url.protocol!=='https:'||url.port||url.username||url.password||!trackingHosts.has(url.hostname))return null;
  return url.href;
 }catch{return null;}
}
export function shopLink(id,{links=affiliateLinks,siteOrigin,day=kstDay()}={}){
 if(!Object.hasOwn(productLinks,id))return null;
 const product=productLinks[id];
 const search=merchant+'/search.ssg?'+new URLSearchParams({query:product.search});
 const direct=Boolean(product.item&&(!product.directThrough||day<=product.directThrough));
 const params=new URLSearchParams();
 if(direct){
  params.set('itemId',product.item);
  if(product.salestrNo)params.set('salestrNo',product.salestrNo);
  if(product.siteNo)params.set('siteNo',product.siteNo);
 }
 const official=direct?merchant+'/item/itemView.ssg?'+params:search;
 const affiliate=direct?affiliateUrl(Object.hasOwn(links,id)?links[id]:null,product.item,siteOrigin):null;
 return {
  merchant:'이마트몰',title:direct?product.title:product.search,note:direct?product.note??null:'검색 결과에서 원하는 규격과 묶음 수를 확인하세요.',
  href:affiliate??official, affiliate:Boolean(affiliate),
  direct,fallback:direct?search:null,
 };
}
