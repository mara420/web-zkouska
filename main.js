// KAIRO Meridian 01 – 3D hodinky vymodelované přímo v kódu (žádné externí modely).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Odhalování textů při scrollu (funguje i bez 3D) ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.2 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

/* ---------- Tlačítko objednávky (demo) ---------- */
document.getElementById('order').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('order-note').textContent = 'Díky! Tohle je ukázkový web, takže objednávka nikam neodešla.';
});

/* ---------- Renderer a scéna ---------- */
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  document.getElementById('nogl').hidden = false;
  canvas.style.display = 'none';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0, 8);

const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 4, 5);
scene.add(key);
const rim = new THREE.DirectionalLight(0xff7a3d, 2.2);
rim.position.set(-4, -1, -3);
scene.add(rim);

/* ---------- Materiály ---------- */
const M = {
  titanium: new THREE.MeshPhysicalMaterial({ color: 0xc9cbd1, metalness: 1, roughness: 0.28, clearcoat: 0.3 }),
  polished: new THREE.MeshPhysicalMaterial({ color: 0xe8e8ec, metalness: 1, roughness: 0.08 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1d1e22, metalness: 0.9, roughness: 0.35 }),
  accent: new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.2, roughness: 0.4, emissive: 0x401000 }),
  lume: new THREE.MeshStandardMaterial({ color: 0xf4f1e8, metalness: 0.6, roughness: 0.25 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd4a85a, metalness: 1, roughness: 0.3 }),
  ruby: new THREE.MeshStandardMaterial({ color: 0xc0122f, metalness: 0.1, roughness: 0.1 }),
  strap: new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0, roughness: 0.85 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0, transparent: true, opacity: 0.14,
    clearcoat: 1, clearcoatRoughness: 0, depthWrite: false,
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

// Pouzdro
const caseGroup = new THREE.Group();
caseGroup.add(lathe([[0, -0.3], [0.8, -0.3], [0.95, -0.26], [1.03, -0.15], [1.06, 0], [1.05, 0.12], [1.0, 0.18], [0.92, 0.18], [0.9, 0.05], [0, 0.05]], M.titanium));
// Ouška
[[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
  const lug = box(0.16, 0.5, 0.18, M.titanium);
  lug.position.set(sx * 0.42, sy * 1.02, -0.05);
  lug.rotation.x = sy * 0.25;
  caseGroup.add(lug);
});
// Korunka
const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 24), M.polished);
crown.rotation.z = Math.PI / 2;
crown.position.set(1.12, 0, -0.04);
caseGroup.add(crown);
const crownCap = disc(0.05, 0.01, M.accent, 24);
crownCap.rotation.y = Math.PI / 2;
crownCap.position.set(1.205, 0, -0.04);
caseGroup.add(crownCap);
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
const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.9, 128), dialMat);
dial.add(dialFace);
// Nasazené hodinové indexy (3D, aby se v nich lesklo světlo)
for (let i = 0; i < 12; i++) {
  if (i === 3) continue; // místo pro datum
  const a = (i / 12) * Math.PI * 2;
  const r = 0.68;
  const make = (dx) => {
    const m = box(i === 0 ? 0.035 : 0.045, i % 3 === 0 ? 0.17 : 0.13, 0.03, M.lume);
    m.position.set(Math.sin(a) * r + dx, Math.cos(a) * r, 0.015);
    m.rotation.z = -a;
    dial.add(m);
  };
  if (i === 0) { make(-0.03); make(0.03); } else make(0);
}
dial.position.z = 0.06;
layer(dial, 0.75);

