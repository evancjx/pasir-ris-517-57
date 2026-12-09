// Proposed furniture and fittings in metres, aligned to the apartment plan.
export function addFurnishings(THREE, scene) {
  const T = THREE;
  const TAU = Math.PI * 2;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const collection = new T.Group();
  const overhead = new T.Group();
  collection.name = "Tropical-modern interiors";
  overhead.name = "Hanging fixtures";
  collection.add(overhead);
  scene.add(collection);
  const colliders = [];
  const batches = new Map();
  const matrixStack = [new T.Matrix4()];
  const matrix = () => matrixStack[matrixStack.length - 1];
  let room = "Living";
  let hanging = false;

  // All finish maps are original and periodic. UVs below are measured in metres.
  function finishMap(kind, repeats) {
    const n = 128;
    const pixels = new Uint8Array(n*n*4);
    let seed = 34133;
    for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const noise = seed / 4294967296;
      const u=x/n, w=y/n;
      let brightness = .96;
      if (kind === "wood") {
        const wave = .12*Math.sin(TAU*u)+.05*Math.sin(TAU*(3*u+w));
        const grain = .5+.5*Math.sin(TAU*(16*w+wave+1.4*Math.sin(TAU*(w+u))*.12));
        const vein = Math.pow(grain,7);
        brightness = .98-.20*vein-.055*Math.sin(TAU*(3*w+wave))-.09*noise;
      } else if (kind === "cane") {
        const strand = t=>Math.abs(Math.sin(TAU*t));
        const warp=strand(4*u), weft=strand(4*w), diag=strand(4*(u+w)), diag2=strand(4*(u-w));
        brightness = (warp<.47 || weft<.48) ? .89+.08*noise : (diag<.34 || diag2<.32) ? .67+.08*noise : .28+.09*noise;
      } else if (kind === "jute") {
        brightness=.83+.08*Math.cos(TAU*16*w+.8*Math.sin(TAU*12*u))+.05*Math.cos(TAU*12*u)-.05*noise;
      } else if(kind === "linen"){
        brightness=.93+.032*Math.sin(TAU*29*w)+.024*Math.sin(TAU*31*u)-.048*noise;
      } else {
        brightness=.92+.07*noise+.022*Math.sin(TAU*(u+w));
      }
      const value=Math.min(255, Math.max(0,Math.round(255*brightness)));
      const i=4*(y*n+x); pixels[i]=pixels[i+1]=pixels[i+2]=value; pixels[i+3]=255;
    }
    const t=new T.DataTexture(pixels,n,n,T.RGBAFormat);
    t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=T.RepeatWrapping;
    t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true; t.anisotropy=4; t.repeat.set(...repeats); t.needsUpdate=true;
    return t;
  }
  const maps={
    wood:finishMap("wood",[.69,2.7]), cane:finishMap("cane",[7,7]),
    linen:finishMap("linen",[3,3]), jute:finishMap("jute",[9,9]),
    pottery:finishMap("pottery",[2,2])
  };
  const materials={};
  function mat(name,color,roughness=.72,texture,extra={}) {
    materials[name]=new T.MeshStandardMaterial({name,color,roughness,map:texture||null,...extra});
  }
  mat("teak","#aa784f",.46,maps.wood);
  mat("dark teak","#775137",.47,maps.wood);
  mat("teak edge","#b38763",.45,maps.wood);
  mat("cream linen","#f4ecd9",.98,maps.linen);
  mat("ivory","#fff9e8",.90,maps.linen);
  mat("moss","#87916a",.92,maps.linen);
  mat("clay fabric","#b67954",.95,maps.linen);
  mat("cane","#cea56d",.68,maps.cane);
  mat("woven","#c7af86",.98,maps.jute);
  mat("rug edge","#b49d74",.98,maps.jute);
  mat("terracotta","#b26c4d",.34,maps.pottery);
  mat("grout","#e2d7c3");
  mat("celadon","#a9b398",.28,maps.pottery);
  mat("celadon light","#b8bfa5",.32,maps.pottery);
  mat("celadon deep","#a5af93",.26,maps.pottery);
  mat("bronze","#75563a",.38,null,{metalness:.47});
  // Moderately metallic for readable brushed steel in rooms with no custom HDRI.
  mat("steel","#b8b8ad",.32,null,{metalness:.44});
  mat("sink well","#737e7c",.40,null,{metalness:.36});
  mat("charcoal","#373832",.54);
  mat("paper","#ede1c6",.93);
  mat("ochre","#cc9b60",.84);
  mat("russet","#975b47",.83);
  mat("ceramic","#f5efdf",.26,null,{metalness:.025});
  mat("porcelain","#ddded0",.28);
  mat("greenware","#819280",.28,maps.pottery);
  mat("fruit","#a6a54e",.54);
  mat("leaf","#68845d",.76);
  mat("light leaf","#94a278",.8);
  mat("globe","#fff1cf",.43,null,{emissive:"#ffdec0",emissiveIntensity:.49});
  mat("glass","#d5ebe4",.12,null,{transparent:true,opacity:.20,depthWrite:false});
  const parts=new Map();
  function cached(key,make){if(!parts.has(key))parts.set(key,make());return parts.get(key);}
  // These contours use the same local dimensions and transforms as the meshes.
  // Depth testing keeps hidden cabinet plinths and underlying cushion seams out of plan.
  const inkPoints = [];
  function contour(x,y,z,w,d,r,rx=0,ry=0,rz=0,oval=false) {
    const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
    transform.setPosition(x,y,z); transform.premultiply(matrix());
    const outline=[];
    if(oval){
      for(let i=0;i<40;i++){
        const a=TAU*i/40; outline.push(v(w*.5*Math.cos(a),0,d*.5*Math.sin(a)));
      }
    }else{
      const corner=Math.min(r,w/2,d/2);
      for(let side=0;side<4;side++){
        const cx=(side===0||side===3?1:-1)*(w*.5-corner);
        const cz=(side<2?1:-1)*(d*.5-corner);
        for(let j=0;j<=3;j++){
          const a=(side+j/3)*Math.PI*.5;
          outline.push(v(cx+corner*Math.cos(a),0,cz+corner*Math.sin(a)));
        }
      }
    }
    for(const pt of outline)pt.applyMatrix4(transform);
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      inkPoints.push(a.x,a.y,a.z,b.x,b.y,b.z);
    }
  }
  const rootBox=cached("box",()=>new T.BoxGeometry(1,1,1));
  const sphere=cached("globe",()=>new T.SphereGeometry(1,24,14));
  const cylinder=cached("cylinder",()=>new T.CylinderGeometry(1,1,1,28));
  const orientation=new T.Euler();
  const q=new T.Quaternion();
  const m4=new T.Matrix4();
  const nm=new T.Matrix3();
  const p=new T.Vector3(), norm=new T.Vector3();
  function place(x,z,angle,fn) {
    const m = new T.Matrix4().makeRotationY(angle);
    m.setPosition(x,0,z);
    matrixStack.push(matrix().clone().multiply(m)); fn(); matrixStack.pop();
  }
  // Bake the furniture into one indexed mesh per room and finish.
  function add(geom, finish, x,y,z, sx=1,sy=1,sz=1, rx=0,ry=0,rz=0) {
    const key=room+"/"+finish+(hanging?"/ceiling":"");
    if(!batches.has(key))batches.set(key,{finish,room,hanging,pos:[],normal:[],uv:[],idx:[]});
    const b=batches.get(key);
    q.setFromEuler(orientation.set(rx,ry,rz));
    m4.compose(v(x,y,z),q,v(sx,sy,sz)).premultiply(matrix());
    nm.getNormalMatrix(m4);
    const first=b.pos.length/3;
    const a=geom.attributes.position, normals=geom.attributes.normal;
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(m4);
      norm.fromBufferAttribute(normals,i).applyMatrix3(nm).normalize();
      b.pos.push(p.x,p.y,p.z); b.normal.push(norm.x,norm.y,norm.z);
      if(Math.abs(norm.y)>.65)b.uv.push(p.x,p.z);
      else if(Math.abs(norm.x)>Math.abs(norm.z))b.uv.push(p.z,p.y);
      else b.uv.push(p.x,p.y);
    }
    const id=geom.index;
    if(id)for(let i=0;i<id.count;i++)b.idx.push(first+id.getX(i));
    else for(let i=0;i<a.count;i++)b.idx.push(first+i);
  }
  // Small-radius timber edges and soft upholstery use a rounded cube grid.
  function roundGeom(w,h,d,r) {
    const key=[w,h,d,r].join("/");
    return cached(key,()=>{
      const g=new T.BoxGeometry(1,1,1,5,5,5);
      const pos=g.attributes.position, n=g.attributes.normal;
      const radi=Math.min(r,w*.49,h*.49,d*.49);
      const xyz=[0,0,0], c=[0,0,0];
      for(let i=0;i<pos.count;i++){
        const orig=[pos.getX(i),pos.getY(i),pos.getZ(i)];
        [w,h,d].forEach((dim,k)=>{
          const t=orig[k], abs=Math.abs(t);
          const inside=dim/2-radi;
          xyz[k]=Math.sign(t)*(inside+Math.max(0,(abs-.1)/.4)*radi);
          c[k]=Math.min(inside,Math.max(-inside,xyz[k]));
        });
        const dir=v(xyz[0]-c[0],xyz[1]-c[1],xyz[2]-c[2]).normalize();
        pos.setXYZ(i,c[0]+dir.x*radi,c[1]+dir.y*radi,c[2]+dir.z*radi);
        n.setXYZ(i,dir.x,dir.y,dir.z);
      }
      return g;
    });
  }
  function box(x,y,z,w,h,d,finish,r=0,rx=0,ry=0,rz=0) {
    if(!hanging && w>.15 && d>.12 && h>.012 && (finish!=="grout"))
      contour(x,y+h/2+.006,z,w,d,Math.min(r,.065),rx,ry,rz);
    if(r>0)add(roundGeom(w,h,d,r),finish,x,y,z,1,1,1,rx,ry,rz);
    else add(rootBox,finish,x,y,z,w,h,d,rx,ry,rz);
  }
  function disc(x,y,z,w,h,d,finish,rx=0,ry=0,rz=0) {
    if(!hanging && w>.16 && d>.14 && Math.abs(rx)+Math.abs(rz)<.01)
      contour(x,y+h/2+.005,z,w,d,0,rx,ry,rz,true);
    add(cylinder,finish,x,y,z,w/2,h,d/2,rx,ry,rz);
  }
  function bulb(x,y,z,w,h,d,finish,rx=0,ry=0,rz=0) {
    if(!hanging && w>.21 && d>.18)
      contour(x,y+.005,z,w,d,0,rx,ry,rz,true);
    add(sphere,finish,x,y,z,w/2,h/2,d/2,rx,ry,rz);
  }
  function rod(x,y,z,xx,yy,zz,r,finish,r2=r) {
    const a=v(x,y,z),b=v(xx,yy,zz),dir=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.clone().normalize()));
    const g=cached("rod"+(r2/r).toFixed(4),()=>new T.CylinderGeometry(r2/r,1,1,10));
    add(g,finish,mid.x,mid.y,mid.z,r,dir.length(),r,rot.x,rot.y,rot.z);
  }
  function turned(x,y,z,profile,finish,stretch=1) {
    const key="lathe"+profile.flat().join(",");
    const g=cached(key,()=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),32));
    add(g,finish,x,y,z,1,1,stretch);
  }
  function bounds(name,x0,x1,z0,z1,y0,y1) {
    colliders.push({name,x0,x1,z0,z1,y0,y1});
  }
  function rug(x,z,w,d) {
    box(x,.012,z,w,.016,d,"rug edge",.006);
    box(x,.022,z,w-.064,.008,d-.064,"woven",.003);
  }
  function lamp(x,y,z,scale=1) {
    disc(x,y+.019*scale,z,.172*scale,.038*scale,.172*scale,"bronze");
    disc(x,y+.087*scale,z,.065*scale,.11*scale,.065*scale,"bronze");
    bulb(x,y+.225*scale,z,.22*scale,.22*scale,.22*scale,"globe");
  }
  function book(x,y,z,w,d,color,a=0) {
    box(x,y+.014,z,w,.020,d,"paper",0,0,a);
    box(x,y+.028,z,w+.006,.007,d+.006,color,0,0,a);
    box(x,y+.002,z,w+.006,.004,d+.006,color,0,0,a);
  }
  function bowl(x,y,z,r,finish) {
    turned(x,y,z,[[.015,0],[r*.42,.003],[r,.057],[r,.066],[r*.91,.065],[r*.5,.018],[.001,.015]],finish);
  }
  function vase(x,y,z,scale=1) {
    const g=[[.001,0],[.050,0],[.062,.038],[.066,.094],[.043,.144],[.032,.167],[.033,.179],[.028,.180],[.027,.161]];
    turned(x,y,z,g.map(([a,b])=>[a*scale,b*scale]),"greenware");
    for(let i=0;i<6;i++) {
      const angle=i*2.39996, endX=x+Math.cos(angle)*(.10+.045*(i%2))*scale, endZ=z+Math.sin(angle)*.125*scale;
      const endY=y+(.29+.04*(i%3))*scale;
      rod(x,y+.155*scale,z,endX,endY,endZ,.0025*scale,"leaf");
      for(let n=1;n<=3;n++){
        const t=n/4; const a=angle+n*1.7;
        const lx=x+(endX-x)*t+Math.cos(a)*.02,lz=z+(endZ-z)*t+Math.sin(a)*.018;
        bulb(lx,y+.16*scale+(endY-y-.16*scale)*t,lz,.032*scale,.012*scale,.078*scale,n%2?"leaf":"light leaf",.5,a);
      }
    }
  }
  function armchair(x,z,angle,finish="moss"){
    place(x,z,angle,()=>{
      for(const side of [-1,1]) {
        rod(side*.30,.08,.32,side*.27,.38,.22,.033,"teak",.023);
        rod(side*.28,.08,-.31,side*.27,.72,-.24,.026,"teak");
        box(side*.30,.53,.02,.050,.065,.68,"teak",.019,-.065);
      }
      box(0,.32,.03,.65,.09,.62,"dark teak",.024);
      box(0,.405,.05,.59,.12,.54,finish,.055);
      box(0,.64,-.25,.57,.48,.13,finish,.056,-.20);
    });
  }
  function artOnSide(x,y,z,w,h,front) {
    const sign=front;
    box(x,y,z,.034,h+.055,w+.055,"teak edge",.007);
    box(x+sign*.019,y,z,.015,h,w,"paper");
    box(x+sign*.028,y,z,.007,h*.72,w*.75,"ochre");
    box(x+sign*.035,y+.015,z-w*.16,.008,h*.75,w*.19,"russet");
    box(x+sign*.035,y-h*.16,z+w*.14,.008,h*.23,w*.36,"cream linen");
    disc(x+sign*.037,y+h*.15,z+w*.09,w*.27,.009,w*.27,"terracotta",0,0,Math.PI/2);
  }
  // Living room. The left-hand strip leads directly from the entrance to the hall.
  rug(6.59,7.69,3.03,2.97);
  for (const x of [7.23,7.95]) for (const z of [6.58,8.70])
    rod(x,.04,z,x,.29,z,.043,"dark teak",.034);
  box(7.61,.283,7.60,.86,.15,2.42,"teak",.044);
  box(7.99,.58,7.60,.13,.56,2.38,"teak",.046,0,0,-.09);
  for(let i=0;i<3;i++) {
    const z=6.84+.76*i;
    box(7.57,.448,z,.77,.19,.75,"cream linen",.082);
    box(7.90,.693,z,.215,.52,.73,"cream linen",.083,0,0,-.10);
  }
  for(const z of [6.40,8.79]){
    box(7.60,.65,z,.87,.082,.097,"teak",.035);
    rod(7.26,.28,z,7.24,.63,z,.036,"teak",.030);
    rod(7.98,.30,z,7.98,.66,z,.032,"teak");
  }
  box(7.73,.668,6.83,.160,.342,.39,"clay fabric",.077,.15,.05,-.23);
  box(7.76,.69,8.30,.145,.35,.379,"ivory",.061,-.07,-.04,-.31);
  bounds("sofa",7.10,8.07,6.34,8.86,.12,.93);
  disc(6.04,.17,7.64,.62,.29,.84,"dark teak");
  disc(6.04,.343,7.64,.91,.13,1.15,"terracotta");
  disc(6.04,.409,7.64,.911,.008,1.151,"terracotta");
  // Each grout strip is clipped to the oval edge.
  for(let line=-3;line<=3;line++) {
    const a=line*.135;
    const dz=2*.573*Math.sqrt(Math.max(0,1-(a/.455)**2));
    box(6.04+a,.414,7.64,.005,.002,dz,"grout");
  }
  for(let line=-4;line<=4;line++){
    const a=line*.134;
    const dx=2*.454*Math.sqrt(Math.max(0,1-(a/.575)**2));
    box(6.04,.414,7.64+a,dx,.002,.005,"grout");
  }
  bounds("coffee table",5.58,6.50,7.06,8.22,0,.42);
  book(5.93,.419,7.91,.215,.137,"paper",.08);
  book(5.944,.449,7.90,.196,.145,"ochre",.035);
  vase(6.09,.417,7.43,.82);
  bowl(5.88,.419,7.56,.094,"ceramic");
  box(7.65,.25,9.13,.43,.48,.40,"teak",.015);
  lamp(7.65,.49,9.13);
  box(7.69,.224,6.11,.39,.42,.33,"teak",.018);
  book(7.68,.437,6.11,.17,.12,"moss",-.10);
  box(3.94,.19,8.16,.22,.34,1.22,"dark teak",.014);
  box(3.94,.37,8.16,.24,.04,1.25,"teak",.01);
  box(3.91,.638,8.18,.049,.47,.82,"charcoal",.014);
  box(3.98,.416,8.18,.074,.018,.31,"bronze");
  artOnSide(8.155,1.56,7.68,1.02,.76,-1);
  hanging=true;
  const fx=6.28, fz=7.66;
  disc(fx,2.543,fz,.15,.06,.15,"bronze");
  rod(fx,2.56,fz,fx,2.38,fz,.021,"bronze");
  bulb(fx,2.34,fz,.205,.11,.205,"bronze");
  for(let i=0;i<3;i++)place(fx,fz,TAU*i/3+.17,()=>{
    box(.325,2.348,.035,.49,.033,.101,"dark teak",.015,0,-.16,-.012);
    box(.535,2.353,.071,.115,.030,.097,"teak",.014,0,-.16);
  });
  hanging=false;

  // Kitchen. The wet counter wraps the common-bath wall at the rear.
  room="Kitchen and dining";
  const westX=.422, zStart=1.63, zEnd=5.96;
  box(westX,.11,(zEnd+zStart)/2,.46,.11,zEnd-zStart-.065,"dark teak");
  box(westX,.463,(zEnd+zStart)/2,.54,.687,zEnd-zStart,"teak");
  box(westX,.834,(zEnd+zStart)/2,.596,.052,zEnd-zStart+.02,"steel",.009);
  for(let i=0;i<7;i++){
    const z=zStart+.31+i*.61;
    box(.701,.481,z,.020,.64,.59,"teak",.006);
    rod(.72,.71,z-.090,.72,.71,z+.090,.010,"bronze");
  }
  function tileLeft(x,z0,z1,y0,y1) {
    box(x-.006,(y0+y1)*.5,(z0+z1)*.5,.017,y1-y0,z1-z0,"grout");
    const rows=Math.round((y1-y0)/.13), cols=Math.round((z1-z0)/.13);
    const h=(y1-y0)/rows,w=(z1-z0)/cols;
    const finishes=["celadon","celadon","celadon deep","celadon","celadon light","celadon"];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
      box(x+.007,y0+(j+.5)*h,z0+(i+.5)*w,.012,h-.0035,w-.0035,finishes[(i*7+j*19+i*j)%6]);
  }
  function tileBack(z,x0,x1,y0,y1) {
    box((x0+x1)/2,(y0+y1)/2,z-.006,x1-x0,y1-y0,.016,"grout");
    const rows=Math.round((y1-y0)/.13), cols=Math.round((x1-x0)/.13);
    const h=(y1-y0)/rows, w=(x1-x0)/cols;
    const finishes=["celadon","celadon light","celadon","celadon deep","celadon","celadon"];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
      box(x0+(i+.5)*w,y0+(j+.5)*h,z+.006,w-.0035,h-.0035,.012,finishes[(i*5+j*11+i*j)%6]);
  }
  tileLeft(.120,zStart,zEnd,.846,1.55);
  tileBack(2.855,2.06,3.41,.846,1.55);
  bounds("kitchen base cabinets",.11,.728,zStart,zEnd,0,.86);
  box(.426,.874,2.72,.43,.030,.615,"charcoal",.011);
  for(const x of [.316,.539])for(const z of [2.56,2.88]){
    disc(x,.893,z,.178,.018,.178,"steel");
    disc(x,.910,z,.133,.021,.133,"charcoal");
    for(const dir of [-1,1]){
      box(x+dir*.068,.924,z,.056,.016,.017,"charcoal");
      box(x,.924,z+dir*.067,.017,.016,.054,"charcoal");
    }
  }
  box(.277,1.708,2.72,.294,.155,.75,"teak",.008);
  box(.361,1.606,2.72,.48,.066,.765,"steel",.008);
  for(const z of [1.94,3.47]){
    box(.262,1.978,z,.26,.60,.66,"teak",.009);
    box(.403,1.98,z,.018,.586,.637,"dark teak",.003);
  }
  box(2.74,.11,3.113,1.28,.11,.42,"dark teak");
  box(2.74,.46,3.113,1.35,.67,.49,"teak");
  box(2.74,.83,3.113,1.39,.052,.535,"steel",.009);
  for(let i=0;i<3;i++){
    box(2.29+i*.451,.463,3.376,.435,.647,.021,"teak",.006);
    rod(2.20+i*.451,.71,3.392,2.37+i*.451,.71,3.392,.010,"bronze");
  }
  for(const x of [2.34,2.75]){
    box(x,.858,3.13,.395,.013,.351,"steel",.006);
    box(x,.866,3.13,.356,.008,.302,"sink well",.009);
    box(x,.872,3.13,.29,.006,.242,"steel",.002);
    disc(x,.878,3.15,.046,.004,.046,"sink well");
  }
  for(let j=0;j<8;j++)box(3.03+j*.043,.863,3.14,.011,.007,.295,"steel",.003);
  rod(2.57,.858,2.936,2.57,1.136,2.936,.017,"steel");
  rod(2.57,1.136,2.936,2.57,1.145,3.066,.015,"steel");
  rod(2.57,1.145,3.066,2.57,1.108,3.082,.013,"steel");
  bounds("double sink unit",2.04,3.44,2.85,3.39,0,.86);
  bowl(.431,.866,4.27,.115,"greenware");
  for(let i=0;i<3;i++)bulb(.40+i*.037,.936,4.25+(i%2)*.04,.065,.073,.064,"fruit");
  book(.41,.861,5.14,.231,.30,"ochre",.035);
  box(.31,.982,5.46,.072,.25,.224,"teak edge",.015,.025);
  const tx=2.27,tz=4.47;
  disc(tx,.739,tz,1.28,.064,.83,"teak");
  for(const x of [-.42,.42])for(const z of [-.24,.24])
    rod(tx+x*1.09,.025,tz+z*1.09,tx+x,.72,tz+z,.032,"teak",.041);
  bounds("dining table",1.63,2.91,4.05,4.89,.06,.78);
  function diningChair(x,z,angle){
    place(x,z,angle,()=>{
      box(0,.427,0,.36,.063,.362,"teak",.027);
      box(0,.464,0,.302,.021,.302,"cane",.008);
      for(const s of [-1,1]){
        rod(s*.156,.02,.149,s*.143,.404,.14,.017,"teak",.022);
        rod(s*.161,.02,-.16,s*.155,.78,-.195,.016,"teak",.020);
      }
      box(0,.66,-.176,.342,.237,.045,"teak",.02,-.13);
      box(0,.66,-.149,.291,.186,.012,"cane",.005,-.13);
      box(0,.66,-.202,.291,.186,.012,"cane",.005,-.13);
    });
    bounds("dining chair",x-.19,x+.19,z-.22,z+.22,.07,.8);
  }
  for(const dx of [-.285,.285]){diningChair(tx+dx,3.79,0);diningChair(tx+dx,5.146,Math.PI);}
  for(const ax of [-.30,.30])for(const az of [-.246,.246]){
    disc(tx+ax,.780,tz+az,.247,.008,.218,"woven");
    disc(tx+ax,.788,tz+az,.179,.012,.179,"ceramic");
    disc(tx+ax,.796,tz+az,.120,.004,.120,"porcelain");
  }
  bowl(tx,.773,tz,.129,"ceramic");
  for(let i=0;i<5;i++){
    const t=i*2.4;
    bulb(tx+.057*Math.cos(t),.83+Math.max(0,i-3)*.015,tz+.043*Math.sin(t),.066,.069,.064,"fruit");
  }
  hanging=true;
  disc(tx,2.555,tz,.114,.052,.114,"bronze");
  rod(tx,2.53,tz,tx,2.04,tz,.006,"bronze");
  disc(tx,2.022,tz,.088,.052,.088,"bronze");
  turned(tx,1.752,tz,[[.001,.0],[.170,0],[.235,.030],[.246,.060],[.21,.13],[.13,.19],[.035,.22]],"globe");
  hanging=false;
  // Cotton drapes wrap the foot and sides of each mattress. All three bedrooms
  // share the same joinery vocabulary, with size and orientation set by the plan.
  function bedcover(x,z,l,w) {
    const nx=30, nz=32, verts=[],idx=[];
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const s=i/nx,t=j/nz,u=s*2-1,a=t*2-1;
      const foot=Math.min(1,Math.max(0,(-u-.84)/.16));
      const side=Math.min(1,Math.max(0,(Math.abs(a)-.84)/.16));
      const xx=u<-.84?-l*.50-.043*Math.sin(Math.PI*foot/2):((u+.84)/1.84-.5)*l;
      const zz=Math.abs(a)<=.84?a/.84*w/2:Math.sign(a)*(w/2+.046*Math.sin(Math.PI*side/2));
      const hanging=Math.max(.20*foot**1.36,.225*side**1.32);
      const creases=.014*Math.sin(5*u+4*a)*Math.cos(5*a-u)+.011*Math.exp(-Math.pow((u-.27+.27*a)/.072,2));
      const ripple=side*.024*Math.sin(14*u+1)+foot*.018*Math.cos(15*a);
      verts.push(xx+ripple*foot,.606+creases-hanging,zz+Math.sign(a)*ripple*side);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
    add(geo,"cream linen",x,0,z);geo.dispose();
    const xFoot=x-l*.34;
    box(xFoot,.614,z,l*.22,.032,w+.07,"moss",.014);
    for(const sign of [-1,1])box(xFoot,.526,z+sign*(w/2+.042),l*.218,.161,.032,"moss",.014,.0,.0,.015*sign);
    for(const cx of [-.083,.083])box(xFoot+cx,.632,z,.008,.004,w+.072,"woven");
  }
  function pillow(x,z,width) {
    const nx=18,nz=14,coords=[],indices=[];
    for(const side of [1,-1]){
      const first=coords.length/3;
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++) {
        const u=i/nx*2-1,w=j/nz*2-1;
        const loft=Math.pow(Math.max(0,(1-u*u)*(1-w*w)),.49);
        coords.push(u*.218*(1-.073*w**6),side*(.013+.108*loft+.009*Math.sin(11*w+2*u)*Math.exp(-4*(1-Math.abs(u)))*loft),w*width*.5*(1-.07*u**6));
      }
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        const k=first+j*(nx+1)+i;const a=[k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2];
        if(side===-1)a.reverse();indices.push(...a);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(coords,3));g.setIndex(indices);g.computeVertexNormals();
    contour(x,.680,z,.436,width,.052,0,0,.085);
    add(g,"ivory",x,.665,z,1,1,1,0,0,.085);g.dispose();
  }
  function bed(x,z,l,w){
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*l*.40,.12,z+b*w*.39,.063,.22,.063,"dark teak");
    box(x,.251,z,l+.045,.162,w+.052,"dark teak",.019);
    box(x,.354,z,l,.099,w,"woven",.031);
    box(x,.478,z,l-.006,.195,w-.003,"ivory",.056);
    box(x+l*.5-.012,.60,z,.087,.96,w+.13,"teak",.024);
    for(const d of [-1,1]) {
      box(x+l*.5-.06,.79,z+d*w*.245,.012,.46,w*.45,"cane",.004);
      box(x+l*.5-.069,.558,z+d*w*.245,.015,.021,w*.45,"teak edge");
    }
    bedcover(x-.062,z,l-.145,w);
    if(w>1.30){pillow(x+l*.33,z-w*.232,w*.435);pillow(x+l*.325,z+w*.232,w*.43);}
    else pillow(x+l*.31,z,w*.65);
  }
  function nightstand(x,z){
    box(x,.089,z,.34,.16,.31,"dark teak",.012);
    box(x,.268,z,.415,.26,.39,"teak",.012);
    box(x,.403,z,.445,.033,.412,"teak edge",.012);
    box(x-.21,.310,z,.008,.103,.344,"teak edge");
    rod(x-.218,.316,z-.035,x-.218,.316,z+.035,.008,"bronze");
  }
  room="Main bedroom";
  rug(7.12,2.26,2.26,2.43);
  bed(7.18,2.205,2.03,1.56);
  bounds("main bed",6.12,8.29,1.37,3.05,0,1.10);
  nightstand(7.99,1.062); lamp(7.99,.429,1.062,.86);
  nightstand(7.99,3.36);book(7.968,.423,3.36,.16,.19,"ochre",.12);
  // Low piece against the back of the hall leaves the bedroom entrance clear.
  box(6.42,.31,4.822,1.46,.55,.21,"teak",.014);
  box(6.42,.324,4.708,1.38,.395,.019,"cane");
  box(6.42,.324,4.692,.029,.402,.019,"teak");
  bounds("main low cabinet",5.68,7.16,4.682,4.93,.02,.59);
  room="Bedroom 2";
  rug(10.07,2.22,2.27,2.47);
  bed(10.21,2.205,2.03,1.50);
  bounds("bedroom 2 bed",9.15,11.29,1.39,3.05,0,1.10);
  nightstand(10.98,1.034); lamp(10.98,.429,1.034,.88);
  nightstand(10.98,3.34); book(10.94,.422,3.34,.191,.140,"moss",.15);
  box(10.45,.315,4.72,1.38,.565,.28,"teak",.014);
  box(10.46,.32,4.572,1.31,.423,.015,"cane");
  artOnSide(11.305,1.58,3.65,.452,.54,-1);
  room="Bedroom 3";
  rug(10.29,7.49,1.56,2.62);
  place(10.28,7.30,Math.PI/2,()=>bed(0,0,1.98,.96));
  bounds("bedroom 3 bed",9.74,10.84,6.22,8.34,0,1.10);
  nightstand(10.92,5.99);lamp(10.92,.429,5.99,.88);
  artOnSide(11.294,1.51,7.90,.43,.53,-1);
  box(10.48,.386,8.99,1.19,.72,.34,"teak",.014);
  box(10.48,.396,8.808,1.11,.47,.015,"cane");
  book(10.82,.754,8.99,.216,.125,"ochre",.06);

  room="Study";
  rug(1.87,7.94,2.52,2.55);
  armchair(1.14,7.38,-.25);
  bounds("reading chair",.69,1.58,6.93,7.87,0,.91);
  box(1.68,.235,7.72,.32,.34,.31,"moss",.048,0,-.20);
  box(1.91,.766,8.95,1.28,.069,.62,"teak",.024);
  for(const sx of [-.51,.51])for(const sz of [-.22,.22])
    rod(1.91+sx,.015,8.95+sz,1.91+sx,.735,8.95+sz,.031,"teak",.035);
  bounds("studio desk",1.26,2.56,8.64,9.26,.06,.803);
  diningChair(1.91,8.46,0); lamp(1.51,.805,8.94,.80);book(2.11,.804,8.95,.19,.14,"moss",.11);
  // The inset side bookcase is only 24 cm deep.
  box(.236,.72,8.12,.182,1.38,2.02,"dark teak");
  for(let r=0;r<5;r++)box(.295,.13+r*.306,8.12,.25,.032,2.05,"teak edge");
  for(let r=0;r<4;r++)for(let n=0;n<12;n++){
    if((n+r*3)%8===2)continue;
    const h=.165+((n*7+r*13)%7)*.013;
    const width=.044+((n*5+r)%4)*.009,z=7.28+n*.143;
    const surf=["moss","paper","clay fabric","ochre","cream linen"][(n+2*r)%5];
    box(.337,.151+r*.306+h/2,z,.142,h,width,surf,.004);
  }
  bounds("bookcase",.11,.423,7.08,9.16,0,1.42);
  room="Store";
  for(const x of [3.81,4.93])for(const z of [3.43,3.80])box(x,.844,z,.035,1.64,.038,"dark teak");
  for(let r=0;r<5;r++){
    const yy=.115+.345*r;box(4.37,yy,3.62,1.18,.029,.43,"teak");
    for(const dx of [-.28,.27]) {
      if(r===4&&dx>0)continue;
      box(4.37+dx,yy+.123,3.62,.435,.213,.34,r%2?"cane":"woven",.025);
      box(4.37+dx,yy+.15,3.795,.079,.028,.014,"dark teak",.005);
    }
  }
  bounds("store shelves",3.76,5.00,3.40,3.85,0,1.66);
  room="Bathrooms";
  function toilet(x,z,angle){
    place(x,z,angle,()=>{
      box(0,.538,-.214,.358,.328,.134,"ceramic",.045);
      box(0,.711,-.211,.364,.031,.148,"ceramic",.014);
      disc(.086,.730,-.2,.040,.004,.040,"steel");
      bulb(0,.229,.008,.34,.431,.50,"porcelain");
      bulb(0,.378,.039,.40,.177,.55,"ceramic");
      bulb(0,.444,.043,.392,.066,.525,"porcelain");
      bulb(0,.466,.043,.387,.046,.505,"ceramic");
    });
  }
  function washBasin(x,z,angle){
    place(x,z,angle,()=>{
      box(0,.586,0,.46,.42,.31,"teak",.015);
      box(0,.815,.015,.505,.055,.373,"ceramic",.023);
      bulb(0,.864,.025,.39,.077,.278,"porcelain");
      bulb(0,.881,.027,.285,.041,.182,"ceramic");
      disc(0,.903,.015,.033,.006,.033,"steel");
      rod(.017,.846,-.133,.017,1.012,-.133,.013,"steel");
      rod(.017,1.012,-.133,.017,1.012,-.055,.012,"steel");
      box(0,1.41,-.161,.465,.632,.023,"teak edge",.010);
      box(0,1.41,-.147,.425,.59,.009,"steel",.003);
    });
  }
  function shower(x,z) {
    rod(x,.94,z,x,1.99,z,.012,"steel");
    rod(x,1.99,z,x,1.99,z+.19,.012,"steel");
    disc(x,1.966,z+.19,.125,.020,.125,"steel");
    disc(x,1.953,z+.19,.108,.008,.108,"sink well");
    rod(x,1.008,z-.010,x,1.008,z+.039,.027,"steel");
    box(x,.025,z+.27,.121,.008,.121,"steel",.003);
  }
  // Common-bath fixtures face inward from the plan-right wall; ensuite fixtures
  // face inward from the plan-left wall, leaving its entrance on the east.
  toilet(3.045,.55,-Math.PI/2);washBasin(3.205,1.275,-Math.PI/2);
  shower(2.19,.09);
  bounds("common WC",2.76,3.36,.34,.77,0,.735);
  bounds("common basin",2.98,3.39,1.01,1.54,0,.91);
  toilet(3.878,2.36,Math.PI/2);washBasin(3.69,1.66,Math.PI/2);
  shower(4.66,.09);
  bounds("ensuite WC",3.57,4.20,2.14,2.58,0,.735);
  bounds("ensuite basin",3.51,3.91,1.40,1.92,0,.91);
  // Expose the largest forms as collision volumes. Textiles, art and table
  // accessories never alter circulation and need no additional path constraints.
  for(const b of batches.values()){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(b.pos,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(b.normal,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
    g.setIndex(b.idx);
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,materials[b.finish]);
    mesh.name=b.room+" / "+b.finish; mesh.castShadow=true; mesh.receiveShadow=true;
    (b.hanging?overhead:collection).add(mesh);
  }
  for(const geom of parts.values())geom.dispose();
  const inkGeometry=new T.BufferGeometry();
  inkGeometry.setAttribute("position",new T.Float32BufferAttribute(inkPoints,3));
  const inkMaterial=new T.LineBasicMaterial({color:"#554a3c",transparent:true,opacity:.67,depthWrite:false});
  const planInk=new T.LineSegments(inkGeometry,inkMaterial);
  planInk.name="Furniture plan outlines";
  planInk.renderOrder=3;
  collection.add(planInk);
  return {
    colliders,
    setPresentation(cutaway,progress=0) {
      overhead.visible=cutaway<.28;
      const fade=Math.min(1,Math.max(0,(cutaway-.80)/.20));
      planInk.visible=fade>0;
      inkMaterial.opacity=(progress>.5?.37:.67)*fade;
    }
  };
}
