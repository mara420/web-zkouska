// KAIRO Abyss 300 – potápěčské hodinky vymodelované přímo v kódu (žádné externí modely).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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


/* ---------- Materiály ---------- */
function noiseTexture(size, fn) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = fn(i % size, Math.floor(i / size));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const brushedMap = noiseTexture(256, (x, y) => 120 + Math.sin(y * 1.7) * 8 + Math.random() * 30);

const M = {
  brushed: new THREE.MeshPhysicalMaterial({ color: 0xd3d6da, metalness: 1, roughness: 0.3, roughnessMap: brushedMap, anisotropy: 0.6, envMapIntensity: 1.25 }),
  polished: new THREE.MeshPhysicalMaterial({ color: 0xeef0f2, metalness: 1, roughness: 0.05, envMapIntensity: 1.5 }),
  dialBlack: null, // nastaví se s texturou
  lume: new THREE.MeshStandardMaterial({ color: 0xf3f6ee, roughness: 0.5, emissive: 0x16201a, emissiveIntensity: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.4, roughness: 0.5 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8b56a, metalness: 1, roughness: 0.28 }),
  plate: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.45 }),
  ruby: new THREE.MeshPhysicalMaterial({ color: 0xc0122f, metalness: 0, roughness: 0.05, clearcoat: 1 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff, metalness: 0, roughness: 0, transparent: true, opacity: 0.06,
    clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1, envMapIntensity: 1.1, depthWrite: false,
  }),
  lens: new THREE.MeshPhysicalMaterial({
    color: 0xf4f8ff, metalness: 0, roughness: 0, transparent: true, opacity: 0.22,
    clearcoat: 1, specularIntensity: 1, envMapIntensity: 3, depthWrite: false,
  }),
};

/* ---------- Pomocné funkce ---------- */
function lathe(points, mat, segments = 160) {
  const g = new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), segments);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function disc(r, depth, mat, seg = 96) {
  const g = new THREE.CylinderGeometry(r, r, depth, seg);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function gear(teeth, rOuter, depth, mat) {
  const s = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = Math.floor(i / 2) % 2 === 0 ? rOuter : rOuter * 0.9;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  // paprsky kola: čtyři výřezy
  for (let k = 0; k < 4; k++) {
    const h = new THREE.Path();
    const a0 = k * Math.PI / 2 + 0.25, a1 = a0 + Math.PI / 2 - 0.5;
    h.absarc(0, 0, rOuter * 0.72, a0, a1, false);
    h.absarc(0, 0, rOuter * 0.3, a1, a0, true);
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  return new THREE.Mesh(g, mat);
}
function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const redraw = (...args) => { draw(c.getContext('2d'), size, ...args); tex.needsUpdate = true; };
  return { tex, redraw };
}

/* ---------- Model potápěčských hodinek KAIRO Abyss 300 ---------- */
const watch = new THREE.Group();
scene.add(watch);
const parts = []; // součástky pro rozložený pohled
function part(obj, name, offset, anchor, labelSide = 1) {
  watch.add(obj);
  parts.push({ obj, name, base: obj.position.clone(), offset: new THREE.Vector3(...offset), anchor: new THREE.Vector3(...anchor), side: labelSide });
  return obj;
}

// Pouzdro
const caseGroup = new THREE.Group();
caseGroup.add(lathe([
  [0, -0.24], [0.78, -0.24], [0.9, -0.23], [0.98, -0.19], [1.03, -0.12], [1.045, -0.04],
  [1.045, 0.06], [1.035, 0.11], [1.0, 0.14], [0.9, 0.14], [0.9, 0.04], [0, 0.04],
], M.brushed));
caseGroup.add(lathe([[0.898, 0.04], [0.898, 0.15]], M.dark));
// Ouška – mohutná, zahnutá k zápěstí
function lugGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.7, 0.1);
  s.bezierCurveTo(0.95, 0.1, 1.1, 0.06, 1.22, -0.02);
  s.bezierCurveTo(1.3, -0.08, 1.33, -0.15, 1.3, -0.22);
  s.bezierCurveTo(1.27, -0.27, 1.18, -0.26, 1.12, -0.21);
  s.bezierCurveTo(1.04, -0.17, 0.92, -0.2, 0.7, -0.22);
  s.lineTo(0.7, 0.1);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.17, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 24 });
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.translate(-0.085, 0, 0);
  return g;
}
const lugGeo = lugGeometry();
[1, -1].forEach((side) => {
  const pair = new THREE.Group();
  [-1, 1].forEach((sx) => {
    const lug = new THREE.Mesh(lugGeo, M.brushed);
    lug.position.x = sx * 0.6;
    pair.add(lug);
  });
  if (side < 0) pair.rotation.z = Math.PI;
  caseGroup.add(pair);
});
// Ochrana korunky (výstupek pouzdra s výřezem)
{
  const s = new THREE.Shape();
  s.moveTo(0.98, -0.42);
  s.quadraticCurveTo(1.12, -0.36, 1.15, -0.19);
  s.lineTo(1.08, -0.13);
  s.quadraticCurveTo(1.05, 0, 1.08, 0.13);
  s.lineTo(1.15, 0.19);
  s.quadraticCurveTo(1.12, 0.36, 0.98, 0.42);
  s.lineTo(0.98, -0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -0.14);
  caseGroup.add(new THREE.Mesh(g, M.brushed));
}
part(caseGroup, 'Pouzdro z oceli 904L', [0, 0, 0], [-1.04, -0.2, 0], -1);

