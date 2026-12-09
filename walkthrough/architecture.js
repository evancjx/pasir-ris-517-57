// Distances follow the supplied plan in metres: +X to the right and +Z toward the access balcony.
const eaves = 2.6;
const tau = Math.PI * 2;
function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function swatch(THREE, kind, small) {
  const canvas = document.createElement('canvas');
  const n = small ? 256 : 512;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  const rand = generator({plaster:23, stone:17, oak:47, teak:61, tile:31, wet:91, linen:57, concrete:62}[kind]);
  const base = {plaster:'#eadfc9',stone:'#d7c9b0',oak:'#b2926b',teak:'#986b42',tile:'#a5ac8b',wet:'#a5b2a0',linen:'#c8b69a',concrete:'#c4c0ad'}[kind];
  ctx.fillStyle=base; ctx.fillRect(0,0,n,n);
  function grain(count,alpha) {
    for(let i=0;i<count;i++) {
      ctx.fillStyle=rand()>.48?'#fffdf2':'#493f31'; ctx.globalAlpha=rand()*alpha;
      ctx.fillRect(rand()*n,rand()*n,1+rand()*1.4,1+rand()*1.2);
    }
    ctx.globalAlpha=1;
  }
  if (kind==='stone' || kind==='concrete') {
    const palette=['#eee9d6','#ede0c6','#b8a48c','#aaa18e','#c7baa4','#e1d1b8','#766d60'];
    for(let i=0;i<(kind==='stone'?5500:1500);i++) {
      const x=rand()*n,y=rand()*n, r=(.4+Math.pow(rand(),3)*3)*n/512;
      ctx.fillStyle=palette[Math.floor(rand()*palette.length)]; ctx.globalAlpha=kind==='stone'?.68:.25;
      ctx.beginPath();ctx.moveTo(x-r,y-r*.3);ctx.lineTo(x+r*.4,y-r);ctx.lineTo(x+r,y+r*.3);ctx.lineTo(x,y+r*.8);ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=1; grain(n*10,.12);
  } else if (kind==='oak' || kind==='teak') {
    const boards = kind==='oak'?6:1, band=n/boards;
    for(let b=0;b<boards;b++){
      ctx.fillStyle=b%3===0?'rgba(55,31,13,.05)':'rgba(255,238,211,.055)';
      ctx.fillRect(0,b*band,n,band);
      const phase=rand()*tau;
      for(let i=0;i<(kind==='oak'?120:650);i++) {
        const off=rand()*band+b*band, wave=rand()*1.9, amp=(.4+rand()*2.2)*n/512;
        ctx.strokeStyle=rand()<.55?'#623f27':'#d7b18a';ctx.globalAlpha=.09+.18*rand();
        ctx.lineWidth=(.4+rand())*n/512;ctx.beginPath();
        for(let j=0;j<=32;j++) {
          const t=j/32, v=off+amp*Math.sin(t*tau+phase+off*.016)+.5*amp*Math.cos(t*tau*3+wave+off*.025);
          if (j===0)ctx.moveTo(0,v);else ctx.lineTo(n*t,v);
        }
        ctx.stroke();
      }
      if(boards>1){
        ctx.globalAlpha=.39;ctx.fillStyle='#604f3b';ctx.fillRect(0,b*band,n,n/410);
        ctx.fillRect(((b*0.31+.18)%1)*n,b*band,n/500,band);
      }
    }
    ctx.globalAlpha=1;grain(n*5,.07);
  } else if(kind==='tile' || kind==='wet') {
    const tiles=6, pitch=n/tiles;
    ctx.fillStyle='#d2cbb4';ctx.fillRect(0,0,n,n);
    for(let j=0;j<tiles;j++)for(let i=0;i<tiles;i++){
      const light=rand()*7; const hue=kind==='tile'?76:102;
      ctx.fillStyle='hsl('+hue+', '+(kind==='tile'?14:11)+'%, '+(62+light)+'%)';
      ctx.fillRect(i*pitch+1,j*pitch+1,pitch-1.8,pitch-1.8);
      ctx.fillStyle='rgba(255,255,244,.18)';ctx.fillRect(i*pitch+1,j*pitch+1,pitch-3,1);
      ctx.fillStyle='rgba(41,49,34,.12)';ctx.fillRect(i*pitch+pitch-2,j*pitch+1,1,pitch-2);
    }
    grain(n*7,.065);
  } else if (kind==='linen') {
    for(let i=0;i<n;i+=2) {
      ctx.globalAlpha=.22*rand();ctx.fillStyle='#6d5e43';ctx.fillRect(i,0,1,n);ctx.fillRect(0,i,n,1);
    }
    ctx.globalAlpha=1;grain(n*9,.1);
  } else grain(n*24,.05);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
}

// Textures and geometry are all original procedural assets. The distant façade suggests
// urban daylight through the windows; its architecture and position are illustrative.
function outlook(THREE) {
  const c=document.createElement('canvas'); c.width=1536;c.height=640;
  const g=c.getContext('2d'),r=generator(191);
  const sky=g.createLinearGradient(0,0,0,c.height);sky.addColorStop(0,'#c3d2cf');sky.addColorStop(.58,'#f4f0e3');sky.addColorStop(1,'#dbd9bf');
  g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);
  function block(x,y,w,step,floors,palette) {
    const columns=Math.round(w/step);
    step=w/columns;
    const floor=step*.68;
    g.fillStyle=palette[0];g.fillRect(x,y,w,floor*floors);
    g.fillStyle=palette[3];g.fillRect(x+3,y+1,w-3,3);
    for(let j=0;j<floors;j++){
      g.fillStyle=palette[3];g.fillRect(x,y+(j+1)*floor-1,w,2);
      for(let i=0;i<columns;i++){
        const ix=x+i*step,iy=y+j*floor;
        g.fillStyle=palette[1];g.fillRect(ix+step*.09,iy+floor*.17,step*.77,floor*.63);
        for(let k=0;k<3;k++){
          g.fillStyle=r()>.45?palette[2]:palette[1];g.fillRect(ix+step*(.10+k*.26),iy+floor*.22,step*.22,floor*.47);
          g.fillStyle=palette[0];g.fillRect(ix+step*(.33+k*.26),iy+floor*.18,1.2,floor*.62);
        }
        if(r()>.65) {g.fillStyle=palette[0];g.fillRect(ix+step*.32,iy+floor*.5,step*.24,floor*.16);}
        if(i%4===0){g.fillStyle=palette[3];g.fillRect(ix,iy,step*.065,floor);}
      }
    }
  }
  block(-38,169,590,25,25,['#e4e3d6','#9eacaa','#b2b7ac','#c5c8bb']);
  block(593,198,490,22,25,['#e3ded2','#aeb3ab','#bfc5b9','#c7c7bc']);
  block(1185,144,400,28,24,['#ebe5d9','#a8b4b3','#b7bfb4','#c7c9c1']);
  for(let i=0;i<3000;i++){const x=r()*c.width;const y=490+45*Math.sin(x/120)+r()*155;
    g.fillStyle=['#8e9e82','#958f73','#a6ae8a','#b1b597'][i%4];g.globalAlpha=.5;
    g.beginPath();g.ellipse(x,y,3+r()*13,2+r()*9,0,0,tau);g.fill();
  }
  g.globalAlpha=1;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function buildArchitecture(THREE, scene) {
  const small=typeof matchMedia==='function' && matchMedia('(pointer:coarse), (max-width:700px)').matches;
  const cut={value:1.18},paper={value:1},colliders=[],batches=new Map(),spans=[];
  const shell=new THREE.Group(), ceilings=new THREE.Group(), labels=new THREE.Group(), context=new THREE.Group();
  shell.name='Apartment architecture'; scene.add(shell,ceilings,labels,context);
  const proto=new THREE.BoxGeometry(1,1,1);
  const normal=proto.getAttribute('normal'), pos=proto.getAttribute('position'),idx=proto.index.array;
  function finish(color,kind,period,roughness=.76,metalness=0){
    const mat=new THREE.MeshStandardMaterial({color,map:kind?swatch(THREE,kind,small):null,roughness,metalness,vertexColors:true});
    mat.userData.meters=period||1;mat.userData.architecturalCut=true;
    mat.onBeforeCompile=(s)=>{
      s.uniforms.archSection=cut;s.uniforms.archPaper=paper;
      s.vertexShader='varying float archHeight;\n'+s.vertexShader;
      s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\narchHeight=(modelMatrix*vec4(transformed,1.)).y;');
      s.fragmentShader='varying float archHeight; uniform float archSection; uniform float archPaper;\n'+s.fragmentShader;
      s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(archHeight>archSection) discard;');
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat archLuma=dot(diffuseColor.rgb,vec3(.25,.62,.13)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.94,.86)*(.70+.28*archLuma),archPaper*.79);');
    };mat.customProgramCacheKey=()=>'arch-section-paper-v2';return mat;
  }
  const plaster=finish('#ffffff','plaster',1.5), ceiling=finish('#fff7e7',null,1,.93),
    stone=finish('#ffffff','stone',1.32,.47), boards=finish('#ffffff','oak',1.4,.6),
    kitchen=finish('#ffffff','tile',1.32,.42), wet=finish('#ffffff','wet',1.02,.48),
    concrete=finish('#ffffff','concrete',1.32,.84), veneer=finish('#fff8e9','teak',1.72,.55),
    socket=finish('#756d5b',null,1,.46,.36), rail=finish('#514d42',null,1,.42,.42),
    trim=finish('#b6a382',null,1,.66), frame=finish('#b2aea4',null,1,.4,.35),
    blind=finish('#fff5e6','linen',.28,.9);
  const glass=new THREE.MeshBasicMaterial({color:'#bacdcb',transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide});
  glass.onBeforeCompile=s=>{
    s.uniforms.glassCut=cut;s.vertexShader='varying float glassY;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglassY=(modelMatrix*vec4(transformed,1.)).y;');
    s.fragmentShader='varying float glassY;uniform float glassCut;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(glassY>glassCut)discard;');
  };
  const capMat=new THREE.MeshBasicMaterial({color:'#423b30',side:THREE.DoubleSide});
  function bucket(mat,group){
    let at=batches.get(group);if(!at){at=new Map();batches.set(group,at);}
    let b=at.get(mat);if(!b){b={p:[],n:[],uv:[],color:[],indices:[]};at.set(mat,b);}return b;
  }
  function box(mat,x,z,y,w,d,h,yaw=0,group=shell,textureVertical=false){
    if(Math.min(w,d,h)<=0)return;
    const b=bucket(mat,group), off=b.p.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),period=mat.userData.meters||1;
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i)*w, l=pos.getZ(i)*d, u=x+a*ca+l*sa,v=z-a*sa+l*ca,bottom=pos.getY(i)<0;
      const ny=normal.getY(i),nx=normal.getX(i),nz=normal.getZ(i),Y=y+pos.getY(i)*h;
      b.p.push(u,Y,v);b.n.push(nx*ca+nz*sa,ny,-nx*sa+nz*ca);
      if(Math.abs(ny)>.5)b.uv.push(u/period,-v/period);
      else {
        const t=Math.abs(nx)>.5?l:a;
        b.uv.push((textureVertical?Y:t)/period,(textureVertical?t:Y)/period);
      }
      const ao=bottom && Math.abs(ny)<.5?.89:1;
      b.color.push(ao,ao,ao);
    }
    for(let i=0;i<idx.length;i++)b.indices.push(idx[i]+off);
  }
  function bounds(x0,z0,x1,z1,y0,y1){colliders.push({x0,x1,z0,z1,y0,y1});}
  function solid(axis,p,a,b,lo,hi,th,mat=plaster,cap=true){
    if (b<=a || hi<=lo)return;
    const x0=axis==='x'?a:p-th/2,x1=axis==='x'?b:p+th/2,z0=axis==='x'?p-th/2:a,z1=axis==='x'?p+th/2:b;
    box(mat,(x0+x1)/2,(z0+z1)/2,(lo+hi)/2,x1-x0,z1-z0,hi-lo);
    bounds(x0,z0,x1,z1,lo,hi);
    if(cap)spans.push({x0,x1,z0,z1,lo,hi});
  }
  function floor(x0,z0,x1,z1,mat,level=0){
    box(mat,(x0+x1)/2,(z0+z1)/2,level-.044,x1-x0,z1-z0,.088);
  }
  floor(0,1.4,1.98,2.8,kitchen);floor(0,2.8,3.5,5,kitchen);floor(0,5,3.75,6.3,kitchen);
  floor(1.98,0,3.5,2.8,wet);floor(3.5,0,5.22,3.1,wet);floor(3.5,3.1,5.22,5,stone);
  floor(5.22,0,8.55,5,boards);floor(8.55,0,11.4,5,boards);
  floor(3.75,5,9.5,6.25,stone);floor(3.75,6.25,8.25,9.6,stone);
  floor(9.5,5,11.4,6.25,boards);floor(8.25,6.25,11.4,9.6,boards);floor(0,6.3,3.75,9.6,stone);
  floor(0,9.6,11.4,11.4,concrete,-.10);
  // Cast the flat slab from its underside only, so an overhead camera can always look into the flat.
  function soffit(x0,z0,x1,z1) {
    const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(Math.PI/2);
    const colors=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const m=new THREE.Mesh(g,ceiling);m.position.set((x0+x1)/2,eaves,(z0+z1)/2);m.receiveShadow=true;ceilings.add(m);
  }
  soffit(1.98,0,11.4,1.4);soffit(0,1.4,11.4,11.4);
  const planLines=[];
  function aligned(axis,fixed,a,b,lo,hi,th,mat,group=shell,textureVertical=false) {
    const middle=(a+b)/2;
    box(mat,axis==='x'?middle:fixed,axis==='x'?fixed:middle,(lo+hi)/2,axis==='x'?b-a:th,axis==='x'?th:b-a,hi-lo,0,group,textureVertical);
  }
  function opening(a,b,type='door',opts={}){return {a,b,type,...opts};}
  const windowInk=[];
  function windowFrame(axis,p,o,th) {
    const lo=o.sill??.88, hi=o.head??2.28, w=o.b-o.a;
    const stick=(a,b,y0,y1,depth=.058,offset=0,mat=frame)=>aligned(axis,p+offset,a,b,y0,y1,depth,mat);
    stick(o.a,o.a+.04,lo,hi);stick(o.b-.04,o.b,lo,hi);
    stick(o.a,o.b,lo,lo+.044);stick(o.a,o.b,hi-.045,hi);
    stick(o.a-.035,o.b+.035,lo-.034,lo,th+.08,0,trim);
    const line=(t0,v0,t1,v1)=>windowInk.push(axis==='x'?t0:v0,.023,axis==='x'?v0:t0,axis==='x'?t1:v1,.023,axis==='x'?v1:t1);
    for(const edge of [-.034,.034])line(o.a,p+edge,o.b,p+edge);
    const panes=o.panes??Math.max(2,Math.round(w/.78));
    for(let i=1;i<panes;i++){const c=o.a+i*w/panes;stick(c-.016,c+.016,lo,hi);line(c,p-.052,c,p+.052);}
    stick(o.a+.04,o.b-.04,lo+.044,hi-.04,.009,0,glass);
    if(o.shade){
      stick(o.a+.018,o.b-.018,hi-.016,hi+.053,.070,.11,trim);
      const drop=o.shade;
      stick(o.a+.024,o.b-.024,hi-drop,hi,.022,.112,blind);
      stick(o.a+.024,o.b-.024,hi-drop-.011,hi-drop+.007,.026,.112,trim);
    }
  }
  // Doors stand wide open. The entrance leaf rotates about its hinge as the approach begins.
  const entranceGroup=new THREE.Group();shell.add(entranceGroup);
  function leaf(axis,p,o) {
    const head=2.08, side=o.hinge==='end'?-1:1, along=o.hinge==='end'?o.b:o.a;
    const pivotX=axis==='x'?along:p, pivotZ=axis==='x'?p:along;
    const direction=o.to??1,length=o.b-o.a-.055;
    aligned(axis,p,o.a,o.a+.026,0,head+.035,.135,trim);
    aligned(axis,p,o.b-.026,o.b,0,head+.035,.135,trim);
    aligned(axis,p,o.a,o.b,head,head+.038,.135,trim);
    // Clearance is measured through the open interval between the two jambs.
    const dx=axis==='x'?0:direction,dz=axis==='x'?direction:0;
    const hingeX=pivotX+(axis==='x'?.032*side:0),hingeZ=pivotZ+(axis==='z'?.032*side:0);
    const x=hingeX+dx*length*.5,z=hingeZ+dz*length*.5;
    const w=dx?length:.044,d=dz?length:.044;
    const handleX=hingeX+dx*(length-.09),handleZ=hingeZ+dz*(length-.09);
    if(o.entry){
      entranceGroup.position.set(hingeX,0,hingeZ);
      // At zero rotation the leaf lies in the facade. A quarter turn parks it inside along -Z.
      box(veneer,length/2,0,1.03,length,.046,2.06,0,entranceGroup,true);
      box(socket,length-.10,.050,1.00,.105,.062,.026,0,entranceGroup);
      box(socket,length-.10,-.050,1.00,.105,.062,.026,0,entranceGroup);
    } else {
      box(veneer,x,z,1.032,w,d,2.052,0,shell,true);
      box(socket,handleX,handleZ,1.00,dx?.092:.10,dx?.10:.092,.026);
    }
    bounds(x-w/2,z-d/2,x+w/2,z+d/2,.008,2.064);
    const sx=axis==='x'?side:0, sz=axis==='z'?side:0;
    for(let i=0;i<18;i++){
      const t=i/18*Math.PI/2,v=(i+.65)/18*Math.PI/2;
      planLines.push(hingeX+length*(sx*Math.cos(t)+dx*Math.sin(t)),.022,hingeZ+length*(sz*Math.cos(t)+dz*Math.sin(t)),
                     hingeX+length*(sx*Math.cos(v)+dx*Math.sin(v)),.022,hingeZ+length*(sz*Math.cos(v)+dz*Math.sin(v)));
    }
  }
  function skirting(axis,p,a,b,th) {
    if (b-a<.015)return;
    aligned(axis,p,a,b,.002,.073,th+.022,trim);
  }
  function wall(axis,p,a,b,open=[],th=.105,wetWall=false) {
    let cursor=a;
    const paint=wetWall?wet:plaster;
    for(const o of open){
      if(o.a>cursor){solid(axis,p,cursor,o.a,0,eaves,th,paint);skirting(axis,p,cursor,o.a,th);}
      if(o.type==='window'){
        const lo=o.sill??.88,hi=o.head??2.28;
        solid(axis,p,o.a,o.b,0,lo,th,paint);
        solid(axis,p,o.a,o.b,hi,eaves,th,plaster);
        skirting(axis,p,o.a,o.b,th);windowFrame(axis,p,o,th);
      } else {
        solid(axis,p,o.a,o.b,2.08,eaves,th,paint);
        leaf(axis,p,o);
      }
      cursor=o.b;
    }
    if(cursor<b){solid(axis,p,cursor,b,0,eaves,th,paint);skirting(axis,p,cursor,b,th);}
  }
  // Shared partitions are authored once. The kitchen-to-living passage is the open
  // stretch between the store's south edge and the studio's north edge.
  wall('x',0,1.98,11.4,[
    opening(2.42,3.37,'window',{sill:1.64,panes:2}),opening(3.86,4.94,'window',{sill:1.64,panes:2}),
    opening(5.45,8.22,'window',{shade:.37,panes:3}),opening(8.73,11.17,'window',{panes:3})
  ],.16);
  wall('z',0,1.40,9.60,[],.17);
  wall('x',1.4,0,1.98,[opening(.17,1.9,'window',{sill:1.02,shade:.26,panes:3})],.15);
  wall('z',11.4,0,9.60,[],.17);
  wall('x',9.60,0,11.40,[opening(1.34,3.42,'window'),opening(3.78,4.75,'door',{entry:true,to:-1}),
    opening(4.97,8.23,'window',{panes:4}),opening(8.55,10.99,'window',{panes:3})],.16);
  wall('z',1.98,0,2.8,[opening(1.63,2.48,'door',{hinge:'end',to:1})],.10);
  wall('x',2.80,1.98,3.5);
  wall('z',3.50,0,5.0);
  wall('x',3.10,3.50,5.22);
  wall('z',5.22,0,5.0,[opening(1.34,2.17,'door',{to:-1})]);
  wall('z',8.55,0,5.0);
  wall('x',5.0,3.5,11.4,[opening(3.96,4.77,'door',{to:1,hinge:'end'}),opening(7.39,8.22,'door',{to:-1,hinge:'end'}),
    opening(8.58,9.43,'door',{to:-1})]);
  wall('z',9.50,5.0,6.25);
  wall('x',6.25,8.25,9.50,[opening(8.60,9.43,'door',{to:1})]);
  wall('z',8.25,6.25,9.6);
  wall('x',6.30,0,3.75);
  wall('z',3.75,6.30,9.6,[opening(6.42,7.27,'door',{hinge:'start',to:-1})]);
  // Tile only the inward-facing wet-room surfaces, with a quiet bullnose at shoulder height.
  const dados=[
    ['x',.088,2.06,3.44],['x',2.741,2.04,3.44],
    ['z',2.036,.09,1.59],['z',2.036,2.51,2.75],['z',3.441,.09,2.75],
    ['x',.088,3.56,5.16],['x',3.042,3.56,5.16],
    ['z',3.559,.09,3.04],['z',5.161,.09,1.30],['z',5.161,2.21,3.04]
  ];
  for(const [axis,p,a,b] of dados){
    aligned(axis,p,a,b,.076,1.47,.01,wet);
    aligned(axis,p,a,b,1.47,1.485,.015,trim);
  }
  // Projecting pier faces are visible in the paper drawing and the room views.
  for (const [x0,z0,x1,z1] of [[0,1.26,.16,2.1],[0,8.73,.16,9.6],[1.98,.03,2.37,.24],[1.98,1.22,2.14,1.62],
    [3.45,2.22,3.76,3.10],[4.96,.02,5.37,.22],[8.26,.02,8.66,.22],[8.26,2.2,8.55,3.10],[11.23,2.2,11.51,3.1],
    [3.45,8.72,3.72,9.59],[8.25,8.72,8.54,9.59],[11.23,8.73,11.51,9.59]]) {
    box(plaster,(x0+x1)/2,(z0+z1)/2,eaves/2,x1-x0,z1-z0,eaves);bounds(x0,z0,x1,z1,0,eaves);
    spans.push({x0,x1,z0,z1,lo:0,hi:eaves});
  }
  // Annotated shared corridor edge. Height and handrail details are proposed.
  solid('x',11.38,0,11.4,-.1,.57,.12,concrete,false);
  aligned('x',11.38,0,11.4,.97,1.02,.062,rail);
  for(let x=.10;x<11.4;x+=1.42)box(rail,x,11.38,.76,.034,.034,.42);
  for(let x=.85;x<11.4;x+=1.50)aligned('x',10.48,Math.max(0,x-.01),x+.01,-.099,-.097,1.65,trim);
  // Painted, slightly recessed window reveals and pale daylight create shadow
  // lines even on small devices without a shadow framebuffer.
  for(const [x1,x2,z,lo] of [[5.45,8.22,0,.88],[8.73,11.17,0,.88],[.17,1.90,1.4,1.02],[4.97,8.23,9.6,.88],[8.55,10.99,9.6,.88],[1.34,3.42,9.6,.88]]){
    const sign=z===9.6?-1:1;
    aligned('x',z+sign*.09,x1-.012,x2+.012,lo-.065,lo-.036,.05,trim);
  }
  for(const [group,materials] of batches)for(const [mat,b] of materials) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(b.color,3));g.setIndex(b.indices);
    const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=!mat.transparent;
    mesh.castShadow=mat===veneer || mat===plaster || mat===frame;group.add(mesh);
  }
  const capGeom=new THREE.BufferGeometry(), cp=[], ci=[], heights=[];
  for(const s of spans) {
    const i=cp.length/3;
    cp.push(s.x0,0,s.z0,s.x0,0,s.z1,s.x1,0,s.z1,s.x1,0,s.z0);
    for(let j=0;j<4;j++)heights.push(s.lo,s.hi);
    ci.push(i,i+1,i+2,i,i+2,i+3);
  }
  capGeom.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
  capGeom.setAttribute('cutRange',new THREE.Float32BufferAttribute(heights,2));capGeom.setIndex(ci);
  capMat.onBeforeCompile=(s)=>{
    s.uniforms.cutY=cut;
    s.vertexShader='attribute vec2 cutRange;uniform float cutY;varying float validCap;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y=cutY+.001; validCap=step(cutRange.x,cutY)*step(cutY,cutRange.y);');
    s.fragmentShader='varying float validCap;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(validCap<.5)discard;');
  };
  const caps=new THREE.Mesh(capGeom,capMat);caps.frustumCulled=false;shell.add(caps);

  const inkMat=new THREE.LineBasicMaterial({color:'#7b5a48',transparent:true,opacity:.78,depthTest:false,depthWrite:false});
  const arcGeom=new THREE.BufferGeometry();arcGeom.setAttribute('position',new THREE.Float32BufferAttribute(planLines,3));
  const arcs=new THREE.LineSegments(arcGeom,inkMat);arcs.renderOrder=33;labels.add(arcs);
  const sheetInk=new THREE.LineBasicMaterial({color:'#725443',transparent:true,opacity:.88,depthTest:false,depthWrite:false});
  const dims=[...windowInk];
  const segment=(x0,z0,x1,z1)=>dims.push(x0,.023,z0,x1,.023,z1);
  // Both estimated spans share the same baseline offset and extension ticks.
  const offset=.40, tick=.055;
  segment(0,-offset,11.4,-offset);segment(-offset,0,-offset,9.6);
  for(const x of [0,11.4]){segment(x,-.12,x,-offset-.10);segment(x-tick,-offset+tick,x+tick,-offset-tick);}
  for(const z of [0,9.6]){segment(-.12,z,-offset-.10,z);segment(-offset-tick,z+tick,-offset+tick,z-tick);}
  segment(.65,10.7,2.65,10.7);
  for(const x of [.65,1.65,2.65])segment(x,10.61,x,10.77);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(dims,3));
  const sheetLines=new THREE.LineSegments(sg,sheetInk);sheetLines.renderOrder=34;labels.add(sheetLines);
  function caption(message,x,z,width,turn=0) {
    const cv=document.createElement('canvas');cv.width=512;cv.height=80;
    const ct=cv.getContext('2d'); ct.font='600 48px monospace';ct.textAlign='center';ct.textBaseline='middle';
    const wt=ct.measureText(message).width+30;ct.fillStyle='rgba(248,244,231,.91)';ct.fillRect((cv.width-wt)/2,8,wt,64);
    ct.fillStyle='#453c32';ct.fillText(message,cv.width/2,41);
    const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,width*cv.height/cv.width),mat);
    plane.rotation.x=-Math.PI/2;if(turn)plane.rotateZ(turn);plane.position.set(x,.05,z);plane.renderOrder=35;labels.add(plane);
  }
  for(const [t,x,z,w] of [['LIVING',6.48,6.12,2.43],['KITCHEN / DINING',1.90,5.72,3.12],['STUDIO',2.01,7.25,2.06],
    ['MAIN BEDROOM',6.77,4.32,2.85],['BEDROOM 2',10.08,4.30,2.72],['BEDROOM 3',9.91,8.71,2.72],
    ['BATH 2',2.76,1.42,1.63],['BATH 1',4.36,2.60,1.63],['STORE',4.36,4.22,1.53],['ACCESS BALCONY',6.11,10.59,3.43]])caption(t,x,z,w);
  caption('≈ 11.40 m',5.70,-.40,2.22);
  caption('≈ 9.60 m',-.40,4.85,2.22,Math.PI/2);
  caption('2 m',2.67,10.38,1.55);
  const scape=new THREE.MeshBasicMaterial({map:outlook(THREE),side:THREE.DoubleSide,toneMapped:false});
  for(const [x,z,a] of [[5.7,-26,0],[5.7,33,Math.PI]]){
    const bg=new THREE.Mesh(new THREE.PlaneGeometry(56,23.3),scape);bg.position.set(x,3.4,z);bg.rotation.y=a;context.add(bg);
  }
  const hemi=new THREE.HemisphereLight('#fff4df','#c5ac93',1.34); scene.add(hemi);
  const sun=new THREE.DirectionalLight('#fff0d5',2.12);sun.position.set(-4,10,-9);sun.target.position.set(5,0,5);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(small?512:1024);
  Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:40});
  sun.shadow.normalBias=.021;sun.shadow.bias=-.00008;scene.add(sun,sun.target);
  for(const [x,y,z,intensity,dist,color] of [[6.2,2.32,9.1,7.7,7,'#fff6e5'],[.83,2.16,1.68,6.2,6.2,'#e3eddc'],
      [7.24,2.25,.42,8.3,6.7,'#edf2e9'],[10.02,2.18,.52,7.4,6.2,'#edf2e9'],[10.14,2.23,9.0,5.1,5.6,'#faf1dc'],
      [2.3,2.18,4.51,3.6,4.4,'#ffd9a7']]) {
    const light=new THREE.PointLight(color,intensity,dist,2);light.position.set(x,y,z);scene.add(light);
  }
  const ease=t=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);};
  function setPresentation(cutaway,progress) {
    cut.value=eaves+.15-(eaves+.15-1.18)*cutaway;
    paper.value=cutaway*(1-ease((progress-.50)/.22));
    caps.visible=cut.value<eaves+.001;
    labels.visible=cutaway>.60;
    if(labels.visible){
      const alpha=ease((cutaway-.60)/.34);
      for(const item of labels.children)item.material.opacity=alpha*(item===arcs?.72:1);
    }
    context.visible=cutaway<.95;
    ceilings.visible=cutaway<.15;
    entranceGroup.rotation.y=ease(progress/.038)*Math.PI/2;
    hemi.intensity=1.34+.25*cutaway;
  }
  setPresentation(1,0);return {setPresentation,colliders};
}
