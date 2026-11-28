// KAIRO Meridian 01 – 3D hodinky vymodelované přímo v kódu (žádné externí modely).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
// Jemná "zrnitost" kůže a broušení kovu – generujeme na canvasu, nic se nestahuje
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
const leatherGrain = noiseTexture(256, () => 110 + Math.random() * 90);
leatherGrain.repeat.set(3, 18);
const brushed = noiseTexture(256, (x, y) => 128 + Math.sin(y * 0.9) * 10 + Math.random() * 25);

const M = {
  // Kartáčovaný titan (anizotropní odlesk jako u skutečného broušeného kovu)
  titanium: new THREE.MeshPhysicalMaterial({
    color: 0xc4c6cc, metalness: 1, roughness: 0.32, anisotropy: 0.7, roughnessMap: brushed, envMapIntensity: 1.2,
  }),
  polished: new THREE.MeshPhysicalMaterial({ color: 0xe9e9ed, metalness: 1, roughness: 0.06, envMapIntensity: 1.4 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x23252b, metalness: 0.5, roughness: 0.5 }),
  accent: new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.3, roughness: 0.35 }),
  lume: new THREE.MeshStandardMaterial({ color: 0xeef3e6, metalness: 0, roughness: 0.55, emissive: 0x0b140b }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd4a85a, metalness: 1, roughness: 0.3 }),
  ruby: new THREE.MeshStandardMaterial({ color: 0xc0122f, metalness: 0.1, roughness: 0.1 }),
  // Kožený řemínek – tabákově hnědá, matná s jemným leskem a zrnem
  strap: new THREE.MeshPhysicalMaterial({
    color: 0x3a1f0f, metalness: 0, roughness: 0.6, bumpMap: leatherGrain, bumpScale: 0.6,
    sheen: 0.35, sheenColor: 0x6b4128, sheenRoughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.6,
  }),
  strapEdge: new THREE.MeshStandardMaterial({ color: 0x2a170c, roughness: 0.5 }),
  thread: new THREE.MeshStandardMaterial({ color: 0xe9dcc3, roughness: 0.8 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xeef4ff, metalness: 0, roughness: 0, transparent: true, opacity: 0.12,
    clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1, envMapIntensity: 2.2, depthWrite: false,
  }),
};

/* ---------- Pomocné funkce ---------- */
// Rotační těleso z profilu [poloměr, výška] – osa míří k divákovi (osa Z).
function lathe(points, mat, segments = 128) {
  const g = new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), segments);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }
function disc(r, depth, mat, seg = 96) {
  const g = new THREE.CylinderGeometry(r, r, depth, seg);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function gear(teeth, rOuter, rInner, depth, mat) {
  const s = new THREE.Shape();
  const n = teeth * 2;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = Math.floor(i / 2) % 2 === 0 ? rOuter : rInner;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, rInner * 0.25, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
  return new THREE.Mesh(g, mat);
}

/* ---------- Model hodinek ---------- */
const watch = new THREE.Group();
scene.add(watch);
const layers = []; // vrstvy pro "rozložený" pohled: { obj, baseZ, offset }
function layer(obj, offset) {
  watch.add(obj);
  layers.push({ obj, baseZ: obj.position.z, offset });
  return obj;
}

// Pouzdro (kartáčované boky)
const caseGroup = new THREE.Group();
caseGroup.add(lathe([
  [0, -0.27], [0.74, -0.27], [0.86, -0.26], [0.95, -0.23], [1.01, -0.17], [1.04, -0.1],
  [1.05, -0.02], [1.05, 0.07], [1.04, 0.12], [1.025, 0.155], [0.9, 0.155], [0.9, 0.05], [0, 0.05],
], M.titanium));
// Vnitřní stěna pouzdra (tmavá, aby neodrážela)
caseGroup.add(lathe([[0.898, 0.05], [0.898, 0.16]], M.dark));

// Ouška – plynule zahnutá dolů k zápěstí (boční profil vytažený do šířky)
function lugGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.78, 0.09);
  s.bezierCurveTo(0.95, 0.09, 1.08, 0.05, 1.2, -0.03);
  s.bezierCurveTo(1.29, -0.09, 1.33, -0.16, 1.31, -0.23);
  s.bezierCurveTo(1.29, -0.28, 1.2, -0.27, 1.14, -0.22);
  s.bezierCurveTo(1.05, -0.18, 0.95, -0.22, 0.78, -0.24);
  s.lineTo(0.78, 0.09);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.15, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 24,
  });
  // (a, b, d) -> (d, a, b): profil leží v rovině Y/Z, šířka jde do X
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.translate(-0.075, 0, 0);
  return g;
}
const lugGeo = lugGeometry();
const lugMat = new THREE.MeshPhysicalMaterial({ color: 0xc4c6cc, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 });
[1, -1].forEach((side) => {
  const pair = new THREE.Group();
  [-1, 1].forEach((sx) => {
    const lug = new THREE.Mesh(lugGeo, lugMat);
    lug.position.x = sx * 0.47;
    pair.add(lug);
  });
  // Pružinová tyčka mezi oušky
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12), M.polished);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.2, -0.13);
  pair.add(bar);
  if (side < 0) pair.rotation.z = Math.PI;
  caseGroup.add(pair);
});

