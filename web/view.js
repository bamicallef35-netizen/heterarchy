// The 3D stage: one house, its sun, and a clock that runs A, B, C and back to A.
import * as T from "./vendor/three.js";

export const AT = { A: 9 / 24, B: 89 / 24, C: 169 / 24 };   // frames 10, 90 and 170
const LENGTH = 239 / 24;
const HOUSES = {
  circle: { file: "circle.glb", from: [30, 9.5, 25.5], look: [0, 1.2, 0] },
  "rectangle-triangle": { file: "rectangle-triangle.glb", from: [42, 13.5, -20], look: [0, 1.2, 0] },
  tent: { file: "tent.glb", from: [34, 11, 31], look: [0, 2.4, 0] },
};

export function stage(canvas, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .5, 900);
  const HORIZON = new T.Color("#e9cdbd"), SAND = new T.Color("#dcb8a2");
  scene.fog = new T.Fog(HORIZON, 60, 330);

  // Sky: an even dusk, matched to the renders. Fog is mixed in after tone mapping,
  // so the sky writes its colours straight to the screen to meet the sand cleanly.
  const rgb = (c) => c.getRGB(new T.Color(), T.SRGBColorSpace);
  scene.add(new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { lo: { value: rgb(HORIZON) }, hi: { value: rgb(new T.Color("#98a3c4")) } },
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying float h; uniform vec3 lo, hi; void main(){ gl_FragColor = vec4(mix(lo, hi, smoothstep(.0, .34, h)), 1.); }",
  })));
  const ground = new T.Mesh(new T.CircleGeometry(560, 64), new T.MeshStandardMaterial({ color: SAND, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  scene.add(new T.HemisphereLight("#c9d0e8", "#d8a78c", 1.7));
  const sun = new T.DirectionalLight("#ffd9b4", 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  scene.add(sun);

  const orbit = new T.OrbitControls(camera, canvas);
  orbit.enableZoom = false; orbit.enablePan = false; orbit.maxPolarAngle = 1.5; orbit.minPolarAngle = .35;
  let dirty = true; orbit.addEventListener("change", () => (dirty = true));

  const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
  const cache = {}; let house = null, t = AT.A, goal = null, name = "";

  async function show(which) {
    name = which;
    cache[which] ??= loader.loadAsync(new URL(`models/${HOUSES[which].file}`, import.meta.url).href).then((g) => {
      g.scene.traverse((m) => {
        if (!m.isMesh) return;
        const see = m.material.name === "glass", glow = m.material.name === "glow";
        m.castShadow = !see && !glow; m.frustumCulled = false;
        m.receiveShadow = !see && !m.morphTargetInfluences;      // canvas is too thin to shade itself
        if (see) m.material.depthWrite = false;
      });
      const mixer = new T.AnimationMixer(g.scene); mixer.clipAction(g.animations[0]).play();
      return { root: g.scene, mixer };
    });
    const h = await cache[which];
    if (name !== which) return;
    if (house) scene.remove(house.root);
    house = h; scene.add(h.root);
    camera.position.set(...HOUSES[which].from); orbit.target.set(...HOUSES[which].look); frame();
    // A low sun over the viewer's left shoulder, whichever way the house is looked at.
    const a = Math.atan2(camera.position.z, camera.position.x) + .85; sun.position.set(34 * Math.cos(a), 17, 34 * Math.sin(a));
    house.mixer.setTime(t); dirty = true;
  }

  // Keep the house in the space the title and the board leave free.
  function frame() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    const wide = w > 760;
    camera.aspect = w / h; camera.fov = wide ? 31 : Math.min(62, 34 / Math.min(1, w / h) );
    if (wide) camera.setViewOffset(w, h, Math.min(230, w * .15), -h * .2, w, h);
    else camera.setViewOffset(w, h, 0, -h * .17, w, h);
    camera.updateProjectionMatrix(); orbit.update(); dirty = true;
  }
  new ResizeObserver(frame).observe(canvas);

  // Go the short way round the circle of states.
  function advance(dt) {
    if (goal === null || !house) return;
    let d = AT[goal] - t; d -= LENGTH * Math.round(d / LENGTH);
    if (Math.abs(d) < 1e-4) return;
    const move = still ? d : Math.sign(d) * Math.min(Math.abs(d), dt * 1.5);
    t = (t + move + LENGTH) % LENGTH; house.mixer.setTime(t); dirty = true;
  }
  let last = performance.now(), seen = true;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(canvas);
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!seen) return;
    advance(dt);
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  });

  return { show, go: (s) => (goal = s), hold: () => (goal = null), where: () => t };
}