// Ručky – pivot je ve středu ciferníku
function hand(len, w, tail, mat, z) {
  const g = new THREE.BoxGeometry(w, len + tail, 0.015);
  g.translate(0, (len - tail) / 2, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.z = z;
  return m;
}
const hands = new THREE.Group();
const hourHand = hand(0.45, 0.07, 0.08, M.lume, 0.0);
const minuteHand = hand(0.72, 0.05, 0.1, M.lume, 0.025);
const secondHand = hand(0.82, 0.014, 0.2, M.accent, 0.05);
const hub = disc(0.045, 0.02, M.accent, 32);
hub.position.z = 0.06;
hands.add(hourHand, minuteHand, secondHand, hub);
hands.position.z = 0.1;
layer(hands, 1.15);

// Luneta
const bezel = new THREE.Group();
bezel.add(lathe([[0.88, 0.17], [1.02, 0.17], [1.035, 0.22], [0.99, 0.28], [0.88, 0.28]], M.polished));
const pip = disc(0.022, 0.01, M.accent, 16);
pip.position.set(0, 0.95, 0.27);
pip.rotation.x = -0.6;
bezel.add(pip);
layer(bezel, 1.55);

// Safírové sklo
const glass = disc(0.885, 0.025, M.glass);
glass.position.z = 0.27;
glass.renderOrder = 10;
layer(glass, 2.0);

// Řemínky – kvádr ohnutý do oblouku
function strapGeometry() {
  const W = 0.78, T = 0.07, straight = 0.25, R = 1.25, L = straight + R * 2.0;
  const g = new THREE.BoxGeometry(W, L, T, 1, 80, 1);
  g.translate(0, L / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y <= straight) { p.setXYZ(i, x * (1 - y * 0.05), y, z); continue; }
    const a = (y - straight) / R;
    const rr = R + z;
    const taper = 1 - Math.min(0.12, (y - straight) * 0.05);
    p.setXYZ(i, x * taper, straight + rr * Math.sin(a), (rr * Math.cos(a)) - R);
  }
  g.computeVertexNormals();
  return g;
}
const sg = strapGeometry();
const strapTop = new THREE.Mesh(sg, M.strap);
strapTop.position.set(0, 1.12, -0.12);
const strapBottom = new THREE.Mesh(sg, M.strap);
strapBottom.rotation.z = Math.PI;
strapBottom.position.set(0, -1.12, -0.12);
watch.add(strapTop, strapBottom);

/* ---------- Animační stav (ovládá ho scroll) ---------- */
const state = { x: 1.3, y: -0.1, rx: 0.2, ry: -0.35, rz: 0, s: 1, explode: 0 };
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

let narrow = false;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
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
  tl.to(state, { x: -1.5, y: 0, rx: 0.1, ry: 0.7, s: 0.95 })                    // manifest
    .to(state, { x: 1.6, rx: 0.25, ry: -1.25, rz: 0.15, s: 1.05 })            // vlastnosti
    .to(state, { x: 0, y: 0.6, rx: 0.55, ry: -0.75, rz: 0, s: 0.75 })          // uvnitř – příprava
    .to(state, { explode: 1, ry: -0.45, duration: 1.5, ease: 'power1.inOut' })  // rozložení
    .to(state, { explode: 0, x: 1.4, y: 0, rx: 0.1, ry: 0.35, s: 1 })         // barvy
    .to(state, { x: -1.4, rx: 0.3, ry: -0.5, rz: -0.2 })                        // parametry
    .to(state, { x: 0, y: 1.2, rx: 0.15, ry: 0, rz: 0, s: 0.72 });                // objednávka
}
if (window.gsap) setupScroll(); else window.addEventListener('load', setupScroll);

/* ---------- Smyčka vykreslování ---------- */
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

  watch.position.set(state.x * xf, state.y + yShift + float, 0);
  watch.rotation.x = state.rx + mouse.y * 0.12;
  watch.rotation.y = state.ry + mouse.x * 0.2 + (reduceMotion ? 0 : Math.sin(t * 0.4) * 0.05);
  if (!window.gsap?.isTweening(watch.rotation)) watch.rotation.z = state.rz;
  watch.scale.setScalar(state.s * (narrow ? 0.9 : 1));

  const e = state.explode;
  layers.forEach((l) => { l.obj.position.z = l.baseZ + l.offset * e; });
  strapTop.position.y = 1.12 + e * 0.9;
  strapBottom.position.y = -1.12 - e * 0.9;

  // Strojek běží
  if (!reduceMotion) {
    gears.forEach(({ g, speed }) => { g.rotation.z += speed * 0.01; });
    balance.rotation.z = Math.sin(t * 8 * Math.PI) * 1.2;
  }
  renderer.render(scene, camera);
}
tick();
