// KAIRO Terra 01 – produktový web s 3D modelem hodinek (model: CC BY 4.0, viz patička).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Nadpisy rozdělené na písmena (pro animaci) ---------- */
document.querySelectorAll('h1.reveal, h2.reveal').forEach((h) => {
  h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
  h.classList.remove('reveal');
  h.classList.add('split');
  let i = 0;
  [...h.childNodes].forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return;
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(' '); return; }
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      [...part].forEach((ch) => {
        const c = document.createElement('span');
        c.className = 'c';
        c.style.setProperty('--i', i++);
        c.textContent = ch;
        w.append(c);
      });
      frag.append(w);
    });
    node.replaceWith(frag);
  });
});

/* ---------- Odhalování textů při scrollu (funguje i bez 3D) ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.2 });
function startReveals() { document.querySelectorAll('.reveal, .split').forEach((el) => io.observe(el)); }

/* ---------- Načítací obrazovka ---------- */
const loader = (() => {
  const el = document.getElementById('loader');
  const countEl = document.getElementById('loader-count');
  const barEl = document.getElementById('loader-bar');
  const tasks = { fonts: false, libs: false, frame: false };
  const t0 = performance.now();
  const minTime = reduceMotion ? 200 : 1600;
  let shown = 0, finished = false;
  const onDone = [];
  if (document.fonts) document.fonts.ready.then(() => { tasks.fonts = true; }); else tasks.fonts = true;
  if (document.readyState === 'complete') tasks.libs = true; else window.addEventListener('load', () => { tasks.libs = true; });
  function finish() {
    if (finished) return;
    finished = true;
    countEl.textContent = '100';
    barEl.style.width = '100%';
    el.classList.add('done');
    document.documentElement.classList.remove('loading');
    setTimeout(() => el.remove(), 1300);
    onDone.forEach((fn) => fn());
  }
  function step() {
    if (finished) return;
    const done = Object.values(tasks).filter(Boolean).length / Object.keys(tasks).length;
    const timeCap = Math.min(1, (performance.now() - t0) / minTime);
    const target = Math.min(done, timeCap) * 100;
    shown += (target - shown) * 0.12;
    countEl.textContent = String(Math.round(shown));
    barEl.style.width = shown.toFixed(1) + '%';
    if (shown > 99.4) { setTimeout(finish, 250); return; }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  setTimeout(finish, 7000); // pojistka, kdyby se něco zaseklo
  return { tasks, onDone: (fn) => (finished ? fn() : onDone.push(fn)) };
})();
loader.onDone(startReveals);

/* ---------- Vlastní kurzor (jen pro myš) ---------- */
if (window.matchMedia('(pointer: fine)').matches && !reduceMotion) {
  document.documentElement.classList.add('has-cursor');
  const cur = document.querySelector('.cursor');
  const dot = cur.querySelector('.cursor-dot');
  const ring = cur.querySelector('.cursor-ring');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  window.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    cur.classList.toggle('hover', !!e.target.closest('a, button'));
  }, { passive: true });
  window.addEventListener('pointerdown', () => cur.classList.add('press'));
  window.addEventListener('pointerup', () => cur.classList.remove('press'));
  (function follow() {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(follow);
  })();
}

/* ---------- Tlačítko objednávky (demo) ---------- */
document.getElementById('order').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('order-note').textContent = 'Díky! Tohle je ukázkový web, takže objednávka nikam neodešla.';
});

/* ---------- Renderer a scéna ---------- */
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
  loader.tasks.frame = true;
  document.getElementById('nogl').hidden = false;
  canvas.style.display = 'none';
  throw err;
}
window.__kairoStarted = true;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1017);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0, 8);