// Korunka – vroubkovaná, šroubovací
const crownGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.16, 64, 1);
{
  const p = crownGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.12) continue;
    const a = Math.atan2(z, x);
    const k = Math.cos(a * 32) > 0 ? 1 : 0.9;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  crownGeo.computeVertexNormals();
}
const crown = new THREE.Group();
const crownBody = new THREE.Mesh(crownGeo, M.polished);
const crownTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 24), M.brushed);
crownTube.position.y = 0.12;
const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.02, 64), M.polished);
crownCap.position.y = -0.09;
crown.add(crownBody, crownTube, crownCap);
crown.rotation.z = Math.PI / 2;
crown.position.set(1.2, 0, -0.04);
part(crown, 'Šroubovací korunka', [0.9, 0, 0], [0.12, 0, 0], 1);

// Zadní víko
const back = lathe([[0, -0.32], [0.62, -0.32], [0.76, -0.29], [0.82, -0.25], [0.82, -0.23], [0, -0.23]], M.brushed);
part(back, 'Zadní víko', [0, 0, -1.6], [0.8, 0, -0.27], 1);

// Strojek: deska, můstky, kola, setrvačka
const movement = new THREE.Group();
movement.add(disc(0.84, 0.05, M.plate));
const gears = [];
[[0.3, 0.24, 20, 0.26], [-0.28, 0.28, 16, 0.2], [0.02, -0.36, 24, 0.3], [-0.45, -0.14, 12, 0.14], [0.5, -0.12, 14, 0.12]].forEach(([x, y, t, r], i) => {
  const g = gear(t, r, 0.025, M.gold);
  g.position.set(x, y, 0.03);
  movement.add(g);
  gears.push({ g, speed: (i % 2 ? -1 : 1) * (0.5 / r) });
  const jewel = disc(0.022, 0.05, M.ruby, 16);
  jewel.position.set(x, y, 0.07);
  movement.add(jewel);
});
{
  const s = new THREE.Shape();
  s.moveTo(-0.7, 0.2); s.quadraticCurveTo(-0.2, 0.62, 0.55, 0.5); s.lineTo(0.62, 0.36); s.quadraticCurveTo(0, 0.4, -0.6, 0.05); s.lineTo(-0.7, 0.2);
  const bridge = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 }), M.plate);
  bridge.position.z = 0.06;
  movement.add(bridge);
}
const balance = new THREE.Group();
balance.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 8, 48), M.gold));
balance.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.014), M.gold));
balance.position.set(0.42, -0.42, 0.08);
movement.add(balance);
movement.position.z = -0.12;
part(movement, 'Automatický strojek', [0, 0, -0.55], [0.84, 0.1, 0], 1);

// Rotor automatického nátahu
const rotor = new THREE.Group();
{
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.8, 0, Math.PI, false);
  s.absarc(0, 0, 0.12, Math.PI, 0, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, curveSegments: 48 });
  rotor.add(new THREE.Mesh(g, M.polished));
  const hubR = disc(0.1, 0.05, M.gold, 32);
  rotor.add(hubR);
}
rotor.position.z = -0.2;
rotor.rotation.x = Math.PI; // leží na zadní straně strojku
part(rotor, 'Rotor', [0, 0, -1.1], [-0.7, 0.2, 0], -1);

