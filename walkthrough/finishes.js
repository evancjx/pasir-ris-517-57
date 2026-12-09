// Each stop reveals the proposed finish outwards from its focal surface.
const rooms = [
  ["entrance",4.25,9.45], ["living-room",7.55,7.85], ["study",1.55,8.25],
  ["kitchen-dining",2.40,4.75], ["common-bath",2.80,1.25], ["store",4.22,4.12],
  ["main-bedroom",7.18,2.12], ["ensuite",4.18,1.55],
  ["bedroom-2",10.20,2.12], ["bedroom-3",9.95,7.90]
];

export function bindFinishes(scene, chapters) {
  const time = { value: 0 };
  const starts = [], ends = [];
  for (const [id] of rooms) {
    const index = chapters.findIndex(item => item.id === id);
    const end = chapters[index].at;
    const previous = chapters[index - 1].at;
    starts.push(previous + (end - previous) * 0.08);
    ends.push(end);
  }
  const centres = rooms.map(([,x,z]) => `vec2(${x.toFixed(3)}, ${z.toFixed(3)})`).join(", ");
  const declarations = `
    uniform float tourTime;
    uniform float tourStart[10];
    uniform float tourEnd[10];
    varying vec3 tourWorld;
    int roomAt(vec2 p) {
      if(p.y > 9.59) return 0;
      if(p.y < 5.0) {
        if(p.x >= 8.54) return 8;
        if(p.x >= 5.23) return 6;
        if(p.x >= 3.46) return p.y > 3.10 ? 5 : 7;
        if(p.x >= 1.97 && p.y < 2.75) return 4;
        return 3;
      }
      if(p.x < 3.76) return p.y > 6.31 ? 2 : 3;
      if(p.x > 8.3 && (p.y > 6.28 || p.x > 9.52)) return 9;
      return 1;
    }
  `;
  const blend = `
    int tourRoom = roomAt(tourWorld.xz);
    vec2 tourOrigins[10] = vec2[10](${centres});
    float travel = smoothstep(tourStart[tourRoom],tourEnd[tourRoom],tourTime);
    float radius = mix(-0.45,12.0,travel);
    float dist = length(vec3(tourWorld.xz-tourOrigins[tourRoom], (tourWorld.y-0.82)*0.36));
    float mask = 1.0-smoothstep(radius-0.34,radius+0.34,dist);
    if (tourRoom==1) mask=max(mask,0.62*smoothstep(tourStart[0],tourEnd[0],tourTime));
    float boundary = 1.0-smoothstep(0.0,0.14,abs(radius-dist));
    float shade = max(0.0,dot(outgoingLight,vec3(0.2126,0.7152,0.0722)));
    vec3 paper = vec3(1.04,0.99,0.89) * (0.055 + 1.22*pow(shade/(shade+0.60),0.87));
    outgoingLight = mix(paper,outgoingLight,mask);
    outgoingLight = mix(outgoingLight,vec3(0.48,0.24,0.12),boundary*0.13);
    #include <opaque_fragment>
  `;
  const seen = new Set();
  scene.traverse(object => {
    if (!object.isMesh) return;
    for (const material of [].concat(object.material)) {
      if (!material?.isMeshStandardMaterial || material.transparent || seen.has(material)) continue;
      seen.add(material);
      const before = material.onBeforeCompile.bind(material);
      const key = material.customProgramCacheKey();
      material.customProgramCacheKey = () => key + "/pasir-ris-finish-1";
      material.onBeforeCompile = (shader, renderer) => {
        before(shader, renderer);
        shader.uniforms.tourTime = time;
        shader.uniforms.tourStart = {value: starts};
        shader.uniforms.tourEnd = {value: ends};
        shader.vertexShader = "varying vec3 tourWorld;\n" + shader.vertexShader.replace("#include <project_vertex>", `
          #include <project_vertex>
          vec4 tourLocal = vec4(transformed,1.0);
          #ifdef USE_BATCHING
            tourLocal = batchingMatrix * tourLocal;
          #endif
          #ifdef USE_INSTANCING
            tourLocal = instanceMatrix * tourLocal;
          #endif
          tourWorld = (modelMatrix * tourLocal).xyz;
        `);
        shader.fragmentShader = declarations + shader.fragmentShader.replace("#include <opaque_fragment>", blend);
      };
    }
  });
  return time;
}
