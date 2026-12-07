import {compareBasket} from './basket.mjs';
const form=document.getElementById('basketForm');
const fmt=n=>new Intl.NumberFormat('ko-KR').format(n)+'원';
form.addEventListener('submit',e=>{
 e.preventDefault();
 const read=p=>Object.fromEntries(['goods','shipping','instant'].map(k=>[k,form.elements.namedItem(p+k).valueAsNumber]));
 const x=compareBasket(read('a'),read('b'));
 document.getElementById('basketResult').textContent=x?('A '+fmt(x.first)+' · B '+fmt(x.second)+' · '+(x.delta===0?'같은 금액':(x.delta>0?'A':'B')+'가 '+fmt(Math.abs(x.delta))+' 더 저렴')):'배송비와 할인 조건을 먼저 확인하세요. 즉시 할인액은 상품금액보다 클 수 없습니다.';
});