// Korunka – vroubkovaná, s tubusem
const crownGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.15, 48, 1);
{
  const p = crownGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.1) continue; // středy podstav necháme být
    const a = Math.atan2(z, x);
    const k = 0.9 + 0.1 * (Math.cos(a * 24) > 0 ? 1 : 0);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  crownGeo.computeVertexNormals();
}
const crown = new THREE.Group();
const crownBody = new THREE.Mesh(crownGeo, M.polished);
crownBody.position.y = -0.03;
const crownTube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 24), M.titanium);
crownTube.position.y = 0.08;
const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.02, 48), M.polished);
crownCap.position.y = -0.11;
crown.add(crownBody, crownTube, crownCap);
crown.rotation.z = Math.PI / 2;
crown.position.set(1.17, 0, -0.04);
caseGroup.add(crown);
layer(caseGroup, 0);

// Zadní víko se safírovým okénkem
const back = new THREE.Group();
back.add(lathe([[0, -0.36], [0.7, -0.36], [0.8, -0.32], [0.8, -0.3], [0, -0.3]], M.titanium));
back.position.z = 0;
layer(back, -0.9);

// Strojek (je vidět jen při rozložení)
const movement = new THREE.Group();
movement.add(disc(0.85, 0.04, M.titanium));
const gears = [];
[[0.32, 0.22, 18, 0.3], [-0.3, 0.25, 14, 0.24], [0.05, -0.38, 22, 0.34], [-0.42, -0.2, 10, 0.16]].forEach(([x, y, t, r], i) => {
  const g = gear(t, r, r * 0.88, 0.03, i % 2 ? M.gold : M.polished);
  g.position.set(x, y, 0.02);
  movement.add(g);
  gears.push({ g, speed: (i % 2 ? -1 : 1) * (0.6 / r) });
  const jewel = disc(0.025, 0.04, M.ruby, 16);
  jewel.position.set(x, y, 0.06);
  movement.add(jewel);
});
const balance = new THREE.Group();
const balRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 8, 48), M.gold);
balance.add(balRing);
const balBar = box(0.34, 0.02, 0.015, M.gold);
balance.add(balBar);
balance.position.set(0.45, -0.38, 0.06);
movement.add(balance);
movement.position.z = -0.18;
layer(movement, 0.35);

// Ciferník – kreslíme ho na canvas, aby šla měnit barva
const dialCanvas = document.createElement('canvas');
dialCanvas.width = dialCanvas.height = 1024;
const dialTex = new THREE.CanvasTexture(dialCanvas);
dialTex.colorSpace = THREE.SRGBColorSpace;
dialTex.anisotropy = 8;
const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, metalness: 0.35, roughness: 0.45 });
let dialColor = '#0e1a2e';

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return '#' + c.getHexString();
}
function isLight(hex) { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.5; }