/* ---------- Filmové efekty: záře, zrnitost, vinětace ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.14, 0.4, 1.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const filmPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.045 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uGrain; varying vec2 vUv;
    float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      float ca = 0.004 * dot(d, d);
      vec3 col = vec3(texture2D(tDiffuse, vUv + d * ca * 4.0).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca * 4.0).b);
      float v = smoothstep(0.95, 0.15, length(d * vec2(1.05, 1.15)));
      col *= mix(0.35, 1.0, v);
      col += (rand(vUv * 1000.0 + fract(uTime)) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
composer.addPass(filmPass);

const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 4, 5);
scene.add(key);
const rim = new THREE.DirectionalLight(0xff8a50, 1.2);
rim.position.set(-4, -1, -3);
scene.add(rim);


/* ---------- Pozadí: pomalu plynoucí topografická mapa ---------- */
const bgMat = new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: {
    uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uA: { value: new THREE.Color('#1b1f2a') }, uB: { value: new THREE.Color('#07080b') },
    uLine: { value: new THREE.Color('#d9c8a5') }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  },
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform float uTime; uniform vec2 uRes; uniform vec3 uA; uniform vec3 uB; uniform vec3 uLine; uniform vec2 uMouse;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec2 p = gl_FragCoord.xy / uRes.y * 1.4;
      vec2 m = (uMouse - uv) * vec2(uRes.x / uRes.y, 1.0);
      float h = fbm(p + vec2(uTime * 0.012, -uTime * 0.008)) + 0.12 * exp(-dot(m, m) * 6.0);
      vec3 col = mix(uB, uA, smoothstep(0.0, 1.1, 1.0 - length((uv - vec2(0.62, 0.55)) * vec2(1.2, 1.0))));
      float k = h * 16.0;
      float w = fwidth(k);
      float f = abs(fract(k) - 0.5);
      float line = smoothstep(0.5 - w * 1.4, 0.5, f);
      float major = mod(floor(k + 0.5), 5.0) < 0.5 ? 1.0 : 0.4;
      col = mix(col, uLine, line * major * 0.16);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bgMesh.frustumCulled = false;
bgMesh.renderOrder = -10;
scene.add(bgMesh);
scene.background = null;

/* ---------- Model hodinek (skutečný 3D model, licence CC BY 4.0) ---------- */
const watch = new THREE.Group();
scene.add(watch);
const hand = {};        // ručky: { obj, rest }
let gltfRef = null, variantNames = [];

function setVariant(name) {
  if (!gltfRef) return;
  const parser = gltfRef.parser;
  const idx = variantNames.indexOf(name);
  gltfRef.scene.traverse(async (o) => {
    if (!o.isMesh || !o.userData.gltfExtensions) return;
    const def = o.userData.gltfExtensions.KHR_materials_variants;
    if (!def) return;
    if (!o.userData.originalMaterial) o.userData.originalMaterial = o.material;
    const mapping = def.mappings.find((mp) => mp.variants.includes(idx));
    if (mapping) {
      o.material = await parser.getDependency('material', mapping.material);
      parser.assignFinalMaterial(o);
    } else {
      o.material = o.userData.originalMaterial;
    }
  });
}

// Klidová poloha ručky = úhel jejího nejvzdálenějšího bodu (model má ručky na 10:10)
function restAngle(obj) {
  let best = 0, ang = 0;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), z = p.getZ(i), d = x * x + z * z;
      if (d > best) { best = d; ang = Math.atan2(x, z); }
    }
  });
  return ang;
}

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
gltfLoader.load('assets/chronograph.glb', (gltf) => {
  gltfRef = gltf;
  variantNames = (gltf.userData.gltfExtensions?.KHR_materials_variants?.variants || []).map((v) => v.name);
  const model = gltf.scene;
  model.scale.setScalar(0.48);
  model.position.z = -0.29;
  model.traverse((o) => {
    if (o.isMesh) {
      // Cizí loga na klipu a zadním víku nahradíme čistým kovem
      if (o.name.startsWith('Clasp') || o.name.startsWith('Backplate')) {
        o.material = new THREE.MeshPhysicalMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.25 });
      }
      if (o.material) o.material.envMapIntensity = 1.15;
    }
  });
  ['Hand Hours', 'Hand Minutes', 'Hand Seconds'].forEach((n) => {
    const obj = model.getObjectByName(n);
    if (obj) hand[n] = { obj, rest: n === 'Hand Seconds' ? 0 : restAngle(obj) };
  });
  watch.add(model);
  setVariant('Midnight Gold');
  loader.tasks.model = true;
}, undefined, () => { loader.tasks.model = true; });
loader.tasks.model = false;

/* ---------- Animační stav (ovládá ho scroll) ---------- */
const state = {
  x: 1.75, y: -0.1, rx: 0.25, ry: -0.45, rz: 0, s: 1, spot: 0,
  // Detailní kamera: d = 0 běžný pohled, d = 1 kamera "přilepená" k hodinkám (souřadnice v prostoru hodinek)
  d: 0, lx: 2.4, ly: 0.5, lz: 0.9, ax: 1.0, ay: 0, az: 0,
  bg: '#1b1f2a', intro: reduceMotion ? 1 : 0,
};
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

