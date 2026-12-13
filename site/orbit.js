// Start the 3D scene only on the orbit page. Keep the still artwork if WebGL is unavailable.
export function setupOrbit(el, words) {
  const root = el('entrance'), stage = el('artifactStage');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let chapter, scene, scenePromise, drag, spin;
  let yaw=0, pitch=0, speed=0, last=0, paused=false, inView=true;
  const clamp = (v,n) => Math.max(-n,Math.min(v,n));
  function translate() {
    stage.setAttribute('aria-label', words('objectAlt'));
    el('artifactHint').textContent=words(stage.dataset.failed?'still':'drag');
    const button=el('orbitMotion');
    button.hidden=!!stage.dataset.failed || chapter!=='orbit'||motion.matches;
    button.textContent=paused?'▷':'Ⅱ';
    button.setAttribute('aria-label',words(paused?'playMotion':'pauseMotion'));
    button.setAttribute('aria-pressed',String(!paused));
    el('artifactReset').hidden=!!stage.dataset.failed;
  }

  function pose(dx,dy) {
    yaw=(yaw+dx)%(2*Math.PI);
    pitch=clamp(pitch+dy,.78);
    scene?.setPose(yaw,pitch);
  }
  function frame(time) {
    const dt=Math.min(.06,(time-last)/1000);
    last=time;
    speed*=Math.exp(-4*dt);
    pose((speed+.085)*dt,0);
    spin=requestAnimationFrame(frame);
  }
  function activity() {
    cancelAnimationFrame(spin);
    const live=!root.inert && !stage.hidden && !document.hidden && inView && !document.querySelector('dialog[open]');
    scene?.setActive(live);
    if(live && scene && chapter==='orbit' && !drag && !paused && !motion.matches && !stage.dataset.failed) {
      last=performance.now();
      spin=requestAnimationFrame(frame);
    }
  }
  const reset=()=>{ yaw=pitch=speed=0;pose(0,0); };
  function ready(ok) {
    stage.dataset.failed=ok?'':'true';
    translate();activity();
  }
  async function tour() {
    el('scenePoster').src='media/venus-atelier-orbit.webp';
    try {
      scenePromise ||= import('./venus-scene.mjs').then(m=>m.mountVenus(stage,el('venusCanvas'),{
        onReady:()=>ready(true), onFallback:()=>ready(false)
      }));
      scene=await scenePromise;
      if(stage.hidden) return activity();
      if(!scene) return ready(false);
      reset();activity();
    }catch{ready(false);}
  }
  el('artifactReset').onclick=reset;
  el('orbitMotion').onclick=()=>{
    paused=!paused;speed=0;translate();activity();
  };
  stage.onpointerdown=e=>{
    if(!e.isPrimary || e.button || e.target.closest('button')||stage.dataset.failed)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
    speed=0;activity();
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved){
      if(Math.abs(dx)+Math.abs(dy)<5)return;
      if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)){drag=null;activity();return;}
      stage.setPointerCapture(drag.id);drag.moved=true;
    }
    const scale=4/Math.max(260,stage.clientWidth);
    pose(dx*scale,dy*scale*.72);
    speed=clamp(dx*scale*1000/Math.max(12,e.timeStamp-drag.time),2.6);
    Object.assign(drag,{x:e.clientX,y:e.clientY,time:e.timeStamp});
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(e.pointerId!==drag?.id)return;
    if(e.type!=='pointerup'||e.timeStamp-drag.time>120)speed=0;
    drag=null;activity();
  };
  stage.onpointerleave=()=>{if(drag&&!drag.moved){drag=null;activity();}};
  stage.onkeydown=e=>{
    const delta={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
    if(delta){e.preventDefault();speed=0;pose(...delta);}
    if(e.key==='Home'){e.preventDefault();reset();}
  };
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;activity();}).observe(stage);
  new MutationObserver(activity).observe(root,{subtree:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',activity);
  motion.addEventListener('change',()=>{translate();activity();});
  return function show(orbit) {
    chapter=orbit?'orbit':'home';
    root.dataset.stage=chapter;
    root.querySelector('.home-copy').hidden=orbit;
    root.querySelector('.tour-copy').hidden=stage.hidden=!orbit;
    root.setAttribute('aria-labelledby',orbit?'palaceTitle':'storeName');
    drag=null;
    if(orbit && !scene) tour();
    translate();
    activity();
  };
}