function drawDial() {
  const ctx = dialCanvas.getContext('2d');
  const S = 1024, C = S / 2;
  const light = isLight(dialColor);
  const ink = light ? '#1a1a1d' : '#e9e5dc';
  // Paprskový ("sunburst") přechod
  const g = ctx.createRadialGradient(C, C * 0.85, 40, C, C, C);
  g.addColorStop(0, shade(dialColor, 0.08));
  g.addColorStop(1, shade(dialColor, -0.06));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 360; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${i % 2 ? 0.015 : 0.035})`;
    ctx.beginPath();
    ctx.moveTo(C, C);
    const a = (i / 360) * Math.PI * 2;
    ctx.lineTo(C + Math.cos(a) * C, C + Math.sin(a) * C);
    ctx.stroke();
  }
  // Minutová stopa
  ctx.strokeStyle = ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = C * 0.93, r2 = i % 5 ? C * 0.89 : C * 0.86;
    ctx.lineWidth = i % 5 ? 3 : 6;
    ctx.beginPath();
    ctx.moveTo(C + Math.sin(a) * r1, C - Math.cos(a) * r1);
    ctx.lineTo(C + Math.sin(a) * r2, C - Math.cos(a) * r2);
    ctx.stroke();
  }
  // Nápisy
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '700 58px "Space Grotesk", sans-serif';
  ctx.letterSpacing = '18px';
  ctx.fillText('KAIRO', C + 9, C - 200);
  ctx.font = '500 26px "Space Grotesk", sans-serif';
  ctx.letterSpacing = '8px';
  ctx.globalAlpha = 0.7;
  ctx.fillText('AUTOMATIC · 72H', C + 4, C + 230);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff5a1f';
  ctx.font = '500 24px "Space Grotesk", sans-serif';
  ctx.fillText('MERIDIAN 01', C + 4, C + 270);
  // Okénko s datem na trojce
  ctx.fillStyle = light ? '#ffffff' : '#f4f1e8';
  ctx.fillRect(C + 250, C - 26, 64, 52);
  ctx.fillStyle = '#111';
  ctx.font = '700 36px "Space Grotesk", sans-serif';
  ctx.letterSpacing = '0px';
  ctx.fillText(String(new Date().getDate()), C + 282, C + 13);
  dialTex.needsUpdate = true;
}
drawDial();
if (document.fonts) document.fonts.ready.then(drawDial);

const dial = new THREE.Group();
const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.865, 128), dialMat);
dial.add(dialFace);
// Nasazené hodinové indexy: leštěný fazetovaný kov s luminiscenční výplní
function indexGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 1 });
}
for (let i = 0; i < 12; i++) {
  if (i === 3) continue; // místo pro datum
  const a = (i / 12) * Math.PI * 2;
  const r = 0.66;
  const big = i % 3 === 0;
  const make = (dx) => {
    const g = new THREE.Group();
    const w = i === 0 ? 0.04 : big ? 0.055 : 0.045, h = big ? 0.19 : 0.14;
    g.add(new THREE.Mesh(indexGeo(w, h, 0.02), M.polished));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.45, h * 0.8), M.lume);
    fill.position.z = 0.031;
    g.add(fill);
    g.position.set(Math.sin(a) * r + dx * Math.cos(a), Math.cos(a) * r - dx * Math.sin(a), 0.002);
    g.rotation.z = -a;
    dial.add(g);
  };
  if (i === 0) { make(-0.032); make(0.032); } else make(0);
}
// Šikmý vnitřní prstenec (rehaut) mezi ciferníkem a sklem
dial.add(lathe([[0.86, 0.0], [0.89, 0.13], [0.9, 0.13], [0.9, 0.0]], M.dark));
dial.position.z = 0.06;
layer(dial, 0.75);

// Ručky – tvar "meč", leštěné hrany s luminiscenční výplní
function swordHand(len, w, tail, z, lumeMat) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-w * 0.35, -tail);
  s.lineTo(-w * 0.5, len * 0.2);
  s.lineTo(-w * 0.42, len * 0.86);
  s.lineTo(0, len);
  s.lineTo(w * 0.42, len * 0.86);
  s.lineTo(w * 0.5, len * 0.2);
  s.lineTo(w * 0.35, -tail);
  s.lineTo(-w * 0.35, -tail);
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), M.polished));
  const f = new THREE.Shape();
  f.moveTo(-w * 0.28, len * 0.28); f.lineTo(-w * 0.26, len * 0.8); f.lineTo(0, len * 0.9);
  f.lineTo(w * 0.26, len * 0.8); f.lineTo(w * 0.28, len * 0.28); f.lineTo(-w * 0.28, len * 0.28);
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(f), lumeMat);
  fill.position.z = 0.0185;
  g.add(fill);
  g.position.z = z;
  return g;
}
function secondsHandMesh() {
  const g = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.0, 0.008), M.accent);
  needle.position.y = 0.3;
  const tipDot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 24), M.accent);
  tipDot.rotation.x = Math.PI / 2;
  tipDot.position.y = 0.6;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.008), M.accent);
  counter.position.y = -0.14;
  g.add(needle, tipDot, counter);
  g.position.z = 0.06;
  return g;
}
const hands = new THREE.Group();
const hourHand = swordHand(0.46, 0.075, 0.07, 0.0, M.lume);
const minuteHand = swordHand(0.72, 0.06, 0.09, 0.028, M.lume);
const secondHand = secondsHandMesh();
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.03, 32), M.polished);
hub.rotation.x = Math.PI / 2;
hub.position.z = 0.07;
hands.add(hourHand, minuteHand, secondHand, hub);
hands.position.z = 0.075;
layer(hands, 1.15);

// Luneta – leštěná, zaoblená
const bezel = new THREE.Group();
bezel.add(lathe([
  [0.885, 0.165], [1.025, 0.165], [1.03, 0.19], [1.02, 0.22], [1.0, 0.245], [0.97, 0.262], [0.93, 0.27], [0.885, 0.27],
], M.polished));
layer(bezel, 1.55);

// Safírové sklo – mírně vypouklé
const glassR = 5, glassTheta = Math.asin(0.885 / glassR);
const glassGeo = new THREE.SphereGeometry(glassR, 96, 8, 0, Math.PI * 2, 0, glassTheta);
glassGeo.rotateX(Math.PI / 2);
const glass = new THREE.Mesh(glassGeo, M.glass);
glass.position.z = 0.265 - glassR * Math.cos(glassTheta);
glass.renderOrder = 10;
layer(glass, 2.0);

// Kožený řemínek ve tvaru smyčky kolem zápěstí
// Body řemínku leží na kružnici v rovině Y/Z (střed za hodinkami), úhel phi měříme od osy +Z.
const LOOP_R = 1.56, LOOP_ZC = -1.11, STRAP_T = 0.085;
const PHI0 = Math.atan2(1.2, -0.13 - LOOP_ZC) - 0.03;
function loopPoint(phi, r) { return new THREE.Vector3(0, r * Math.sin(phi), LOOP_ZC + r * Math.cos(phi)); }

// Obecné "protažení" průřezu podél smyčky: width(t), radius(t), phi(t) pro t v <0,1>
function strapSweep({ phiA, phiB, width, radius, steps = 120, tip = false }) {
  const prof = [];
  const cr = 0.03, hw = 0.5, ht = STRAP_T / 2;
  const corners = [[hw - cr, ht - cr, 0], [-hw + cr, ht - cr, Math.PI / 2], [-hw + cr, -ht + cr, Math.PI], [hw - cr, -ht + cr, Math.PI * 1.5]];
  corners.forEach(([cx, cy, a0]) => {
    for (let k = 0; k <= 4; k++) {
      const a = a0 + (k / 4) * (Math.PI / 2);
      prof.push([cx + Math.cos(a) * cr, cy + Math.sin(a) * cr]);
    }
  });
  const P = prof.length;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const phi = phiA + (phiB - phiA) * t;
    let w = width(t);
    if (tip && t > 0.94) w *= Math.sqrt(Math.max(0.02, 1 - ((t - 0.94) / 0.06) ** 2)); // zaoblená špička
    const r = radius(t);
    const n = new THREE.Vector3(0, Math.sin(phi), Math.cos(phi));
    for (let j = 0; j < P; j++) {
      const [px, py] = prof[j];
      const c = loopPoint(phi, r + py);
      pos.push(px * w, c.y, c.z);
      uv.push(j / P, t * Math.abs(phiB - phiA));
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < P; j++) {
      const a = i * P + j, b = i * P + ((j + 1) % P), c = (i + 1) * P + j, d = (i + 1) * P + ((j + 1) % P);
      if (phiB > phiA) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  // Uzavření konců
  [0, steps].forEach((ring, k) => {
    const base = pos.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j < P; j++) { cx += pos[(ring * P + j) * 3]; cy += pos[(ring * P + j) * 3 + 1]; cz += pos[(ring * P + j) * 3 + 2]; }
    pos.push(cx / P, cy / P, cz / P); uv.push(0.5, 0);
    for (let j = 0; j < P; j++) {
      const a = ring * P + j, b = ring * P + ((j + 1) % P);
      const flip = (k === 0) === (phiB > phiA);
      if (flip) idx.push(base, b, a); else idx.push(base, a, b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Prošití: drobné stehy podél obou okrajů na vnější straně
function stitches(phiA, phiB, width, radius, from = 0.03, to = 0.97) {
  const count = Math.floor(Math.abs(phiB - phiA) * LOOP_R / 0.055);
  const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.006, 0.026, 2, 6), M.thread, count * 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  let k = 0;
  for (let i = 0; i < count; i++) {
    const t = from + (to - from) * (i / count);
    const phi = phiA + (phiB - phiA) * t;
    const r = radius(t) + STRAP_T / 2 + 0.002;
    const p = loopPoint(phi, r);
    q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -phi); // osa Y kapsle = tečna ke smyčce
    [-1, 1].forEach((sx) => {
      m.compose(new THREE.Vector3(sx * (width(t) / 2 - 0.055), p.y, p.z), q, s);
      mesh.setMatrixAt(k++, m);
    });
  }
  return mesh;
}

const strapTop = new THREE.Group();
const strapBottom = new THREE.Group();
{
  // Horní díl (12 h) s přezkou
  const wTop = (t) => 0.86 - 0.16 * t;
  const rTop = () => LOOP_R;
  const topA = PHI0, topB = THREE.MathUtils.degToRad(168);
  strapTop.add(new THREE.Mesh(strapSweep({ phiA: topA, phiB: topB, width: wTop, radius: rTop }), M.strap));
  strapTop.add(stitches(topA, topB, wTop, rTop));
  // Poutka
  [154, 143].forEach((deg) => {
    const phi = THREE.MathUtils.degToRad(deg);
    const keeperW = wTop((phi - topA) / (topB - topA)) + 0.05;
    const loop = new THREE.Mesh(strapSweep({
      phiA: phi - 0.025, phiB: phi + 0.025, width: () => keeperW, radius: () => LOOP_R + 0.02, steps: 2,
    }), M.strapEdge);
    loop.scale.set(1, 1, 1);
    strapTop.add(loop);
  });
  // Přezka – rámeček a trn
  const bPhi = THREE.MathUtils.degToRad(174);
  const buckle = new THREE.Group();
  const frameShape = new THREE.Shape();
  const bw = 0.42, bh = 0.18, rr = 0.07;
  frameShape.moveTo(-bw + rr, -bh); frameShape.lineTo(bw - rr, -bh); frameShape.quadraticCurveTo(bw, -bh, bw, -bh + rr);
  frameShape.lineTo(bw, bh - rr); frameShape.quadraticCurveTo(bw, bh, bw - rr, bh); frameShape.lineTo(-bw + rr, bh);
  frameShape.quadraticCurveTo(-bw, bh, -bw, bh - rr); frameShape.lineTo(-bw, -bh + rr); frameShape.quadraticCurveTo(-bw, -bh, -bw + rr, -bh);
  const inner = new THREE.Path();
  const iw = bw - 0.05, ih = bh - 0.05, ir = 0.04;
  inner.moveTo(-iw + ir, -ih); inner.lineTo(iw - ir, -ih); inner.quadraticCurveTo(iw, -ih, iw, -ih + ir);
  inner.lineTo(iw, ih - ir); inner.quadraticCurveTo(iw, ih, iw - ir, ih); inner.lineTo(-iw + ir, ih);
  inner.quadraticCurveTo(-iw, ih, -iw, ih - ir); inner.lineTo(-iw, -ih + ir); inner.quadraticCurveTo(-iw, -ih, -iw + ir, -ih);
  frameShape.holes.push(inner);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), M.polished);
  frame.position.z = -0.015;
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.3, 4, 8), M.polished);
  tongue.position.set(0, 0.02, 0.03);
  buckle.add(frame, tongue);
  const bp = loopPoint(bPhi, LOOP_R + STRAP_T / 2 + 0.02);
  buckle.position.copy(bp);
  buckle.rotation.x = -bPhi; // rovina přezky = tečná rovina smyčky
  strapTop.add(buckle);

  // Dolní díl (6 h) s dírkami; konec prochází přezkou a leží navrch
  const wBot = (t) => 0.86 - 0.18 * Math.min(1, t * 1.1);
  const botA = -PHI0, botB = THREE.MathUtils.degToRad(-197);
  const rBot = (t) => {
    const deg = THREE.MathUtils.radToDeg(botA + (botB - botA) * t);
    const k = THREE.MathUtils.smoothstep(-deg, 176, 188);
    return LOOP_R + k * (STRAP_T + 0.01);
  };
  strapBottom.add(new THREE.Mesh(strapSweep({ phiA: botA, phiB: botB, width: wBot, radius: rBot, tip: true }), M.strap));
  strapBottom.add(stitches(botA, botB, wBot, rBot, 0.03, 0.93));
  // Dírky
  [-148, -156, -164].forEach((deg) => {
    const phi = THREE.MathUtils.degToRad(deg);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 20), M.strapEdge);
    const p = loopPoint(phi, LOOP_R + STRAP_T / 2 + 0.001);
    hole.position.copy(p);
    hole.rotation.x = -phi + Math.PI / 2;
    strapBottom.add(hole);
  });
}
watch.add(strapTop, strapBottom);

/* ---------- Animační stav (ovládá ho scroll) ---------- */
const state = {
  x: 1.75, y: -0.1, rx: 0.2, ry: -0.35, rz: 0, s: 1, explode: 0,
  // Detailní kamera: d = 0 běžný pohled, d = 1 kamera "přilepená" k hodinkám (souřadnice v prostoru hodinek)
  d: 0, lx: 2.2, ly: 0.35, lz: 0.9, ax: 1.1, ay: 0, az: 0,
  bg: '#0e1017', intro: reduceMotion ? 1 : 0,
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
  camera.aspect = w / h;
  narrow = camera.aspect < 0.8;
  camera.position.z = narrow ? 11 : 8;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Výběr barvy ciferníku
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    dialColor = btn.dataset.color;
    drawDial();
    if (window.gsap && !reduceMotion) gsap.fromTo(watch.rotation, { z: -0.25 }, { z: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' });
  });
});

function setupScroll() {
  const progress = document.getElementById('progress');
  if (!window.gsap || !window.ScrollTrigger) {
    state.intro = 1;
    // Záloha bez GSAP: alespoň ukazatel postupu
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
  // Každý krok odpovídá přibližně jedné sekci (výška sekcí ve style.css)
  tl.to(state, { x: -1.5, y: 0, rx: 0.1, ry: 0.7, s: 0.95, bg: '#15100d' })              // manifest
    .to(state, { x: 1.6, rx: 0.25, ry: -1.25, rz: 0.15, s: 1.05, bg: '#0c1117' })        // vlastnosti
    // Detail 01 – kamera přiletí ke korunce
    .to(state, { x: 0, y: 0, rx: 0.15, ry: -0.2, rz: 0, s: 1, d: 1, lx: 2.3, ly: 0.45, lz: 0.85, ax: 1.05, ay: 0, az: -0.05, bg: '#08090c' })
    // Detail 02 – přelet nad ciferník
    .to(state, { lx: 0.55, ly: -0.55, lz: 1.75, ax: 0.1, ay: 0.12, az: 0.1, bg: '#0b0e16' })
    // Detail 03 – kamera obletí pouzdro a zastaví se u přezky, hodinky se přitom otočí
    .to(state, { lx: 3.2, ly: 0.7, lz: -0.9, ax: 0, ay: 0.1, az: -1.6, ry: Math.PI * 0.5, duration: 0.5, ease: 'power1.in' })
    .to(state, { lx: 1.25, ly: 0.95, lz: -4.35, ax: 0, ay: 0.12, az: -2.68, ry: Math.PI - 0.2, duration: 0.5, ease: 'power2.out', bg: '#140d08' })
    // Uvnitř – příprava na rozložení
    .to(state, { d: 0, x: 0, y: 0.6, rx: 0.55, ry: -0.75 + Math.PI * 2, rz: 0, s: 0.75, bg: '#0a0a0d' })
    .to(state, { explode: 1, ry: -0.45 + Math.PI * 2, duration: 1.5, ease: 'power1.inOut' })  // rozložení
    .to(state, { explode: 0, x: 1.4, y: 0, rx: 0.1, ry: 0.35 + Math.PI * 2, s: 1, bg: '#0d1322' })  // barvy
    .to(state, { x: -1.4, rx: 0.3, ry: -0.5 + Math.PI * 2, rz: -0.2, bg: '#e7e3da' })           // parametry (světlá)
    .to(state, { x: 0, y: 1.2, rx: 0.15, ry: Math.PI * 2, rz: 0, s: 0.72, bg: '#170b06' });     // objednávka

  // Plynulý setrvačný scroll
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
  // Úvodní nájezd hodinek po načtení
  loader.onDone(() => gsap.to(state, { intro: 1, duration: 2.2, ease: 'expo.out' }));
}
if (window.gsap) setupScroll(); else window.addEventListener('load', setupScroll);

/* ---------- Smyčka vykreslování ---------- */
const camLocal = new THREE.Vector3(), lookLocal = new THREE.Vector3(), camBase = new THREE.Vector3();
const lookAt = new THREE.Vector3(), origin = new THREE.Vector3();

// Popisky součástek pro rozložený pohled
const labelDefs = [
  [glass, 'Safírové sklo', 0.85, glassR * Math.cos(glassTheta)], [bezel, 'Luneta', 1.0], [hands, 'Ručky', 0.35],
  [dial, 'Ciferník', 0.85], [movement, 'Automatický strojek', 0.85], [caseGroup, 'Titanové pouzdro', 1.06], [back, 'Zadní víko', 0.78],
];
const labelsEl = document.getElementById('labels');
const labels = labelDefs.map(([obj, text, r, z = 0]) => {
  const el = document.createElement('div');
  el.className = 'lbl';
  el.innerHTML = `<i></i><b></b><span>${text}</span>`;
  labelsEl.append(el);
  return { obj, el, r, z, v: new THREE.Vector3() };
});
function updateLabels(e) {
  const o = THREE.MathUtils.clamp((e - 0.55) / 0.35, 0, 1);
  if (o <= 0) { labels.forEach((l) => { l.el.style.opacity = '0'; }); return; }
  const pts = labels.map((l) => {
    l.v.set(l.r, 0, l.z);
    l.obj.localToWorld(l.v);
    l.v.project(camera);
    return { l, x: (l.v.x * 0.5 + 0.5) * innerWidth, y: (-l.v.y * 0.5 + 0.5) * innerHeight };
  }).sort((a, b) => a.y - b.y);
  // Popisky se nesmí překrývat: odsuneme je pod sebe
  for (let i = 1; i < pts.length; i++) pts[i].y = Math.max(pts[i].y, pts[i - 1].y + 28);
  pts.forEach(({ l, x, y }) => {
    l.el.style.opacity = o.toFixed(3);
    l.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 8).toFixed(1)}px)`;
  });
}