// Ciferník – lesklá černá s nápisy a minutovou stopou
const dialTex = canvasTex(1024, (ctx, S) => {
  const C = S / 2;
  const g = ctx.createRadialGradient(C, C * 0.8, 30, C, C, C);
  g.addColorStop(0, '#1b1d21'); g.addColorStop(1, '#060708');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#e9ebe6';
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = (i / 60) * Math.PI * 2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(C + Math.sin(a) * C * 0.955, C - Math.cos(a) * C * 0.955);
    ctx.lineTo(C + Math.sin(a) * C * 0.915, C - Math.cos(a) * C * 0.915);
    ctx.stroke();
  }
  ctx.fillStyle = '#eef0ea'; ctx.textAlign = 'center';
  ctx.font = '700 50px "Space Grotesk", sans-serif'; ctx.letterSpacing = '14px';
  ctx.fillText('KAIRO', C + 7, C - 150);
  ctx.font = '500 22px "Space Grotesk", sans-serif'; ctx.letterSpacing = '5px';
  ctx.fillText('AUTOMATIC', C + 2, C - 112);
  ctx.font = '700 30px "Space Grotesk", sans-serif'; ctx.letterSpacing = '6px';
  ctx.fillText('ABYSS', C + 3, C + 140);
  ctx.font = '500 21px "Space Grotesk", sans-serif'; ctx.letterSpacing = '3px';
  ctx.fillText('300 m · 1000 ft', C + 2, C + 176);
  // okénko s datem na trojce
  ctx.fillStyle = '#f6f6f2';
  ctx.fillRect(C + 238, C - 34, 92, 68);
  ctx.fillStyle = '#111'; ctx.font = '700 50px "Space Grotesk", sans-serif'; ctx.letterSpacing = '0px';
  ctx.fillText(String(new Date().getDate()), C + 284, C + 18);
});
dialTex.redraw();
if (document.fonts) document.fonts.ready.then(() => dialTex.redraw());
M.dialBlack = new THREE.MeshPhysicalMaterial({ map: dialTex.tex, metalness: 0.1, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.35 });

const dial = new THREE.Group();
dial.add(new THREE.Mesh(new THREE.CircleGeometry(0.865, 128), M.dialBlack));
// Indexy: kulaté, obdélníkové na 6 a 9, trojúhelník na 12 (bílá výplň + leštěný rámeček)
for (let i = 0; i < 12; i++) {
  if (i === 3) continue; // datum
  const a = (i / 12) * Math.PI * 2, r = 0.66;
  const grp = new THREE.Group();
  if (i === 0) {
    const s = new THREE.Shape(); s.moveTo(-0.085, 0.07); s.lineTo(0.085, 0.07); s.lineTo(0, -0.08); s.lineTo(-0.085, 0.07);
    grp.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008 }), M.polished));
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s), M.lume); f.position.z = 0.0215; grp.add(f);
  } else if (i === 6 || i === 9) {
    const w = 0.055, h = 0.17;
    const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
    grp.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008 }), M.polished));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.lume); f.position.z = 0.0215; grp.add(f);
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 40), M.polished); ring.position.z = 0.012; grp.add(ring);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.048, 32), M.lume); f.position.z = 0.016; grp.add(f);
  }
  grp.position.set(Math.sin(a) * r, Math.cos(a) * r, 0.002);
  grp.rotation.z = -a;
  dial.add(grp);
}
// Rámeček okénka s datem
{
  const fr = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 6, 4), M.polished);
  fr.scale.set(1.08, 0.78, 1); fr.rotation.z = Math.PI / 4;
  fr.position.set(0.479, 0, 0.006);
  dial.add(fr);
}
dial.add(lathe([[0.86, 0.0], [0.885, 0.11], [0.9, 0.11], [0.9, 0.0]], M.dark));
dial.position.z = 0.05;
part(dial, 'Ciferník', [0, 0, 0.7], [-0.62, -0.5, 0], -1);

