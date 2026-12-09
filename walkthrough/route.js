// All coordinates use metres. Page-up on the supplied drawing is world -Z.
const rad = Math.PI / 180;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const eyeHeight = 1.55;

const story = [
  ["floor-plan", "Furnished plan", "The shared access balcony runs along the front of the apartment.", 66],
  ["entrance", "At the entrance", "The front door opens directly into the living room beside the study.", 48],
  ["living-room", "Living room", "A low teak sofa and a terracotta-tiled coffee table frame the seating area.", 96],
  ["study", "Reading studio", "The future room becomes a quiet study with a desk by the front window.", 76],
  ["kitchen-dining", "Kitchen & dining", "Cane dining chairs sit beside the celadon-tiled cooking and washing areas.", 96],
  ["common-bath", "Common bathroom", "The shared bathroom opens off the narrow rear section of the kitchen.", 68],
  ["store", "Store", "The compact store opens onto the passage between the kitchen and bedrooms.", 48],
  ["main-bedroom", "Main bedroom", "A cane headboard and olive linen sit across from the ensuite wall.", 96],
  ["ensuite", "Ensuite", "The private bathroom is reached from the side of the main bedroom.", 68],
  ["bedroom-2", "Bedroom 2", "The second bedroom shares the rear window wall with the main bedroom.", 82],
  ["bedroom-3", "Bedroom 3", "A recessed doorway leads to the third bedroom on the access-balcony side.", 82],
  ["closing-plan", "Return to the plan", "The overhead view brings the rooms back into their original arrangement.", 92],
];
const stops = new Map(story.map(row => [row[0], { id: row[0], title: row[1], detail: row[2], hold: row[3] }]));

// Each shot specifies eye X, eye Z, horizontal bearing (0 faces -Z), pitch and lens.
// Consecutive points bracket portals on BOTH sides. A bearing can change while
// the eye holds still in a doorway, or remain steady while the eye backs out.
const shots = [
  [5.48,10.88,  -38,-4,58,"entrance"],
  [4.26, 9.86,    1,-3,58], [4.26, 9.42,   10,-4,58],
  [4.37, 8.98,   62,-6,57,"living-room"],
  [4.38, 7.55,   18,-4,58], [4.33, 6.85,  -66,-5,60],
  [3.90, 6.85,  -94,-5,60], [3.58, 6.85, -104,-5,60],
  [3.06, 6.86, -121,-7,56,"study"],
  [3.60, 6.85,  -94,-5,58], [4.22, 6.85,  -57,-4,58],
  [4.24, 5.79,  -48,-5,59], [3.91, 5.76,  -51,-6,60],
  [3.37, 5.74,  -39,-6,57,"kitchen-dining"],
  [1.31, 5.77,  -14,-5,58], [1.29, 4.28,   -3,-4,58],
  [1.28, 2.36,   18,-4,60], [1.32, 2.06,   71,-5,60],
  [1.81, 2.06,   76,-6,61], [2.28, 2.06,   50,-7,62,"common-bath"],
  [1.79, 2.06,   94,-6,61], [1.28, 2.07,  150,-5,59],
  [1.27, 4.28,  152,-6,58], [1.28, 5.75,  100,-5,58],
  [3.81, 5.74,   64,-4,58], [4.35, 5.68,    8,-5,60],
  [4.35, 5.15,    0,-7,60], [4.35, 4.83,   -3,-8,63,"store"],
  [4.35, 6.02,   26,-4,59], [5.04, 6.02,   65,-3,58], [5.65, 5.68,   80,-3,58],
  [7.79, 5.63,   25,-3,57], [7.79, 5.14,   -4,-4,57],
  [7.79, 4.43,  -25,-6,57], [6.69, 4.38,    8,-6,56],
  [5.79, 4.34,   36,-6,54,"main-bedroom"],
  [5.78, 3.37,   36,-5,57], [5.78, 2.35,   -7,-5,59],
  [5.78, 1.75,  -66,-5,60], [5.38, 1.75,  -84,-6,61],
  [4.91, 1.75, -101,-22,64,"ensuite"],
  [5.44, 1.75,  -83,-5,61], [5.78, 1.75, -139,-4,59],
  [5.78, 3.42, -192,-4,58], [5.89, 4.40, -248,-4,58],
  [7.80, 4.43, -223,-3,58], [7.80, 5.22, -195,-3,58],
  [7.85, 5.66, -233,-4,58], [8.57, 5.68, -283,-4,58],
  [9.01, 5.60, -332,-4,58], [9.01, 5.15, -353,-4,58],
  [9.01, 4.78, -348,-4,58], [9.04, 4.05, -330,-6,55,"bedroom-2"],
  [9.02, 4.78, -337,-4,57], [9.02, 5.33, -296,-3,58],
  [9.02, 5.70, -234,-4,58], [9.02, 6.08, -198,-4,58],
  [9.02, 6.44, -207,-4,58], [9.02, 6.91, -213,-6,56,"bedroom-3"],
  [9.02, 6.46, -190,-4,58], [9.02, 5.72, -143,-4,58],
  [8.15, 5.67, -108,-4,58], [6.30, 5.69, -104,-4,58],
  [5.04, 6.02, -127,-4,58], [4.40, 6.02, -171,-4,58], [4.33, 6.80, -212,-5,58],
  [4.30, 8.08, -277,-5,57], [4.26, 9.25, -323,-4,58],
  [4.26, 9.86, -349,-3,58], [5.48,10.88, -398,-4,58],
];
const planHold = stops.get("floor-plan").hold;
const descent = 164;
const ascent = 145;
const knots = [];
function mark(id, t) {
  const stop = stops.get(id);
  stop.start = t;
  stop.center = t + stop.hold * .5;
}
mark("floor-plan", 0);