const clock = new THREE.Clock();
function updateTime() {
  const now = new Date();
  const ms = now.getMilliseconds();
  const sec = now.getSeconds() + ms / 1000; // plynulý chod jako u automatu
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  secondHand.rotation.z = -(sec / 60) * Math.PI * 2;
  minuteHand.rotation.z = -(min / 60) * Math.PI * 2;
  hourHand.rotation.z = -(hr / 12) * Math.PI * 2;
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
  const yShift = narrow ? 0.9 : 0; // na mobilu hodinky nahoře, text dole
  const float = reduceMotion ? 0 : Math.sin(t * 0.9) * 0.05;

  const nd = 1 - state.d; // v detailních záběrech tlumíme pohyb myší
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
  scene.background.set(state.bg);

  const e = state.explode;
  layers.forEach((l) => { l.obj.position.z = l.baseZ + l.offset * e; });
  strapTop.position.y = e * 0.9;
  strapBottom.position.y = -e * 0.9;
  updateLabels(e);

  // Strojek běží
  if (!reduceMotion) {
    gears.forEach(({ g, speed }) => { g.rotation.z += speed * 0.01; });
    balance.rotation.z = Math.sin(t * 8 * Math.PI) * 1.2;
  }
  filmPass.uniforms.uTime.value = t;
  composer.render();
  if (!loader.tasks.frame) { loader.tasks.frame = true; window.__kairo3d = true; }
}
tick();