let narrow = false;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  bgMat.uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  camera.aspect = w / h;
  narrow = camera.aspect < 0.8;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Výběr barevné varianty
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    setVariant(btn.dataset.variant);
    if (window.gsap && !reduceMotion) gsap.fromTo(watch.rotation, { z: -0.25 }, { z: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' });
  });
});

function setupScroll() {
  const progress = document.getElementById('progress');
  if (!window.gsap || !window.ScrollTrigger) {
    state.intro = 1;
    window.addEventListener('scroll', () => {
      const p = scrollY / (document.documentElement.scrollHeight - innerHeight);
      progress.style.width = (p * 100).toFixed(1) + '%';
    }, { passive: true });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut', duration: 1 },
    scrollTrigger: {
      trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: reduceMotion ? true : 1.2,
      onUpdate: (st) => { progress.style.width = (st.progress * 100).toFixed(1) + '%'; },
    },
  });
  const TAU = Math.PI * 2;
  // Každý krok odpovídá přibližně jedné sekci (výška sekcí ve style.css)
  tl.to(state, { x: -1.5, y: 0, rx: 0.15, ry: 0.75, s: 0.95, bg: '#2a2119' })            // manifest
    .to(state, { x: 1.6, rx: 0.3, ry: -1.2, rz: 0.12, s: 1.05, bg: '#18222a' })         // vlastnosti
    // Detail 01 – kamera přiletí k tlačítkům na boku
    .to(state, { x: 0, y: 0, rx: 0.15, ry: -0.2, rz: 0, s: 1, d: 1, lx: 3.1, ly: 0.7, lz: 1.4, ax: 0.9, ay: 0.05, az: 0.05, bg: '#101318' })
    // Detail 02 – přelet nad ciferník
    .to(state, { lx: 0.5, ly: -0.45, lz: 1.65, ax: 0.08, ay: 0.12, az: 0.15, bg: '#141a24' })
    // Detail 03 – kamera obletí pouzdro až k přezce, hodinky se přitom otočí
    .to(state, { lx: 3.4, ly: 0.2, lz: -1.1, ax: 0, ay: -0.2, az: -1.6, ry: Math.PI * 0.5, duration: 0.5, ease: 'power1.in' })
    .to(state, { lx: 1.5, ly: -2.1, lz: -5.3, ax: 0, ay: -0.5, az: -2.45, ry: Math.PI - 0.2, duration: 0.5, ease: 'power2.out', bg: '#2b1d12' })
    // 360° – hodinky se pomalu otáčí a ukazují popisky
    .to(state, { d: 0, x: 0, y: 0.35, rx: 0.35, ry: TAU - 0.9, rz: 0, s: 0.8, bg: '#151515' })
    .to(state, { spot: 1, ry: TAU + 0.5, duration: 1.5, ease: 'none' })
    .to(state, { spot: 0, x: 1.4, y: 0, rx: 0.12, ry: TAU + 0.35, s: 1, bg: '#1d2633' })    // barvy
    .to(state, { x: -1.4, rx: 0.3, ry: TAU - 0.5, rz: -0.15, bg: '#e8e2d6' })               // parametry (světlá)
    .to(state, { x: 0, y: 1.15, rx: 0.2, ry: TAU, rz: 0, s: 0.72, bg: '#2a1408' });         // objednávka

  if (window.Lenis && !reduceMotion) {
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target && a.id !== 'order') { e.preventDefault(); lenis.scrollTo(target, { duration: 1.6 }); }
    }));
    if (document.documentElement.classList.contains('loading')) { lenis.stop(); loader.onDone(() => lenis.start()); }
  }
  loader.onDone(() => gsap.to(state, { intro: 1, duration: 2.2, ease: 'expo.out' }));
}
if (window.gsap) setupScroll(); else window.addEventListener('load', setupScroll);

