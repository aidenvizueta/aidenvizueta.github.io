// The card display, built from the real SolidWorks dimensions (all in mm).
// To show your exported STL instead, this is the file to change.
function buildDisplay(cards){
  const SIDE=98, H=111.4, LEAN=6*Math.PI/180, WALL=7;
  const apothem=SIDE*Math.sqrt(3)/2, slant=H/Math.cos(LEAN);
  const half=y=>(SIDE/2)-y*Math.sin(LEAN)/Math.sqrt(3);
  // faint printed layer lines
  const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d');
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let y=0;y<256;y+=2){const v=150+rnd()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,4,2)}
  const lines=new THREE.CanvasTexture(c);lines.wrapS=lines.wrapT=THREE.RepeatWrapping;lines.repeat.set(1/50,1/55);lines.anisotropy=8;
  const pla=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.5,metalness:.05,bumpMap:lines,bumpScale:.5});
  const smooth=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.55});
  const clear=new THREE.MeshStandardMaterial({color:0xdfeaff,transparent:true,opacity:.13,roughness:.08,depthWrite:false});

  const shadow=m=>{m.castShadow=m.receiveShadow=true;return m};
  const outline=()=>{const s=new THREE.Shape();s.moveTo(-half(0),0);s.lineTo(half(0),0);return s};
  // one wall layer with an open-top slot, or a closed window
  function layer(depth,thick,slotW,slotY,win){
    const s=outline(),t=half(slant);
    s.lineTo(t,slant);
    if(slotW){s.lineTo(slotW/2,slant);s.lineTo(slotW/2,slotY);s.lineTo(-slotW/2,slotY);s.lineTo(-slotW/2,slant)}
    s.lineTo(-t,slant);s.closePath();
    if(win){const p=new THREE.Path();p.moveTo(-25,win);p.lineTo(-25,win+70);p.lineTo(25,win+70);p.lineTo(25,win);p.closePath();s.holes.push(p)}
    const m=shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false}),pla));
    m.position.z=-(depth+thick);return m;
  }
  const body=new THREE.Group();
  for(let i=0;i<6;i++){
    const face=new THREE.Group(),lean=new THREE.Group();
    lean.add(layer(0,1.5,71.2,8),layer(1.5,2.5,77.2,5),layer(4,WALL-4,0,0,20));
    const loader=new THREE.Mesh(new THREE.BoxGeometry(76,101,1.6),clear);loader.position.set(0,56,-2.8);
    const card=new THREE.Mesh(new THREE.PlaneGeometry(63.5,88.9),new THREE.MeshStandardMaterial({map:cards[i],roughness:.45,transparent:true,alphaTest:.5}));
    card.position.set(0,53.5,-1.9);
    const back=new THREE.Mesh(new THREE.PlaneGeometry(63.5,88.9),new THREE.MeshStandardMaterial({color:0xc9d8e8,roughness:.6}));
    back.position.set(0,53.5,-3.7);back.rotation.y=Math.PI;
    lean.add(loader,card,back);lean.rotation.x=-LEAN;
    face.add(lean);lean.position.z=apothem;face.rotation.y=i*Math.PI/3;body.add(face);
  }
  const hex=new THREE.Shape();for(let i=0;i<6;i++){const a=i*Math.PI/3;hex[i?'lineTo':'moveTo'](95*Math.cos(a),95*Math.sin(a))}
  const hole=new THREE.Path();hole.absarc(0,0,10.3,0,Math.PI*2,true);hex.holes.push(hole);
  const floor=shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(hex,{depth:WALL,bevelEnabled:false,curveSegments:40}),smooth));
  floor.rotation.x=-Math.PI/2;body.add(floor);body.position.y=7.5;

  const base=new THREE.Group();
  const cyl=(r,h,y,r2)=>{const m=shadow(new THREE.Mesh(new THREE.CylinderGeometry(r2||r,r,h,96),smooth));m.position.y=y+h/2;base.add(m)};
  cyl(70,6,0);cyl(11.5,1.5,6,10);cyl(10,11,6);cyl(10,1,17,9);
  const ring=new THREE.Shape();ring.absarc(0,0,30,0,Math.PI*2);const inn=new THREE.Path();inn.absarc(0,0,27,0,Math.PI*2,true);ring.holes.push(inn);
  const r=shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(ring,{depth:1.5,bevelEnabled:false,curveSegments:64}),smooth));
  r.rotation.x=-Math.PI/2;r.position.y=6;base.add(r);
  return {body,base};
}
