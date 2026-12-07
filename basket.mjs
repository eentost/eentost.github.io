const safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
export function compareBasket(a,b){
 const cost=x=>x&&[x.goods,x.shipping,x.instant].every(safe)&&x.instant<=x.goods?x.goods+x.shipping-x.instant:null;
 const first=cost(a),second=cost(b);
 return first===null||second===null?null:{first,second,delta:second-first};
}
