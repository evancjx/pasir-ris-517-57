import {chapters} from "./route.js";

const byId = id => document.getElementById(id);
const journey=byId("journey"), stage=byId("stage"), canvas=byId("scene");
const controls=byId("controls"), start=byId("start"), status=byId("status");
const select=byId("chapter-select"), slider=byId("timeline"), enable=byId("enable");
const stills=byId("room-stills"), play=byId("play"), previous=byId("prev"), next=byId("next");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const clamp = value => Math.min(1,Math.max(0,value));
const selected = new URLSearchParams(location.search).get("chapter");
const entry = chapters.find(chapter=>chapter.id===selected);
let saved = entry?.at ?? 0;
let active=false, model, loading, expired=false, contextLost=false;
let frame=0, index=-1, playing=false, playStart=0, playOrigin=0, length=1;
const duration = 145000;
for (const [i,chapter] of chapters.entries()) select.add(new Option(chapter.title,String(i)));

function measure() {
  length=Math.round(Math.max(540,Math.min(900,innerHeight))*chapters.length*1.32);
  journey.style.setProperty("--travel",length+"px");
}
function setPlaying(value) {
  playing=value;
  play.textContent=value?"Pause tour":"Play tour";
  play.setAttribute("aria-pressed",String(value));
  if (value) {
    playOrigin=clamp(scrollY/length);
    if (playOrigin>=.9999) { playOrigin=0; window.scrollTo(0,0); }
    playStart=performance.now();
    requestDraw();
  }
}
function showChapter(i) {
  if (i===index) return;
  index=i;
  const chapter=chapters[i];
  select.value=String(i);
  byId("chapter-index").textContent=`Walkthrough · ${String(i+1).padStart(2,"0")} / ${chapters.length}`;
  byId("chapter-title").textContent=chapter.title;
  byId("chapter-description").textContent=chapter.detail;
  byId("file-button").hidden=typeof byId("room-file").showModal!=="function";
  previous.disabled=i===0; next.disabled=i===chapters.length-1;
}
function draw(now) {
  frame=0;
  if (!active) return;
  if (playing) {
    const pos=clamp(playOrigin+(now-playStart)/duration);
    window.scrollTo(0,Math.round(pos*length));
    if (pos===1) setPlaying(false);
  }
  saved=clamp(scrollY/length);
  try {
    showChapter(model.draw(saved));
    slider.value=String(Math.round(saved*10000));
    slider.setAttribute("aria-valuetext",chapters[index].title+" · "+Math.round(saved*100)+"%");
  } catch (error) {
    console.error("Walkthrough rendering failed",error);
    reading("The 3D view is unavailable. The ordered room stills are available below.");
  }
  if (playing) requestDraw();
}
function requestDraw() {
  if (active && !frame) frame=requestAnimationFrame(draw);
}
function seek(pos) {
  setPlaying(false); saved=clamp(pos);
  window.scrollTo(0,Math.round(saved*length));
  requestDraw();
}
function navigate(i) {
  if (i>=0 && i<chapters.length) seek(chapters[i].at);
}
function reading(message, openStills=false) {
  setPlaying(false);
  if (frame) cancelAnimationFrame(frame);
  frame=0; active=false;
  document.body.classList.remove("live");
  controls.hidden=true; byId("file-button").hidden=true; start.hidden=false; stills.hidden=false;
  byId("chapter-index").textContent="Apartment walkthrough";
  byId("chapter-title").textContent="Furnished plan";
  byId("chapter-description").textContent="Read the room views below or resume the walk through the model.";
  status.textContent=message;
  enable.hidden=false; enable.textContent=contextLost?"Retry 3D walkthrough":"Start 3D walkthrough";
  if (openStills) { stills.scrollIntoView(); byId("stills-title").focus({preventScroll:true}); }
  else window.scrollTo(0,0);
}
function activate() {
  if (contextLost) return;
  measure(); active=true; index=-1;
  document.body.classList.add("live"); stills.hidden=true; start.hidden=true; controls.hidden=false;
  window.scrollTo(0,Math.round(saved*length)); requestDraw();
}
async function startTour() {
  expired=false;
  status.textContent="Loading the 3D apartment…"; enable.hidden=true;
  if (model && !contextLost) { activate(); return; }
  if (contextLost) { reading("The graphics context is unavailable. You can read the room stills below."); return; }
  const timer=setTimeout(()=>{
    if (expired) return;
    expired=true;
    reading("The 3D apartment is taking longer to load. Read the room stills or continue waiting.");
    enable.textContent="Continue waiting";
  },9000);
  try {
    loading ??= import("./engine.js").then(module=>module.createTour(canvas));
    model=await loading;
    if (!expired && !contextLost) activate();
    else if (!contextLost) { status.textContent="The 3D apartment is ready."; enable.textContent="Start 3D walkthrough"; }
  } catch (error) {
    loading=undefined;
    console.warn("3D walkthrough unavailable",error);
    reading("This browser could not display the 3D apartment. Explore the stills below.");
  } finally { clearTimeout(timer); }
}
play.addEventListener("click",()=>setPlaying(!playing));
previous.addEventListener("click",()=>navigate(index-1));
next.addEventListener("click",()=>navigate(index+1));
select.addEventListener("change",()=>navigate(Number(select.value)));
slider.addEventListener("input",()=>seek(Number(slider.value)/10000));
enable.addEventListener("click",startTour);
const facts = {
  "floor-plan":["Teak, celadon tile, cream terrazzo and oak.","Approx. 11.40 m overall width on the supplied drawing."],
  "entrance":["Cream terrazzo and oiled teak.","The drawing marks a 100 mm drop to the shared access balcony."],
  "living-room":["Cream terrazzo, terracotta tile, jute and ivory upholstery.","Approx. 4.50 m frontage on the supplied drawing."],
  "study":["Teak shelving, woven cane and olive fabric.","Future-room bay approximately 3.75 m wide on the drawing."],
  "kitchen-dining":["Glazed celadon tile, stainless steel, teak and cane.","Kitchen and dining share the bay behind the study."],
  "common-bath":["Glazed tile and ceramic sanitaryware.","The common bathroom opens to the kitchen."],
  "store":["Warm plaster and timber shelving.","Approx. 1.90 m plan depth on the drawing."],
  "main-bedroom":["Oak, cane, teak and olive linen.","Approx. 3.30 m rear bay width on the drawing."],
  "ensuite":["Celadon tile and ceramic sanitaryware.","The door opens from the main bedroom."],
  "bedroom-2":["Oak, pale linen and timber joinery.","Approx. 2.85 m rear bay width on the drawing."],
  "bedroom-3":["Oak, olive textiles and teak storage.","Approx. 3.15 m front bay width on the drawing."],
  "closing-plan":["Teak, celadon tile, cream terrazzo and oak.","The same model returns to its opening camera position."]
};
const file=byId("room-file"), fileButton=byId("file-button");
fileButton.addEventListener("click",()=>{
  setPlaying(false);
  const chapter=chapters[index], [material,dimension]=facts[chapter.id];
  byId("file-title").textContent=chapter.title; byId("file-detail").textContent=chapter.detail;
  byId("file-material").textContent=material; byId("file-dimension").textContent=dimension;
  file.showModal();
});
file.addEventListener("close",()=>{if(!file.open && active)fileButton.focus({preventScroll:true})});
byId("to-stills").addEventListener("click",event=>{
  event.preventDefault(); expired=true; reading("Explore the apartment in stills, or return to the 3D walkthrough.",true);
});
for (const event of ["wheel","touchstart"]) addEventListener(event,()=>{if(playing)setPlaying(false)},{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)setPlaying(false)});
window.addEventListener("keydown",event=>{
  if (!active || event.altKey || event.metaKey || event.ctrlKey) return;
  const tag=event.target.tagName;
  if (["INPUT","SELECT","BUTTON","A"].includes(tag)) return;
  if (event.key==="ArrowLeft" || event.key==="ArrowRight") {
    event.preventDefault(); navigate(index+(event.key==="ArrowLeft"?-1:1));
  } else if(playing) setPlaying(false);
});
window.addEventListener("scroll",requestDraw,{passive:true});
window.addEventListener("resize",()=>{
  if (!active) return;
  const old=length; measure();
  if(old!==length)window.scrollTo(0,Math.round(saved*length));
  requestDraw();
});
if (typeof ResizeObserver==="function") new ResizeObserver(requestDraw).observe(stage);
canvas.addEventListener("webglcontextlost",event=>{
  event.preventDefault(); contextLost=true;
  reading("The graphics context was interrupted. The room stills are available below.");
});
canvas.addEventListener("webglcontextrestored",()=>{
  contextLost=false; status.textContent="The 3D view is ready again. Resume at the same position.";
  enable.textContent="Resume walkthrough"; enable.hidden=false;
});
motion.addEventListener("change",event=>{
  if(event.matches){expired=true;reading("Reduced motion is on. Read the stills or start the 3D walkthrough.");}
});
if (location.hash==="#room-stills" || location.hash.startsWith("#still-")) {
  reading("Read the stills or start the 3D walkthrough.");
  requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
} else if (motion.matches) {
  reading("Reduced motion is on. Explore the stills or start the 3D walkthrough.");
} else startTour();
