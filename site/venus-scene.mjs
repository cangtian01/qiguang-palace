import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
const venusMap = new URL('media/venus-clouds.webp', import.meta.url).href;

function line(points, color, opacity, segments = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  return segments ? new THREE.LineSegments(geometry, material) : new THREE.Line(geometry, material);
}

function arc(radius, from = 0, to = TAU, count = 224) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const angle = from + (to - from) * i / count;
    return new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), 0);
  });
}

function makeOrbit(onLoad,onError) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 2, -2, .1, 25);
  camera.position.z = 8;
  const model = new THREE.Group();
  const surface = new THREE.SphereGeometry(1.25, 96, 64);
  const map = new THREE.TextureLoader().load(venusMap,onLoad,undefined,onError);
  map.wrapS = THREE.RepeatWrapping;
  const material = new THREE.ShaderMaterial({
    uniforms: { clouds: { value: map } },
    vertexShader: `
      varying vec2 cloudUV;
      varying vec3 eyeNormal;
      void main() {
        cloudUV = uv;
        eyeNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D clouds;
      varying vec2 cloudUV;
      varying vec3 eyeNormal;
      void main() {
        vec3 n = normalize(eyeNormal);
        vec3 sun = normalize(vec3(-.76,.47,.42));
        vec3 tex = texture2D(clouds, cloudUV).rgb;
        float level = dot(tex, vec3(.41,.45,.14));
        float thread = level - dot(texture2D(clouds, cloudUV+vec2(.0017,.0010)).rgb, vec3(.41,.45,.14));
        float fleck = smoothstep(.44,.88,level+.20*thread);
        vec3 color = mix(vec3(.39,.235,.133),vec3(1.,.88,.68),fleck);
        float mu = dot(n,sun);
        float day = smoothstep(-.62,.86,mu);
        float rim = pow(1.-clamp(n.z,0.,1.),2.7);
        color *= (.175+.86*day);
        color += vec3(.55,.31,.12)*rim*smoothstep(-.2,.65,mu);
        color += vec3(.009,.017,.03)*(1.-day);
        gl_FragColor = vec4(color,1.);
      }`
  });
  const globe = new THREE.Mesh(surface, material);
  model.add(globe);

  // A small atmosphere, optically brightest along the sunlit limb.
  const halo = new THREE.Mesh(surface, new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 norm; void main(){norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 norm; void main(){
      vec3 n=normalize(norm);float r=length(n.xy)*1.095;
      float haze=exp(-33.*max(0.,r-1.))*(1.-smoothstep(1.06,1.095,r));
      float sun=smoothstep(-.4,.9,dot(n,normalize(vec3(-.8,.45,.3))));
      gl_FragColor=vec4(1.,.72,.43,haze*(.014+.32*sun));
    }`
  }));
  halo.scale.setScalar(1.095);
  model.add(halo);

  // Gold division marks belong to the instrument. They rotate independently of the clouds.
  const ecliptic = new THREE.Group();
  ecliptic.rotation.order = 'ZXY';
  ecliptic.rotation.set(1.12, .08, -.235);
  ecliptic.add(line(arc(1.78), 0xd7b678, .52));
  ecliptic.add(line(arc(1.813, .42, 4.88), 0xc6a573, .22));
  const marks = [];
  for (let i = 0; i < 180; i++) {
    const angle = TAU * i / 180;
    const length = i % 15 === 0 ? .068 : i % 5 === 0 ? .044 : .019;
    for (const r of [1.79, 1.79 + length]) marks.push(new THREE.Vector3(r*Math.cos(angle),r*Math.sin(angle),0));
  }
  ecliptic.add(line(marks, 0xf1d6a1, .49, true));
  const pin = new THREE.Mesh(new THREE.SphereGeometry(.026,16,10),new THREE.MeshBasicMaterial({color:0xf1d39e}));
  pin.position.copy(arc(1.78,.36,.36,1)[0]); ecliptic.add(pin);
  model.add(ecliptic);
  const meridian = new THREE.Group();
  meridian.rotation.order = 'ZXY';
  meridian.rotation.set(.38, .94, -.35);
  meridian.add(line(arc(1.415, 1.05, 5.12),0xd8ad69,.27));
  model.add(meridian);
  scene.add(model);
  return {
    scene, camera, texture: map,
    pose(yaw,pitch) {
      globe.rotation.set(.12+pitch*.26,1.46+yaw,.14,'ZXY');
      ecliptic.rotation.x = 1.12+pitch*.17;
      ecliptic.rotation.z = -.235+.075*Math.sin(yaw);
      meridian.rotation.y = .94+.09*Math.sin(yaw);
    },
    resize(aspect) {
      const height = Math.max(3.20,3.80/aspect);
      camera.left = -height*aspect/2; camera.right = -camera.left;
      camera.top = height/2; camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
  };
}

function disposeScene(scene) {
  const geometries=new Set(), materials=new Set();
  scene.traverse(object=>{
    if(object.geometry)geometries.add(object.geometry);
    if(object.material)for(const material of [].concat(object.material))materials.add(material);
  });
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}

/**
 * journey.js supplies the pointer/keyboard pose and the reduced-motion aware orbit clock.
 */
export function mountVenus(stage, canvas, {onReady,onFallback}={}) {
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
  } catch {
    onFallback?.();
    return null;
  }
  renderer.setClearColor(0x090e17,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  let mapReady=false, ready=false;
  const orbit=makeOrbit(()=>{mapReady=true;queue();},()=>{if(!disposed)onFallback?.();});
  let yaw=0,pitch=0,active=true,inView=true,disposed=false,lost=false;
  let frame=0,lastDraw=-1000,width=0,height=0,lastRatio=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const visible=()=>active && inView && !document.hidden && !disposed && !lost;
  function draw(time){
    frame=0;
    if(!visible()||!mapReady)return;
    if(time-lastDraw<31 && !motion.matches){frame=requestAnimationFrame(draw);return;}
    const bounds=canvas.getBoundingClientRect();
    const w=Math.round(bounds.width),h=Math.round(bounds.height);
    if(w<1||h<1)return;
    const ratio=Math.min(window.devicePixelRatio||1,w<640?1.4:1.65,1600/w);
    if(width!==w||height!==h||Math.abs(lastRatio-ratio)>.01){
      width=w;height=h;lastRatio=ratio;
      renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      orbit.resize(w/h);
    }
    orbit.pose(yaw,pitch);
    renderer.render(orbit.scene,orbit.camera);
    canvas.dataset.renderer='threejs';
    canvas.dataset.scene='orbit';
    if(!ready){ready=true;onReady?.();}
    lastDraw=time;
  }
  function queue(){if(!frame && visible())frame=requestAnimationFrame(draw);}
  function setPose(y,p){
    if(Number.isFinite(y)&&Number.isFinite(p)&&(y!==yaw||p!==pitch)){
      yaw=y;pitch=p;queue();
    }
  }
  function setActive(value){
    active=!!value;
    if(active)queue();else {cancelAnimationFrame(frame);frame=0;}
  }

  const onLoss=event=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;delete canvas.dataset.renderer;ready=false;onFallback?.();};
  const onRestore=()=>{lost=false;queue();};
  const intersection=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;queue();});
  intersection.observe(stage);
  const observer=new ResizeObserver(queue);observer.observe(canvas);
  canvas.addEventListener('webglcontextlost',onLoss);
  canvas.addEventListener('webglcontextrestored',onRestore);
  document.addEventListener('visibilitychange',queue);
  queue();
  return {setPose,setActive,dispose(){
    disposed=true;cancelAnimationFrame(frame);
    observer.disconnect();intersection.disconnect();
    canvas.removeEventListener('webglcontextlost',onLoss);canvas.removeEventListener('webglcontextrestored',onRestore);
    document.removeEventListener('visibilitychange',queue);disposeScene(orbit.scene);
    orbit.texture.dispose();renderer.dispose();
  }};
}
