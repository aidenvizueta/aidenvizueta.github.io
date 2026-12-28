{
// One card per side of the display. img = photo, x/y = which part of it to keep (0 to 1).
const CARDS=[
  {title:'Too big',img:'toobig',color:'#d02c50',x:.45,y:.4},
  {title:'Sketch',img:'sketch',color:'#0e4a86',x:.5,y:1},
  {title:'The slot',img:'lip',color:'#121417',x:.93,y:.5},
  {title:'The spin',img:'base2cad',color:'#1565b0',x:.5,y:.5},
  {title:'Failed',img:'spaghetti',color:'#d02c50',x:.35,y:.5},
  {title:'Finished',img:'hero',color:'#0e4a86',x:.5,y:.4},
];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const $=s=>document.querySelector(s), stage=$('#stage'), canvas=$('#model');

function cardTexture(c,redraw){
  const W=508,H=712,B=24,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const box=(x,y,w,h,r,f)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fillStyle=f;g.fill()};
  const draw=im=>{
    g.clearRect(0,0,W,H);box(0,0,W,H,26,'#fff');box(B,B,W-2*B,H-2*B,12,c.color);
    g.fillStyle='#fff';g.font='800 72px Archivo, system-ui, sans-serif';g.textBaseline='alphabetic';g.fillText(c.title,B+22,H-B-34);
    const x=B+14,y=B+14,w=W-2*B-28,h=H-2*B-152;
    if(im){const s=Math.max(w/im.width,h/im.height),sw=w/s,sh=h/s;g.drawImage(im,(im.width-sw)*c.x,(im.height-sh)*c.y,sw,sh,x,y,w,h)}
    else box(x,y,w,h,4,'#e8f1fa');
    tex.needsUpdate=true;redraw();
  };
  draw();const im=new Image();im.onload=()=>{draw(im);document.fonts?.load('800 72px Archivo').then(()=>draw(im)).catch(()=>{})};im.src='media/'+c.img+'.jpg';
  return tex;
}

function start(){
  const gl=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;
  gl.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,10,3000);
  scene.add(new THREE.HemisphereLight(0xffffff,0x6f94bb,2.1));
  const key=new THREE.DirectionalLight(0xffffff,2.6);key.position.set(-180,340,300);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-190,right:190,top:220,bottom:-170,near:50,far:900});key.shadow.bias=-.0006;key.shadow.normalBias=.6;
  const rim=new THREE.DirectionalLight(0xbfe0ff,2.4);rim.position.set(260,160,-220);scene.add(key,rim);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.ShadowMaterial({opacity:.34}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  let dirty=true;const {body,base}=buildDisplay(CARDS.map(c=>cardTexture(c,()=>dirty=true)));scene.add(body,base);

  const panels=[...document.querySelectorAll('.panel')],STEP=Math.PI/3,ease=t=>t*t*(3-2*t),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  let w=0,h=0,pos=0,spin=0,vel=0,lift=0,turn=STEP/2,drag=null,visible=true,last=0;
  // which panel is being read, as a number that slides between panels
  function reading(){
    const phone=innerWidth<=760,line=phone?innerHeight*.72:innerHeight*.5;
    const mid=panels.map(p=>{const r=p.getBoundingClientRect();return phone?r.top+Math.min(r.height/2,150):r.top+r.height/2});
    if(line<=mid[0])return 0;
    for(let i=0;i<mid.length-1;i++)if(line<mid[i+1])return i+ease(clamp(((line-mid[i])/(mid[i+1]-mid[i])-.22)/.56,0,1));
    return mid.length-1;
  }
  function size(){w=stage.clientWidth;h=stage.clientHeight;gl.setSize(w,h,false);cam.aspect=w/h;dirty=true}
  const watchSize=new ResizeObserver(size);watchSize.observe(stage);size();
  const watchView=new IntersectionObserver(e=>visible=e[0].isIntersecting);watchView.observe(stage);

  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,t:e.timeStamp};vel=0;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const d=(e.clientX-drag.x)*.011,dt=Math.max(1,e.timeStamp-drag.t)/1000;spin+=d;vel=clamp(.6*vel+.4*d/dt,-16,16);drag={x:e.clientX,t:e.timeStamp};$('.hint').style.opacity=0});
  const drop=()=>drag=null;canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);

  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min(.05,(now-last)/1000);last=now;if(!visible)return;
    const want=reading(),k=calm?1:1-Math.exp(-dt*9);
    const before=[pos,spin,lift];
    pos+=(want-pos)*k;
    if(!drag){
      // dry friction: a push slows down at a steady rate, like the real one
      const slow=7*dt;vel=Math.abs(vel)<=slow?0:vel-Math.sign(vel)*slow;spin+=vel*dt;
      if(!vel){
        if(want<.05){if(!calm)spin+=dt*.2}
        else{const home=Math.round(spin/(2*Math.PI))*2*Math.PI;spin+=(home-spin)*k*.6}
      }
    }
    turn=-(pos-1)*STEP;if(pos<1)turn=(1-pos)*STEP*.5;
    lift=ease(clamp(1-Math.abs(pos-4)*1.5,0,1));
    if(!dirty&&Math.abs(before[0]-pos)+Math.abs(before[1]-spin)+Math.abs(before[2]-lift)<1e-5)return;
    dirty=false;
    body.rotation.y=turn+spin;body.position.y=7.5+lift*62;
    const narrow=w/h,need=Math.max(205+lift*78,250/narrow),d=need/2/Math.tan(14*Math.PI/180)+70;
    const tilt=.36-.05*lift,look=56+lift*30;
    cam.position.set(0,look+Math.sin(tilt)*d,Math.cos(tilt)*d);cam.lookAt(0,look,0);cam.updateProjectionMatrix();
    gl.render(scene,cam);
  }
  stage.classList.add('live');requestAnimationFrame(frame);
}
try{start()}catch(e){stage.classList.remove('live');canvas.remove();$('.hint').remove()}

// clips play only while on screen
const clips=[...document.querySelectorAll('video')],btn=$('#play');let on=!calm;
const label=()=>btn.textContent=on?'Pause clips':'Play clips';
const seen=new Set(),sync=v=>{on&&seen.has(v)?v.play().catch(()=>{}):v.pause()};
const watchClips=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?seen.add(e.target):seen.delete(e.target);sync(e.target)}),{threshold:.25});
clips.forEach(v=>watchClips.observe(v));btn.addEventListener('click',()=>{on=!on;label();clips.forEach(sync)});label();
}