let clock = planHold + descent;
for (let i = 0; i < shots.length; i++) {
  const row = shots[i];
  const prev = shots[i - 1];
  if (prev) {
    const distance = Math.hypot(row[0]-prev[0], row[1]-prev[1]);
    const turn = Math.abs(row[2]-prev[2]);
    clock += Math.max(7, distance * 30, turn * .66);
  }
  const values = row.slice(0,5);
  knots.push({time:clock, values});
  if (row[5]) {
    mark(row[5], clock);
    clock += stops.get(row[5]).hold;
    knots.push({time:clock, values});
  }
}
const exit = clock;
mark("closing-plan", exit + ascent);
const total = exit + ascent + stops.get("closing-plan").hold;
const orderedStops = [...stops.values()];
export const chapters = orderedStops.map(({id,title,detail,center,start},i)=>{
  const previous=orderedStops[i-1];
  const departure=previous ? previous.start+previous.hold : 0;
  const cue=previous ? mix(departure,start,id==="closing-plan" ? .12 : .58) : 0;
  return {id,title,detail,at:center/total,start:cue/total};
});

// Component-wise monotone Hermite interpolation. Tangents vanish at stops and
// reversals. This keeps each eye segment inside the rectangle of its endpoints.
function derivatives(points, i) {
  const b=points[i], a=points[i-1], c=points[i+1];
  return b.values.map((value,j) => {
    if (!a || !c) return 0;
    const left=b.time-a.time, right=c.time-b.time;
    const before=(value-a.values[j])/left, after=(c.values[j]-value)/right;
    if (before*after<=0) return 0;
    const wl=2*right+left, wr=right+2*left;
    return (wl+wr)/(wl/before+wr/after);
  });
}
function prepare(points) {
  points.forEach((point,i)=>{point.slope=derivatives(points,i)});
  return points;
}
function interpolate(points,time) {
  let lo=0, hi=points.length-1;
  while (hi-lo>1) {
    const mid=(hi+lo)>>1;
    if (time<points[mid].time) hi=mid; else lo=mid;
  }
  const a=points[lo], b=points[hi], length=b.time-a.time;
  const t=clamp((time-a.time)/length,0,1), inv=1-t, blend=ease(t);
  return a.values.map((value,j) =>
    mix(value,b.values[j],blend) + length*(t*inv*inv*a.slope[j]-t*t*inv*b.slope[j])
  );
}
prepare(knots);