/* ---------- Popisky detailů v sekci 360° ---------- */
const spots = [
  [new THREE.Vector3(0.3, 0.42, 0.2), 'Safírové sklo'],
  [new THREE.Vector3(-0.78, 0.72, 0.18), 'Šroubovaná luneta'],
  [new THREE.Vector3(1.07, 0.45, 0.05), 'Tlačítka chronografu'],
  [new THREE.Vector3(0, 1.3, -0.7), 'Karbonový řemínek'],
  [new THREE.Vector3(0, -0.55, -2.5), 'Nerezová přezka'],
];
const labelsEl = document.getElementById('labels');
const labels = spots.map(([p, text]) => {
  const el = document.createElement('div');
  el.className = 'lbl';
  el.innerHTML = `<i></i><b></b><span>${text}</span>`;
  labelsEl.append(el);
  return { p, el, v: new THREE.Vector3(), n: new THREE.Vector3() };
});
const camDir = new THREE.Vector3();
function updateLabels(s) {
  const o = THREE.MathUtils.clamp((s - 0.15) / 0.3, 0, 1);
  if (o <= 0) { labels.forEach((l) => { l.el.style.opacity = '0'; }); return; }
  camera.getWorldDirection(camDir);
  const pts = labels.map((l) => {
    l.v.copy(l.p);
    watch.localToWorld(l.v);
    // Body na odvrácené straně hodinek schováme
    l.n.copy(l.v).sub(watch.position).normalize();
    const facing = THREE.MathUtils.clamp(-l.n.dot(camDir) * 3 + 0.4, 0, 1);
    l.v.project(camera);
    return { l, a: o * facing, x: (l.v.x * 0.5 + 0.5) * innerWidth, y: (-l.v.y * 0.5 + 0.5) * innerHeight };
  }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < pts.length; i++) pts[i].y = Math.max(pts[i].y, pts[i - 1].y + 28);
  pts.forEach(({ l, a, x, y }) => {
    l.el.style.opacity = a.toFixed(3);
    l.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 8).toFixed(1)}px)`;
  });
}

/* ---------- Smyčka vykreslování ---------- */
const clock = new THREE.Clock();
const camLocal = new THREE.Vector3(), lookLocal = new THREE.Vector3(), camBase = new THREE.Vector3();
const lookAt = new THREE.Vector3(), origin = new THREE.Vector3();
const bgCol = new THREE.Color();

function updateTime() {
  const now = new Date();
  const sec = now.getSeconds() + now.getMilliseconds() / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  const set = (n, frac) => { const h = hand[n]; if (h) h.obj.rotation.y = frac * Math.PI * 2 - h.rest; };
  set('Hand Seconds', Math.floor(sec) / 60); // tento model má "tikající" vteřinovku
  set('Hand Minutes', min / 60);
  set('Hand Hours', hr / 12);
}

let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const t = clock.getElapsedTime();
  updateTime();

  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;
  const xf = narrow ? 0 : 1;
  const yShift = narrow ? 0.9 : 0;
  const float = reduceMotion ? 0 : Math.sin(t * 0.9) * 0.05;
  const nd = 1 - state.d;
  const intro = state.intro;
  watch.position.set(state.x * xf, state.y + yShift * nd + float * nd, 0);
  watch.rotation.x = state.rx + mouse.y * 0.12 * nd;
  watch.rotation.y = state.ry + (mouse.x * 0.2 + (reduceMotion ? 0 : Math.sin(t * 0.4) * 0.05)) * nd - (1 - intro) * 2.4;
  if (!window.gsap?.isTweening(watch.rotation)) watch.rotation.z = state.rz;
  watch.scale.setScalar(state.s * (narrow ? 0.9 : 1) * (0.55 + 0.45 * intro));

  // Kamera: mísí běžný pohled a detailní záběr v prostoru hodinek
  watch.updateMatrixWorld();
  camLocal.set(state.lx, state.ly, state.lz);
  watch.localToWorld(camLocal);
  lookLocal.set(state.ax, state.ay, state.az);
  watch.localToWorld(lookLocal);
  camBase.set(0, 0, narrow ? 11 : 8);
  camera.position.lerpVectors(camBase, camLocal, state.d);
  lookAt.lerpVectors(origin, lookLocal, state.d);
  camera.lookAt(lookAt);

  // Pozadí: barva sekce + odvozená tmavší barva a barva vrstevnic
  bgCol.set(state.bg);
  bgMat.uniforms.uA.value.copy(bgCol);
  bgMat.uniforms.uB.value.copy(bgCol).multiplyScalar(0.35);
  const light = bgCol.r + bgCol.g + bgCol.b > 1.2;
  bgMat.uniforms.uLine.value.set(light ? '#3a3226' : '#e3d2ad');
  bgMat.uniforms.uTime.value = t;
  bgMat.uniforms.uMouse.value.set(mouse.x * 0.5 + 0.5, -mouse.y * 0.5 + 0.5);

  updateLabels(state.spot);
  filmPass.uniforms.uTime.value = t;
  composer.render();
  if (!loader.tasks.frame && loader.tasks.model) { loader.tasks.frame = true; window.__kairo3d = true; }
}
tick();