// Ručky: hodinová „kolečko“, minutová meč, vteřinová s luminiscenčním bodem
function handGroup(z) { const g = new THREE.Group(); g.position.z = z; return g; }
function swordShape(len, w, tail) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.32, -tail); s.lineTo(-w * 0.5, len * 0.15); s.lineTo(-w * 0.5, len * 0.9); s.lineTo(0, len);
  s.lineTo(w * 0.5, len * 0.9); s.lineTo(w * 0.5, len * 0.15); s.lineTo(w * 0.32, -tail); s.lineTo(-w * 0.32, -tail);
  return s;
}
const extr = (s, d = 0.01) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 });
const hourHand = handGroup(0);
{
  const shaft = new THREE.Shape();
  shaft.moveTo(-0.022, -0.08); shaft.lineTo(0.022, -0.08); shaft.lineTo(0.022, 0.3); shaft.lineTo(-0.022, 0.3); shaft.lineTo(-0.022, -0.08);
  hourHand.add(new THREE.Mesh(extr(shaft), M.polished));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 10, 40), M.polished); ring.position.set(0, 0.36, 0.008); hourHand.add(ring);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.058, 32), M.lume); fill.position.set(0, 0.36, 0.012); hourHand.add(fill);
  const tip = new THREE.Shape(); tip.moveTo(-0.035, 0.42); tip.lineTo(0.035, 0.42); tip.lineTo(0, 0.5); tip.lineTo(-0.035, 0.42);
  hourHand.add(new THREE.Mesh(extr(tip), M.polished));
}
const minuteHand = handGroup(0.025);
{
  minuteHand.add(new THREE.Mesh(extr(swordShape(0.74, 0.055, 0.09)), M.polished));
  const f = new THREE.Shape(); f.moveTo(-0.017, 0.18); f.lineTo(0.017, 0.18); f.lineTo(0.017, 0.64); f.lineTo(0, 0.68); f.lineTo(-0.017, 0.64); f.lineTo(-0.017, 0.18);
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(f), M.lume); fill.position.z = 0.016; minuteHand.add(fill);
}
const secondHand = handGroup(0.05);
{
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.98, 0.008), M.polished); needle.position.y = 0.32; secondHand.add(needle);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 32), M.polished); ring.position.y = 0.6; secondHand.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), M.lume); dot.position.set(0, 0.6, 0.004); secondHand.add(dot);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.008), M.polished); cw.position.y = -0.12; secondHand.add(cw);
}
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.03, 32), M.polished);
hub.rotation.x = Math.PI / 2; hub.position.z = 0.068;
const hands = new THREE.Group();
hands.add(hourHand, minuteHand, secondHand, hub);
hands.position.z = 0.075;
part(hands, 'Ručky s luminiscencí', [0, 0, 1.15], [0, 0.36, 0.02], 1);

// Otočná luneta: kovový prstenec s vroubky + keramická vložka
const bezelRing = new THREE.Group();
{
  const outer = new THREE.CylinderGeometry(1.06, 1.06, 0.11, 720, 1, true);
  const p = outer.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + (Math.cos(a * 120) > 0.2 ? 0 : -0.014);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  outer.computeVertexNormals();
  outer.rotateX(Math.PI / 2);
  const om = new THREE.Mesh(outer, M.polished);
  om.position.z = 0.19;
  bezelRing.add(om);
  bezelRing.add(lathe([[0.86, 0.245], [0.9, 0.25], [1.0, 0.25], [1.055, 0.245], [1.06, 0.14], [0.86, 0.14]], M.polished));
}
part(bezelRing, 'Otočná luneta, 120 cvaknutí', [0, 0, 1.5], [1.06, 0.3, 0.2], 1);