// Lens, subject height and shot centre for the crane from the plan to the door.
// Only the distant part widens for a tall screen. The last key is exactly the
// standing eye of the first interior shot, independent of the device's aspect.
const projectionFov = 4;
const closingDistance = 2;
const lastFrame = 2*closingDistance*Math.tan(58*rad/2);
const arrivalYaw=-38*rad, arrivalTilt=4*rad;
const arrivalX=5.48+closingDistance*Math.sin(arrivalYaw)*Math.cos(arrivalTilt);
const arrivalZ=10.88-closingDistance*Math.cos(arrivalYaw)*Math.cos(arrivalTilt);
const crane = prepare([
  [0,   [5.70,0,5.68,89.68,projectionFov,12.75,1]],
  [.36, [5.57,.10,5.96,66,26,9.50,1]],
  [.65, [4.65,.71,8.13,32,48,4.65,1]],
  [.87, [4.26,1.23,8.91,12,55,2.44,.18]],
  [1,   [arrivalX,eyeHeight-closingDistance*Math.sin(arrivalTilt),arrivalZ,4,58,lastFrame,0]],
].map(([time,[x,y,z,pitch,fov,frame,cut]])=>({time,values:[x,y,z,pitch,Math.log(fov),Math.log(frame),cut]})));

function interiorFov(fov, aspect) {
  // A vertical lens on a narrow phone needs more field to see both the furniture
  // and the doorway. Cap it to preserve scale without excessive edge distortion.
  const portraitLens=2*Math.atan(Math.tan(32*rad)/aspect)/rad;
  return Math.max(fov, Math.min(78, portraitLens));
}

function cranePose(t,aspect) {
  const [x,y,z,tilt,logFov,logFrame,cutaway]=interpolate(crane,t);
  const fov=Math.exp(logFov), frame=Math.exp(logFrame);
  const widthFactor=Math.max(1,13.1/(12.75*aspect));
  const widen=1-ease(clamp(t/.62,0,1));
  const distance=frame*(1+(widthFactor-1)*widen)/(2*Math.tan(fov*rad/2));
  const angle=tilt*rad;
  const yaw=arrivalYaw*ease(clamp((t-.64)/.36,0,1)), horizontal=distance*Math.cos(angle);
  return {
    eye:[x-horizontal*Math.sin(yaw),y+distance*Math.sin(angle),z+horizontal*Math.cos(yaw)],
    target:[x,y,z],
    fov:mix(fov,interiorFov(fov,aspect),ease(clamp((t-.66)/.34,0,1))),
    cutaway:clamp(cutaway,0,1),
  };
}

export function sampleRoute(progress,aspect=1) {
  const t=clamp(Number.isFinite(progress)?progress:0,0,1)*total;
  const ratio=Math.max(.12,Number.isFinite(aspect)?aspect:1);
  let pose;
  if (t<=planHold+descent) {
    pose=cranePose(clamp((t-planHold)/descent,0,1),ratio);
  } else if (t>=exit) {
    pose=cranePose(1-clamp((t-exit)/ascent,0,1),ratio);
  } else {
    const [x,z,bearing,pitch,lens]=interpolate(knots,t);
    const yaw=bearing*rad, tilt=pitch*rad, horizontal=Math.cos(tilt);
    pose={
      eye:[x,eyeHeight,z],
      target:[x+Math.sin(yaw)*horizontal,eyeHeight+Math.sin(tilt),z-Math.cos(yaw)*horizontal],
      fov:interiorFov(lens,ratio),cutaway:0,
    };
  }
  let chapterIndex=0;
  for (let i=1;i<chapters.length;i++) {
    if (t/total + 1e-10 < chapters[i].start) break;
    chapterIndex=i;
  }
  return {...pose,chapterIndex};
}
