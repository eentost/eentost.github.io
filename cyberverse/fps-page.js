const root=document.querySelector('#arena'), status=document.querySelector('#fps-status');
async function load(){
  const [THREE,{createFpsArena}]=await Promise.all([import('three'),import('./scene-fps.js')]);
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  root.prepend(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.075,180);
  scene.background=new THREE.Color(0x102332);
  const arena=createFpsArena({scene,camera,renderer,root,city:new THREE.Group(),interior:new THREE.Group(),local:new THREE.Group()});
  status.hidden=true;
  const resize=()=>{
    const w=root.clientWidth,h=root.clientHeight;
    if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  };
  new ResizeObserver(resize).observe(root);
  resize();
  let previous=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=(now-previous)/1000;previous=now;
    if(arena.isActive()){arena.update(dt,now/1000);renderer.render(scene,camera);}
  });
  window.addEventListener('keydown',e=>{
    if(e.target.matches?.('button,input,select,textarea')&&e.code!=='Escape')return;
    if(arena.keyDown(e))e.preventDefault();
  });
  window.addEventListener('keyup',e=>arena.keyUp(e));
  renderer.domElement.addEventListener('pointerdown',e=>arena.pointerDown(e));
  window.addEventListener('pointerup',e=>arena.pointerUp(e));
  window.addEventListener('pointercancel',e=>arena.pointerUp(e));
  document.querySelector('#cv-fps-play').addEventListener('click',e=>e.currentTarget.blur());
  document.querySelector('#cv-fps-entry').focus();
}
load().catch(error=>{console.error(error); status.textContent='게임을 열지 못했습니다. WebGL이 켜져 있는 Chrome 또는 Edge에서 다시 열어 보세요.';});
