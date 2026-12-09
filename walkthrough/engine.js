import * as THREE from "./vendor/three.module.min.js";
import { buildArchitecture } from "./architecture.js";
import { addFurnishings } from "./furnishings.js";
import { chapters, sampleRoute } from "./route.js";
import { bindFinishes } from "./finishes.js";

export function createTour(canvas) {
  const small = matchMedia("(pointer:coarse)").matches || innerWidth < 760;
  const context = canvas.getContext("webgl2", {alpha:false,antialias:true,powerPreference:small?"low-power":"high-performance"});
  if (!context) throw new Error("WebGL2 unavailable");
  const renderer = new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  renderer.debug.onShaderError=()=>{ throw new Error("This graphics device could not compile the walkthrough materials."); };
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.55));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#eeeae0");
  const camera = new THREE.PerspectiveCamera(48,1,.04,2500);
  const shell = buildArchitecture(THREE,scene);
  const furniture = addFurnishings(THREE,scene);
  const finishTime = bindFinishes(scene,chapters);
  let oldWidth=0, oldHeight=0;
  function draw(progress) {
    const width=Math.max(1,canvas.clientWidth), height=Math.max(1,canvas.clientHeight);
    if (width!==oldWidth || height!==oldHeight) {
      renderer.setSize(width,height,false);
      oldWidth=width; oldHeight=height;
    }
    camera.aspect=width/height;
    const pose=sampleRoute(progress,camera.aspect);
    camera.position.fromArray(pose.eye);
    camera.near=Math.max(.04,Math.min(35,(pose.eye[1]-3)*.05));
    camera.lookAt(...pose.target);
    camera.fov=pose.fov;
    camera.updateProjectionMatrix();
    finishTime.value=progress;
    shell.setPresentation(pose.cutaway,progress);
    furniture?.setPresentation?.(pose.cutaway,progress);
    renderer.render(scene,camera);
    return pose.chapterIndex;
  }
  return {draw};
}