const BEZELS = {
  green: ['#0d6a35', '#0d6a35'], black: ['#141517', '#141517'], blue: ['#0d2c6e', '#0d2c6e'], pepsi: ['#9e1d2b', '#123b86'],
};
let bezelColors = BEZELS.green;
const insertTex = canvasTex(1024, (ctx, S) => {
  const C = S / 2;
  ctx.clearRect(0, 0, S, S);
  // keramika: dvě poloviny (pro dvoubarevnou variantu) + jemný lesk
  [[0, Math.PI, bezelColors[1]], [Math.PI, Math.PI * 2, bezelColors[0]]].forEach(([a0, a1, col]) => {
    ctx.beginPath(); ctx.moveTo(C, C); ctx.arc(C, C, C, a0, a1); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  });
  const sheen = ctx.createLinearGradient(0, 0, S, S);
  sheen.addColorStop(0, 'rgba(255,255,255,0.18)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 0, S, S);
  const ink = 'rgba(232,236,226,0.95)';
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const R1 = C * 0.985, R0 = C * 0.86;
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const sx = Math.sin(a), cy = -Math.cos(a);
    if (m === 0) continue;
    if (m % 10 === 0) {
      ctx.save(); ctx.translate(C + sx * (R0 + R1) / 2, C + cy * (R0 + R1) / 2); ctx.rotate(a + (m >= 20 && m <= 40 ? Math.PI : 0));
      ctx.font = '600 58px "Space Grotesk", sans-serif'; ctx.fillText(String(m), 0, 2); ctx.restore();
    } else if (m % 5 === 0) {
      ctx.lineWidth = 12; ctx.beginPath();
      ctx.moveTo(C + sx * (R0 + 18), C + cy * (R0 + 18)); ctx.lineTo(C + sx * (R1 - 18), C + cy * (R1 - 18)); ctx.stroke();
    } else if (m < 15) {
      ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(C + sx * (R1 - 50), C + cy * (R1 - 50)); ctx.lineTo(C + sx * (R1 - 14), C + cy * (R1 - 14)); ctx.stroke();
    }
  }
  // trojúhelník na 12
  ctx.beginPath(); ctx.moveTo(C - 30, C - R1 + 12); ctx.lineTo(C + 30, C - R1 + 12); ctx.lineTo(C, C - R0 - 8); ctx.closePath(); ctx.fill();
});
insertTex.redraw();
if (document.fonts) document.fonts.ready.then(() => insertTex.redraw());
const insert = new THREE.Group();
{
  const rg = new THREE.RingGeometry(0.88, 1.0, 160, 1);
  // UV kruhu = poloha v rovině -> mapujeme celý čtverec textury na disk o poloměru 1
  const p = rg.attributes.position, uv = rg.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5);
  const im = new THREE.Mesh(rg, new THREE.MeshPhysicalMaterial({ map: insertTex.tex, metalness: 0.1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
  im.position.z = 0.252;
  insert.add(im);
  const pip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 12), M.lume);
  pip.scale.z = 0.5; pip.position.set(0, 0.935, 0.258);
  insert.add(pip);
}
part(insert, 'Keramická vložka lunety', [0, 0, 1.85], [-0.7, 0.72, 0.25], -1);

// Safírové sklo a lupa nad datem
const glassGrp = new THREE.Group();
{
  const g = disc(0.885, 0.03, M.glass);
  g.position.z = 0.265; g.renderOrder = 10;
  glassGrp.add(g);
}
part(glassGrp, 'Safírové sklo', [0, 0, 2.25], [-0.6, 0.6, 0.27], -1);
const cyclops = new THREE.Group();
{
  const lensGeo = new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  lensGeo.rotateX(Math.PI / 2);
  const lensM = new THREE.Mesh(lensGeo, M.lens);
  lensM.scale.set(1, 0.85, 0.38);
  lensM.position.set(0.479, 0, 0.28);
  lensM.renderOrder = 11;
  cyclops.add(lensM);
}
part(cyclops, 'Lupa nad datem', [0, 0, 2.7], [0.6, 0.1, 0.32], 1);

