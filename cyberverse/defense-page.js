import {scenarios} from './defense-scenarios.js';
const $=id=>document.getElementById(id);
const next=$('lab-next'), choices=$('lab-choices');
let scenario, index=0, correct=0, answered=false;
for(const item of Object.values(scenarios)){
  const button=document.createElement('button');
  button.textContent=item.title;button.type='button';
  button.addEventListener('click',()=>{scenario=item;index=0;correct=0;show();});
  $('lab-topics').append(button);
}
function show(){
  answered=false;$('lab-card').hidden=false;
  const [title,evidence,flow,options]=scenario.stages[index];
  $('lab-progress').textContent=scenario.title+' · '+(index+1)+' / '+scenario.stages.length;
  $('lab-title').textContent=title;$('lab-evidence').textContent=evidence;$('lab-flow').textContent=flow;
  $('lab-feedback').textContent='';choices.replaceChildren();next.hidden=true;
  next.textContent=index===scenario.stages.length-1?'결과 보기':'다음 단계';
  for(const [label,expected,,explanation] of options){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.addEventListener('click',()=>{
      if(answered)return;answered=true;if(expected)correct++;
      for(const option of choices.children){option.disabled=true;}
      $('lab-feedback').textContent=(expected?'적절한 대응: ':'다시 생각할 점: ')+explanation;
      next.hidden=false;next.focus();
    });
    choices.append(button);
  }
  $('lab-title').focus();
}
next.addEventListener('click',()=>{
  if(!answered)return;
  if(++index<scenario.stages.length){show();return;}
  choices.replaceChildren();next.hidden=true;
  $('lab-title').textContent='실습 완료';$('lab-progress').textContent=scenario.title;
  $('lab-evidence').textContent=scenario.stages.length+'단계 중 '+correct+'단계에서 적절하게 대응했습니다.';
  $('lab-flow').textContent='';$('lab-feedback').textContent='';$('lab-title').focus();
});