/* ---------- Článkový náramek ---------- */
const LOOP_R = 1.6, LOOP_ZC = -1.12, LINK_T = 0.085;
const PHI0 = Math.atan2(1.22, -0.12 - LOOP_ZC);
function loopPoint(phi, r) { return new THREE.Vector3(0, r * Math.sin(phi), LOOP_ZC + r * Math.cos(phi)); }
const linkBox = new RoundedBoxGeometry(1, 1, 1, 2, 0.18);
function bracelet(sign) {
  const grp = new THREE.Group();
  const pitch = 0.205 / LOOP_R;
  const phiEnd = THREE.MathUtils.degToRad(171);
  const links = [];
  for (let phi = PHI0 + pitch * 0.6; phi < phiEnd; phi += pitch) links.push(phi);
  const outer = new THREE.InstancedMesh(linkBox, M.brushed, links.length * 2);
  const center = new THREE.InstancedMesh(linkBox, M.polished, links.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const xAxis = new THREE.Vector3(1, 0, 0);
  links.forEach((phi, i) => {
    const t = (phi - PHI0) / (phiEnd - PHI0);
    const w = 1.08 - 0.22 * t;
    const ph = sign * phi;
    q.setFromAxisAngle(xAxis, -ph);
    const p = loopPoint(ph, LOOP_R);
    const ow = w * 0.33;
    [-1, 1].forEach((sx, k) => {
      pos.set(sx * (w / 2 - ow / 2), p.y, p.z);
      sc.set(ow - 0.012, 0.19, LINK_T);
      m.compose(pos, q, sc);
      outer.setMatrixAt(i * 2 + k, m);
    });
    const cp = loopPoint(ph, LOOP_R + 0.008);
    pos.set(0, cp.y, cp.z);
    sc.set(w * 0.33 - 0.01, 0.2, LINK_T + 0.01);
    m.compose(pos, q, sc);
    center.setMatrixAt(i, m);
  });
  grp.add(outer, center);
  // Koncový článek mezi oušky
  const endLink = new THREE.Mesh(linkBox, M.brushed);
  const ep = loopPoint(sign * (PHI0 + 0.02), LOOP_R + 0.01);
  endLink.position.copy(ep); endLink.rotation.x = -sign * (PHI0 + 0.02);
  endLink.scale.set(1.1, 0.16, 0.13);
  grp.add(endLink);
  return grp;
}
const braceletTop = bracelet(1);
const braceletBottom = bracelet(-1);
// Spona na zadní straně
const clasp = new THREE.Group();
{
  const ph = Math.PI;
  const body = new THREE.Mesh(linkBox, M.brushed);
  const p = loopPoint(ph, LOOP_R + 0.02);
  body.position.copy(p); body.rotation.x = -ph;
  body.scale.set(0.9, 0.62, 0.1);
  clasp.add(body);
  const cover = new THREE.Mesh(linkBox, M.polished);
  const p2 = loopPoint(ph, LOOP_R + 0.075);
  cover.position.copy(p2); cover.rotation.x = -ph;
  cover.scale.set(0.62, 0.5, 0.03);
  clasp.add(cover);
}
part(braceletTop, 'Článkový náramek z oceli', [0, 1.1, -0.35], [0.55, 1.0, -0.6], 1);
part(braceletBottom, '', [0, -1.1, -0.35], [0, 0, 0], 1);
part(clasp, 'Bezpečnostní spona', [0, 0, -0.9], [0.45, 0, -2.75], 1);

/* ---------- Podmořské pozadí ---------- */
const bgMat = new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { uTime: { value: 0 }, uDepth: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uTint: { value: new THREE.Color('#0d6a35') } },
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform float uTime; uniform float uDepth; uniform vec2 uRes; uniform vec3 uTint;
    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      float d = clamp(uDepth, 0.0, 1.0);
      vec3 surface = vec3(0.03, 0.2, 0.24);
      vec3 deep = vec3(0.004, 0.018, 0.04);
      vec3 top = mix(surface, deep * 2.2, d);
      vec3 bottom = mix(vec3(0.01, 0.05, 0.08), deep * 0.5, d);
      vec3 col = mix(bottom, top, pow(uv.y, 1.25));
      col = mix(col, col + uTint * 0.05, 0.6);
      // světelné paprsky shora
      vec2 p = (gl_FragCoord.xy - vec2(uRes.x * 0.5, uRes.y * 1.25)) / uRes.y;
      float ang = atan(p.x, -p.y);
      float rays = 0.5 + 0.5 * sin(ang * 17.0 + uTime * 0.25 + sin(ang * 6.0 - uTime * 0.15) * 2.0);
      rays *= 0.5 + 0.5 * sin(ang * 29.0 - uTime * 0.13);
      float fall = smoothstep(1.9, 0.25, length(p));
      col += vec3(0.28, 0.6, 0.62) * rays * fall * 0.2 * (1.0 - d * 0.85);
      // kaustiky u hladiny
      vec2 q = uv * vec2(uRes.x / uRes.y, 1.0) * 5.0;
      float c = 0.0;
      for (int i = 0; i < 3; i++) { q += vec2(sin(q.y * 1.3 + uTime * 0.45), cos(q.x * 1.1 - uTime * 0.38)) * 0.55; c += abs(sin(q.x) + sin(q.y)); }
      c = pow(1.0 - clamp(c / 6.0, 0.0, 1.0), 5.0);
      col += vec3(0.35, 0.75, 0.78) * c * 0.3 * smoothstep(0.35, 1.0, uv.y) * (1.0 - d);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bgMesh.frustumCulled = false;
bgMesh.renderOrder = -10;
scene.add(bgMesh);
scene.background = null;

// Částice ve vodě (plankton a bublinky)
const PCOUNT = 520;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PCOUNT * 3), pSpd = new Float32Array(PCOUNT);
for (let i = 0; i < PCOUNT; i++) {
  pPos[i * 3] = (Math.random() - 0.5) * 18; pPos[i * 3 + 1] = (Math.random() - 0.5) * 12; pPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
  pSpd[i] = 0.05 + Math.random() * 0.2;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
  color: 0xbfe9e6, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true,
}));
scene.add(particles);

/* ---------- Animační stav (ovládá ho scroll) ---------- */
// Hodinky stojí uprostřed, kamera krouží kolem nich: theta = otočení, phi = výška, r = vzdálenost, t* = kam se dívá
const state = {
  theta: -0.35, phi: 0.18, r: 8, tx: 0, ty: 0, tz: 0, explode: 0, bezel: 0, depth: 0, intro: reduceMotion ? 1 : 0,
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

// Výběr barvy lunety
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    bezelColors = BEZELS[btn.dataset.bezel] || BEZELS.green;
    insertTex.redraw();
    bgMat.uniforms.uTint.value.set(bezelColors[0]);
    if (window.gsap && !reduceMotion) gsap.fromTo(state, { bezel: state.bezel - 0.5 }, { bezel: state.bezel, duration: 1.1, ease: 'elastic.out(1, 0.6)' });
  });
});

const depthEl = document.getElementById('depth-value');
const depthBar = document.getElementById('depth-bar');
function setupScroll() {
  const progress = document.getElementById('progress');
  const onProgress = (p) => {
    progress.style.width = (p * 100).toFixed(1) + '%';
    if (depthEl) depthEl.textContent = Math.round(p * 300) + ' m';
    if (depthBar) depthBar.style.transform = `scaleY(${p.toFixed(3)})`;
  };
  if (!window.gsap || !window.ScrollTrigger) {
    state.intro = 1;
    window.addEventListener('scroll', () => onProgress(scrollY / (document.documentElement.scrollHeight - innerHeight)), { passive: true });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut', duration: 1 },
    scrollTrigger: {
      trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: reduceMotion ? true : 1.6,
      onUpdate: (st) => onProgress(st.progress),
    },
  });
  // Každý krok odpovídá přibližně jedné sekci (výška sekcí ve style.css)
  tl.to(state, { theta: 0.7, phi: 0.3, r: 7.2, depth: 0.1 })                                   // manifest
    .to(state, { theta: -0.25, phi: 0.62, r: 4.1, tx: 0, ty: 0.55, tz: 0.2, bezel: 1, depth: 0.2 }) // luneta
    .to(state, { theta: 0.12, phi: 0.06, r: 3.3, tx: 0.25, ty: -0.05, tz: 0.1, depth: 0.3 })        // ciferník
    .to(state, { theta: 1.5, phi: 0.12, r: 3.6, tx: 1.0, ty: 0, tz: 0, depth: 0.4 })               // korunka
    .to(state, { theta: 2.75, phi: 0.38, r: 6.4, tx: 0, ty: 0, tz: -1.3, depth: 0.5 })             // náramek
    .to(state, { theta: Math.PI * 2 - 1.2, phi: 0.3, r: 11.5, tx: 0.9, ty: 0.6, tz: 0, depth: 0.6 }) // uvnitř – příprava
    .to(state, { explode: 1, theta: Math.PI * 2 - 1.0, depth: 0.72, duration: 1.5, ease: 'power1.inOut' }) // rozložení
    .to(state, { explode: 0, theta: Math.PI * 2 + 0.35, phi: 0.12, r: 7.6, ty: 0, depth: 0.82 })   // barvy
    .to(state, { theta: Math.PI * 2 - 0.45, phi: 0.45, r: 7.2, depth: 0.92 })                     // parametry
    .to(state, { theta: Math.PI * 2, phi: 0.05, r: 8.4, ty: -0.85, depth: 1 });                   // objednávka

  // Plynulé najetí každé karty s textem
  gsap.utils.toArray('.panel .card, .explode .card').forEach((card) => {
    const fromX = card.closest('.right') ? 60 : card.closest('.left') ? -60 : 0;
    gsap.fromTo(card, { autoAlpha: 0, x: fromX, y: 40, filter: 'blur(10px)' }, {
      autoAlpha: 1, x: 0, y: 0, filter: 'blur(0px)', ease: 'power2.out',
      scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 55%', scrub: reduceMotion ? true : 1 },
    });
  });

  if (window.Lenis && !reduceMotion) {
    const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target && a.id !== 'order') { e.preventDefault(); lenis.scrollTo(target, { duration: 1.8 }); }
    }));
    if (document.documentElement.classList.contains('loading')) { lenis.stop(); loader.onDone(() => lenis.start()); }
  }
  loader.onDone(() => gsap.to(state, { intro: 1, duration: 2.4, ease: 'expo.out' }));
}
if (window.gsap) setupScroll(); else window.addEventListener('load', setupScroll);

/* ---------- Popisky součástek ---------- */
const labelsEl = document.getElementById('labels');
const labels = parts.filter((p) => p.name).map((p) => {
  const el = document.createElement('div');
  el.className = 'lbl' + (p.side < 0 ? ' flip' : '');
  el.innerHTML = `<i></i><b></b><span>${p.name}</span>`;
  labelsEl.append(el);
  return { p, el, v: new THREE.Vector3() };
});
function updateLabels(e) {
  const o = THREE.MathUtils.clamp((e - 0.55) / 0.35, 0, 1);
  if (o <= 0) { labels.forEach((l) => { l.el.style.opacity = '0'; }); return; }
  const pts = labels.map((l) => {
    l.v.copy(l.p.anchor);
    l.p.obj.localToWorld(l.v);
    l.v.project(camera);
    return { l, x: (l.v.x * 0.5 + 0.5) * innerWidth, y: (-l.v.y * 0.5 + 0.5) * innerHeight };
  });
  // Popisky se nepřekrývají: každá strana zvlášť odsunutá pod sebe
  [-1, 1].forEach((side) => {
    const col = pts.filter((q) => q.l.p.side === side).sort((a, b) => a.y - b.y);
    for (let i = 1; i < col.length; i++) col[i].y = Math.max(col[i].y, col[i - 1].y + 30);
  });
  pts.forEach(({ l, x, y }) => {
    l.el.style.opacity = o.toFixed(3);
    l.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 9).toFixed(1)}px)${l.p.side < 0 ? ' translateX(-100%)' : ''}`;
  });
}

/* ---------- Smyčka vykreslování ---------- */
const clock = new THREE.Clock();
const target = new THREE.Vector3();

function updateTime() {
  const now = new Date();
  const sec = now.getSeconds() + now.getMilliseconds() / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  secondHand.rotation.z = -(sec / 60) * Math.PI * 2;
  minuteHand.rotation.z = -(min / 60) * Math.PI * 2;
  hourHand.rotation.z = -(hr / 12) * Math.PI * 2;
}

let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
let last = 0;

function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const t = clock.getElapsedTime();
  const dt = Math.min(0.05, t - last); last = t;
  updateTime();

  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;
  const intro = state.intro;

  // Hodinky stojí uprostřed, jen se jemně vznáší
  watch.position.y = reduceMotion ? 0 : Math.sin(t * 0.8) * 0.04;
  watch.rotation.set(0, (1 - intro) * -2.6, 0);
  watch.scale.setScalar(0.5 + 0.5 * intro);

  // Kamera na kouli kolem hodinek
  const th = state.theta + mouse.x * 0.12, ph = THREE.MathUtils.clamp(state.phi - mouse.y * 0.08, -1.2, 1.2);
  const r = state.r * (narrow ? 1.45 : 1);
  target.set(state.tx, state.ty + (narrow ? -0.75 * (state.r / 8) : 0), state.tz);
  camera.position.set(
    target.x + r * Math.sin(th) * Math.cos(ph),
    target.y + r * Math.sin(ph),
    target.z + r * Math.cos(th) * Math.cos(ph),
  );
  camera.lookAt(target);

  // Rozložení na součástky
  const e = state.explode;
  const ee = e * e * (3 - 2 * e);
  parts.forEach((p) => {
    p.obj.position.copy(p.base).addScaledVector(p.offset, ee);
  });
  insert.rotation.z = bezelRing.rotation.z = -state.bezel * (Math.PI / 6); // luneta se pootočí o 5 minut

  // Strojek běží
  if (!reduceMotion) {
    gears.forEach(({ g, speed }) => { g.rotation.z += speed * dt * 0.6; });
    balance.rotation.z = Math.sin(t * 8 * Math.PI) * 1.2;
    rotor.rotation.z += dt * 0.4 * (0.3 + e);
    // částice stoupají
    const a = pGeo.attributes.position.array;
    for (let i = 0; i < PCOUNT; i++) {
      a[i * 3 + 1] += pSpd[i] * dt;
      a[i * 3] += Math.sin(t * 0.5 + i) * 0.0015;
      if (a[i * 3 + 1] > 6) a[i * 3 + 1] = -6;
    }
    pGeo.attributes.position.needsUpdate = true;
  }

  bgMat.uniforms.uTime.value = t;
  bgMat.uniforms.uDepth.value = state.depth;
  updateLabels(e);
  filmPass.uniforms.uTime.value = t;
  composer.render();
  if (!loader.tasks.frame) { loader.tasks.frame = true; window.__kairo3d = true; }
}
tick();
