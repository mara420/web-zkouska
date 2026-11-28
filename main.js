// KAIRO Abyss 300 – hodinky ze skutečné fotografie, rozdělené na vrstvy (bez 3D knihoven).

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
// Pozorujeme celé sekce (ne samotné prvky): maska na kartě by jinak sledování zablokovala
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll('.reveal, .split, .glass-card').forEach((el) => { if (!el.closest('.scene') || e.target.classList.contains('scene')) el.classList.add('in'); });
    io.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -22% 0px' });
function startReveals() {
  const animated = !document.documentElement.matches('.noanim, .reduce');
  story.watch(animated);
  document.querySelectorAll('main > section').forEach((el) => { if (!el.classList.contains('wrist')) io.observe(el); });
  if (!animated) document.querySelectorAll('.scene').forEach((el) => io.observe(el));
}

/* ---------- Příběh: krátká věta dole, mění se podle části webu ---------- */
const story = (() => {
  const box = document.querySelector('.storyline');
  const tEl = document.getElementById('sl-time');
  const xEl = document.getElementById('sl-text');
  let cur = '', timer;
  function set(time, text) {
    if (!text || cur === text) return;
    cur = text;
    box.classList.add('swap');
    clearTimeout(timer);
    timer = setTimeout(() => { tEl.textContent = time; xEl.textContent = text; box.classList.remove('swap'); }, 280);
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) set(e.target.dataset.time, e.target.dataset.line); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  function watch(animated) {
    document.querySelectorAll('section[data-line]').forEach((el) => obs.observe(el));
    if (!animated) document.querySelectorAll('.scene[data-line]').forEach((el) => obs.observe(el));
  }
  return { set, watch };
})();

/* ---------- Načítací obrazovka ---------- */
const loader = (() => {
  const el = document.getElementById('loader');
  const countEl = document.getElementById('loader-count');
  const barEl = document.getElementById('loader-bar');
  const tasks = { fonts: false, libs: false, images: false };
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
  setTimeout(finish, 7000); // pojistka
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

/* =========================================================
   Hodinky z fotografie: vrstvy, přiblížení, rozložení
   ========================================================= */
const watch = document.getElementById('watch');
const tilt = document.getElementById('tilt');
const P = {};
document.querySelectorAll('.part').forEach((el) => { P[el.dataset.part] = el; });

// Obrázky: počkáme, až se načtou, ať se nic neobjevuje po kouskách
Promise.all([...watch.querySelectorAll('img')].map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())))
  .then(() => { loader.tasks.images = true; });

// Bublinky v pozadí
(() => {
  const box = document.getElementById('bubbles');
  if (reduceMotion) return;
  const n = innerWidth < 760 ? 14 : 26;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i');
    const s = 4 + Math.random() * 14;
    b.style.cssText = `left:${Math.random() * 100}%;--s:${s}px;--d:${10 + Math.random() * 14}s;--del:${-Math.random() * 20}s;--dx:${(Math.random() - 0.5) * 120}px`;
    box.append(b);
  }
})();

/* ---------- Konfigurátor: luneta, ciferník, kov ---------- */
const CFG = {
  bezel: {
    green: 'none',
    black: 'saturate(0) brightness(.62) contrast(1.15)',
    blue: 'hue-rotate(78deg) saturate(1.25) brightness(.95)',
    red: 'hue-rotate(-152deg) saturate(1.1) brightness(.8)',
  },
  // ciferník je černý, proto barvu „přisvítíme“ vrstvou v režimu screen
  dial: { black: 'transparent', blue: '#16337e', green: '#0f4a29', grey: '#41464d' },
  metal: {
    steel: 'none',
    black: 'saturate(0) brightness(.42) contrast(1.35)',
    gold: 'sepia(.85) saturate(2.1) hue-rotate(-8deg) brightness(.97) contrast(1.05)',
  },
};
const BASE_PRICE = 24900;
const choice = { bezel: 'green', dial: 'black', metal: 'steel' };
const fmt = (n) => n.toLocaleString('cs-CZ').replace(/\u00a0/g, ' ') + ' Kč';
function priceNow() {
  return BASE_PRICE + [...document.querySelectorAll('.swatch[aria-pressed="true"]')].reduce((a, b) => a + (+b.dataset.price || 0), 0);
}
function applyConfig(group) {
  P.bezel.querySelector('img').style.filter = CFG.bezel[choice.bezel];
  document.getElementById('dial-tint').style.setProperty('--dial', CFG.dial[choice.dial]);
  ['case', 'ring', 'crown', 'strapTop', 'strapBottom'].forEach((k) => {
    const img = P[k].querySelector('img');
    img.classList.add('metal-img');
    img.style.filter = CFG.metal[choice.metal];
  });
  const mf = CFG.metal[choice.metal] === 'none' ? '' : CFG.metal[choice.metal];
  document.querySelectorAll('.back-inner img').forEach((img) => { img.style.filter = `${mf} brightness(.82) contrast(1.05)`; });
  document.querySelector('.cb-ring').style.filter = `${mf} drop-shadow(0 0 2px rgba(0,0,0,.6))`;
  syncLens();
  document.getElementById('cfg-price').textContent = fmt(priceNow());
  if (window.gsap && !reduceMotion) {
    if (group === 'bezel') gsap.fromTo(P.bezel, { rotation: 0 }, { rotation: -30, duration: 0.5, ease: 'power2.out', yoyo: true, repeat: 1, transformOrigin: '44.3% 48.7%' });
    if (group === 'dial') gsap.fromTo('#sweep', { backgroundPosition: '120% 0' }, { backgroundPosition: '-120% 0', duration: 0.9, ease: 'power2.inOut' });
    gsap.fromTo('#cfg-price', { y: -6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
  }
}
document.querySelectorAll('.swatch[data-group]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const g = btn.dataset.group;
    document.querySelectorAll(`.swatch[data-group="${g}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    choice[g] = btn.dataset.v;
    applyConfig(g);
  });
});

// Rezervace: jen ukázkové okno, nic se neposílá
(() => {
  const modal = document.getElementById('modal');
  const sum = document.getElementById('modal-sum');
  let lastFocus;
  const close = () => { modal.hidden = true; if (lastFocus) lastFocus.focus(); };
  document.getElementById('reserve').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    const label = (g) => document.querySelector(`.swatch[data-group="${g}"][aria-pressed="true"]`).dataset.label;
    sum.innerHTML = '';
    [['Luneta', label('bezel')], ['Ciferník', label('dial')], ['Kov', label('metal')], ['Cena', fmt(priceNow())]].forEach(([k, v]) => {
      const row = document.createElement('div');
      row.innerHTML = '<dt></dt><dd></dd>';
      row.firstChild.textContent = k; row.lastChild.textContent = v;
      sum.append(row);
    });
    modal.hidden = false;
    document.getElementById('modal-ok').focus();
  });
  document.getElementById('modal-close').addEventListener('click', close);
  document.getElementById('modal-ok').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });
})();

/* ---------- Lupa: ostrý výřez z plného rozlišení fotky ---------- */
const lens = document.getElementById('lens');
const lensContent = document.getElementById('lens-content');
const lensCap = document.getElementById('lens-cap');
const LENS_PARTS = ['strapTop', 'strapBottom', 'case', 'dial', 'ring', 'bezel', 'crown'];
const lensClones = LENS_PARTS.map((k) => {
  const src = P[k].querySelector('img');
  const img = src.cloneNode();
  img.removeAttribute('class');
  lensContent.append(img);
  if (k === 'dial') { const t = document.createElement('span'); t.className = 'dial-tint'; t.id = 'lens-tint'; lensContent.append(t); }
  return { src, img };
});
function syncLens() {
  lensClones.forEach(({ src, img }) => { img.style.filter = src.style.filter; });
  const t = document.getElementById('lens-tint');
  if (t) t.style.setProperty('--dial', document.getElementById('dial-tint').style.getPropertyValue('--dial'));
}
const LENS = {
  bezel: { fx: 0.24, fy: 0.36, rot: 3, cap: '<b>Luneta</b>Keramika, 120 cvaknutí, jen jedním směrem' },
  dial: { fx: 0.5, fy: 0.5, rot: 0, cap: '<b>Ciferník</b>Svítící indexy a datum pod lupou' },
  crown: { fx: 0.86, fy: 0.49, rot: -4, cap: '<b>Korunka</b>Šroubovací, trojité těsnění' },
  bracelet: { fx: 0.45, fy: 0.86, rot: 0, cap: '<b>Náramek</b>Ocel 904L, kartáčovaná a leštěná' },
};
function showLens(key, sideX) {
  const L = LENS[key];
  if (!L) { lens.classList.remove('on'); lensCap.classList.remove('on'); return; }
  const tr = document.getElementById('tilt').getBoundingClientRect();
  const ww = document.getElementById('watch').offsetWidth;
  const mobile = innerWidth < 760;
  const D = Math.round(Math.min(mobile ? innerWidth * 0.62 : innerHeight * 0.5, 420));
  // obsah lupy v plném rozlišení (max. 1809 px), cca 2,3× víc než hodinky na obrazovce
  const W = Math.min(1809, ww * 1.12 * 2.3), H = W * 1940 / 1809;
  const cx = tr.left + tr.width / 2 + sideX, cy = tr.top + tr.height / 2;
  lens.style.setProperty('--d', D + 'px');
  lens.style.left = cx + 'px'; lens.style.top = cy + 'px';
  lensContent.style.width = W + 'px'; lensContent.style.height = H + 'px';
  lensContent.style.transformOrigin = `${L.fx * W}px ${L.fy * H}px`;
  lensContent.style.transform = `translate(${D / 2 - L.fx * W}px, ${D / 2 - L.fy * H}px) rotate(${L.rot}deg)`;
  lensCap.innerHTML = L.cap;
  lensCap.style.left = cx + 'px'; lensCap.style.top = (cy + D / 2 + 14) + 'px';
  lens.classList.add('on'); lensCap.classList.add('on');
}


// Stupnice kolem hodinek (jako luneta potápěčských hodinek), otáčí se se scrollem
const hud = document.getElementById('hud');
(() => {
  const ns = 'http://www.w3.org/2000/svg';
  let h = '<defs><path id="hudText" d="M0,-468 A468,468 0 1,1 -0.1,-468"/></defs>';
  h += '<circle r="440" class="hud-c"/><circle r="372" class="hud-c thin"/>';
  for (let i = 0; i < 120; i++) {
    const big = i % 10 === 0, mid = i % 5 === 0;
    const r1 = 440, r2 = big ? 404 : mid ? 418 : 428;
    const a = (i / 120) * Math.PI * 2;
    h += `<line x1="${(Math.sin(a) * r1).toFixed(1)}" y1="${(-Math.cos(a) * r1).toFixed(1)}" x2="${(Math.sin(a) * r2).toFixed(1)}" y2="${(-Math.cos(a) * r2).toFixed(1)}" class="${big ? 'b' : ''}"/>`;
    if (big) h += `<text x="${(Math.sin(a) * 388).toFixed(1)}" y="${(-Math.cos(a) * 388 + 5).toFixed(1)}" transform="rotate(${i * 3} ${(Math.sin(a) * 388).toFixed(1)} ${(-Math.cos(a) * 388).toFixed(1)})">${i * 2.5}</text>`;
  }
  h += '<text class="hud-t"><textPath href="#hudText">KAIRO · ABYSS 300 · AUTOMATIC K-300 · 70 H · OCEL 904L · SAFÍR · 300 M / 1000 FT · KAIRO · ABYSS 300 · AUTOMATIC K-300 ·</textPath></text>';
  hud.innerHTML = h;
})();

// Popisky součástek
const LABELS = {
  crystal: 'Safírové sklo',
  bezel: 'Keramická luneta',
  ring: 'Vnitřní kroužek',
  dial: 'Ciferník a ručky',
  movement: 'Automatický strojek',
  case: 'Pouzdro z oceli 904L',
  crown: 'Šroubovací korunka',
  strapTop: 'Náramek, horní díl',
  strapBottom: 'Náramek, spona',
  caseback: 'Safírové dno se šrouby',
};
const labelsBox = document.getElementById('labels');
const labelEls = Object.entries(LABELS).map(([key, text]) => {
  const el = document.createElement('div');
  el.className = 'lbl';
  el.innerHTML = `<i></i><b></b><span>${text}</span>`;
  labelsBox.append(el);
  return { el, anchor: P[key].querySelector('.anchor') };
});
let labelsOn = 0;
function updateLabels() {
  labelsBox.style.opacity = labelsOn;
  if (labelsOn < 0.01) return;
  const cx = innerWidth / 2;
  labelEls.forEach(({ el, anchor }) => {
    const r = anchor.getBoundingClientRect();
    const flip = r.left < cx;
    el.classList.toggle('flip', flip);
    const w = el.offsetWidth;
    const x = Math.min(innerWidth - w - 6, Math.max(6, flip ? r.left - w + 4 : r.left - 4));
    el.style.transform = `translate(${x}px, ${r.top - el.offsetHeight / 2}px)`;
    el.style.opacity = 1;
  });
}

function start() {
  const html = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) {
    html.classList.add('noanim');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Střed hodinek na fotce (v procentech obrázku)
  gsap.set([watch, ...Object.values(P)], { transformOrigin: '44.3% 48.7%' });
  gsap.set(watch, { xPercent: 5.7, yPercent: 1.3 });
  const intro = document.getElementById('intro');

  if (reduceMotion) {
    html.classList.add('reduce');
    gsap.set(watch, { scale: 0.9, xPercent: 5.7, yPercent: 1.3 });
    return;
  }

  // Úvodní animace po načtení
  gsap.set(intro, { opacity: 0 });
  loader.onDone(() => {
    gsap.fromTo(intro, { opacity: 0, scale: 0.6, rotation: -32, filter: 'blur(18px)' },
      { opacity: 1, scale: 1, rotation: 0, filter: 'blur(0px)', duration: 2.2, ease: 'expo.out', clearProps: 'filter' });
    gsap.from('#orbit span', { opacity: 0, scale: 0.6, duration: 1.4, stagger: 0.12, delay: 0.6, ease: 'expo.out' });
  });

  // Klíčové pozice hodinek u jednotlivých sekcí
  // fx, fy = bod fotky (0–1), který má být uprostřed obrazovky; s = přiblížení
  const mobile = innerWidth < 760;
  const S = (desk, mob) => (mobile ? mob : desk);
  // střed ciferníku je na fotce mírně vlevo nahoře, proto posun 5,7 % a 1,3 %
  const focus = (fx, fy, s) => ({ xPercent: 5.7 + (0.443 - fx) * 100 * s, yPercent: 1.3 + (0.487 - fy) * 100 * s, scale: s });
  const base = { x: 0, xPercent: 5.7, yPercent: 1.3, rotation: 0, rotationX: 0, rotationY: 0, opacity: 1 };
  // posun detailu na stranu, aby ho nepřekrývala karta s textem
  const side = (f) => ({ x: S(f * innerWidth, 0) });
  // rotationY roste dál: každý předěl kapitoly ukáže záda (+180°), další sekce zase čelo (+360°)
  const chap = (rotY, dx) => ({ ...base, scale: S(0.56, 0.5), rotationX: 14, rotation: -10, rotationY: rotY, xPercent: 5.7 + S(dx, 0), yPercent: 1.3 + S(0, -6) });
  const KEYS = {
    hero: { ...base, scale: S(0.92, 0.9), rotation: -8, xPercent: 5.7 + S(22, 0) },
    manifest: { ...base, scale: S(0.78, 0.7), rotation: 6, rotationY: -16, xPercent: 5.7 + S(-22, 0) },
    ch1: chap(180, 30),
    // u detailů už hodinky skoro nezvětšujeme (zůstanou ostré), přiblížení dělá lupa
    bezel: { ...base, ...focus(0.24, 0.36, S(1.12, 1.05)), ...side(-0.17), rotation: 3, rotationY: 360 },
    dial: { ...base, ...focus(0.48, 0.52, S(1.12, 1.05)), ...side(0.17), rotation: 0, rotationY: 360 },
    crown: { ...base, ...focus(0.84, 0.49, S(1.12, 1.05)), ...side(0.16), rotation: -4, rotationY: 360 },
    bracelet: { ...base, ...focus(0.45, 0.8, S(1.12, 1.05)), ...side(-0.17), rotation: 0, rotationY: 360 },
    ch2: chap(540, 30),
    // před přistáním na ruce se hodinky přetočí kolem osy (flip)
    wrist: { ...base, scale: S(0.8, 0.78), rotation: 8, rotationY: 720 },
    ch3: { ...chap(900, 30), rotationX: 0, rotation: 0, scale: S(0.7, 0.6) },
    explode: { ...base, scale: S(0.64, 0.62), rotationX: 54, rotation: -30, rotationY: 1080, xPercent: 5.7 + S(10, 0), yPercent: 1.3 + S(20, 30) },
    ch4: chap(1620, 30),
    colors: { ...base, scale: S(0.82, 0.72), rotation: -4, rotationY: 1800, xPercent: 5.7 + S(20, 0) },
    specs: { ...base, scale: S(0.74, 0.66), rotation: 10, rotationY: 1814, xPercent: 5.7 + S(-20, 0) },
    cta: { ...base, scale: S(0.5, 0.46), yPercent: 1.3 + S(-22, -8), rotation: 0, rotationY: 1800 },
  };
  // Rozložení: posun vrstev do hloubky (z) a do stran
  const EXPLODED = {
    strapTop: { yPercent: -48, z: 0 },
    strapBottom: { yPercent: 48, z: 0 },
    case: { z: 0 },
    movement: { z: 110, opacity: 1 },
    dial: { z: 220 },
    ring: { z: 320 },
    bezel: { z: 420 },
    crown: { xPercent: 30, z: 60 },
    back: { z: -170 },
    caseback: { z: -340 },
    crystal: { z: 530, opacity: 1 },
  };
  if (mobile) Object.values(EXPLODED).forEach((v) => { v.z *= 0.45; });
  const ASSEMBLED = {
    strapTop: { yPercent: 0, z: 0 }, strapBottom: { yPercent: 0, z: 0 }, case: { z: 0 },
    movement: { z: 0, opacity: 0 }, dial: { z: 0 }, ring: { z: 0 }, bezel: { z: 0 },
    crown: { xPercent: 0, z: 0 }, crystal: { z: 0, opacity: 0 }, back: { z: -14 }, caseback: { z: -16 },
  };

  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, paused: true });
  const sections = [...document.querySelectorAll('[data-key]')];
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  const at = (el, extra = 0) => Math.min(1, Math.max(0, (el.offsetTop + extra) / maxScroll()));

  function build() {
    tl.clear();
    let prevT = 0;
    let prevKey = 'hero';
    const lab = { v: 0 };
    sections.forEach((sec) => {
      const key = sec.dataset.key;
      if (key === 'hero') return;
      const t = at(sec, key.startsWith('ch') ? innerHeight * 0.5 : 0);
      // u každé sekce hodinky chvíli stojí (hold), přesun probíhá jen mezi sekcemi
      const hold = key === 'explode' ? 0 : (innerHeight * (key === 'wrist' ? 0.45 : key.startsWith('ch') ? 0.35 : 0.22)) / maxScroll();
      const tStart = Math.max(prevT, t - hold);
      const d = Math.max(0.001, tStart - prevT);
      tl.fromTo(watch, { ...KEYS[prevKey] }, { ...KEYS[key], duration: d, ease: key === 'wrist' ? 'power3.inOut' : 'power2.inOut', immediateRender: false }, prevT);
      if (key === 'wrist') {
        // během flipu přejede po hodinkách světlo a lupa/pruhy zmizí
        tl.fromTo('#sweep', { backgroundPosition: '120% 0' }, { backgroundPosition: '-120% 0', duration: d * 0.5, ease: 'power2.inOut', immediateRender: false }, prevT + d * 0.4);
      }
      if (key === 'explode') {
        const h = innerHeight;
        const tFull = at(sec, h * 1.0);
        const tHold = at(sec, h * 2.9);
        tl.fromTo('#sweep', { opacity: 1 }, { opacity: 0, duration: (tFull - t) * 0.3, immediateRender: false }, t);
        Object.entries(EXPLODED).forEach(([k, v]) => tl.fromTo(P[k], { ...ASSEMBLED[k] }, { ...v, duration: tFull - t, ease: 'power3.inOut', immediateRender: false }, t));
        tl.fromTo(lab, { v: 0 }, { v: 1, immediateRender: false, duration: (tFull - t) * 0.4, onUpdate: () => { labelsOn = lab.v; } }, t + (tFull - t) * 0.6);
        // rozložené hodinky se postaví a otočí o 360° kolem své svislé osy (uvidíte i záda)
        const tSpin = at(sec, h * 1.35);
        KEYS.explodeUp = { ...KEYS.explode, rotationX: 8, rotation: 0, rotationY: 1080, yPercent: 1.3 + S(4, 14), xPercent: 5.7 + S(14, 0) };
        KEYS.explodeEnd = { ...KEYS.explodeUp, rotationY: 1440 };
        tl.fromTo(lab, { v: 1 }, { v: 0, immediateRender: false, duration: (tSpin - tFull) * 0.5, onUpdate: () => { labelsOn = lab.v; } }, tFull);
        tl.fromTo(watch, { ...KEYS.explode }, { ...KEYS.explodeUp, duration: tSpin - tFull, ease: 'power2.inOut', immediateRender: false }, tFull);
        tl.fromTo(watch, { ...KEYS.explodeUp }, { ...KEYS.explodeEnd, duration: tHold - tSpin, ease: 'sine.inOut', immediateRender: false }, tSpin);
        prevT = tHold;
        prevKey = 'explodeEnd';
        return;
      }
      if (prevKey === 'explodeEnd') {
        tl.fromTo('#sweep', { opacity: 0 }, { opacity: 1, duration: d * 0.3, immediateRender: false }, prevT + d * 0.7);
        Object.entries(ASSEMBLED).forEach(([k, v]) => tl.fromTo(P[k], { ...EXPLODED[k] }, { ...v, duration: d, ease: 'power3.inOut', immediateRender: false }, prevT));
      }
      prevT = Math.min(1, t + hold);
      prevKey = key;
    });
    // Odlesk světla přejede přes hodinky několikrát během scrollu
    tl.fromTo('#sweep', { backgroundPosition: '120% 0' }, { backgroundPosition: '-120% 0', duration: 0.12, ease: 'none', repeat: 7, yoyo: true }, 0);
    tl.fromTo('.bigword', { xPercent: 0 }, { xPercent: -45, duration: 1, ease: 'none' }, 0);
    tl.fromTo('#orbit', { rotation: 0 }, { rotation: 200, duration: at(sections[2]), ease: 'none' }, 0);
    tl.fromTo('#orbit', { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.7, duration: 0.04, immediateRender: false }, Math.max(0, at(sections[2]) - 0.05));
    tl.set('#orbit', {}, 1);
  }
  build();

  // Detaily: filmové pruhy a lupa zůstanou zapnuté přes všechny detaily, lupa jen plynule přejíždí
  const details = [...document.querySelectorAll('.detail')];
  ScrollTrigger.create({
    trigger: details[0], endTrigger: details[details.length - 1], start: 'top 45%', end: 'bottom 55%',
    onToggle: (self) => { html.classList.toggle('cine', self.isActive); if (!self.isActive) showLens(null); },
  });
  details.forEach((sec) => ScrollTrigger.create({
    trigger: sec, start: 'top 50%', end: 'bottom 50%',
    onToggle: (self) => { if (self.isActive) showLens(sec.dataset.key, mobile ? 0 : (KEYS[sec.dataset.key].x || 0)); },
  }));

  // Texty plynule najíždějí a odjíždějí kolem pevných hodinek (žádné rámečky, žádné předěly)
  document.querySelectorAll('main > section').forEach((sec) => {
    const card = sec.querySelector('.card, .hero-inner');
    if (!card || sec.classList.contains('wrist')) return;
    const key = sec.dataset.key;
    const long = key === 'explode';
    const tlc = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    const inEnd = long ? 0.12 : 0.32, outStart = long ? 0.8 : 0.66;
    if (key !== 'hero') tlc.fromTo(card, { autoAlpha: 0, y: 90, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: inEnd, ease: 'power2.out' }, 0);
    else tlc.set(card, { autoAlpha: 1 }, 0);
    tlc.set({}, {}, outStart);
    if (key !== 'cta') tlc.to(card, { autoAlpha: 0, y: -90, filter: 'blur(10px)', duration: 1 - outStart, ease: 'power2.in' }, outStart);
  });

  // Předěly kapitol: velké číslo vyjede z hloubky, přes obraz přejede pruh světla
  document.querySelectorAll('.chapter').forEach((sec) => {
    const num = sec.querySelector('.ch-num'), text = sec.querySelector('.ch-text'), wipe = sec.querySelector('.ch-wipe');
    const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    t.fromTo(num, { scale: 0.55, opacity: 0, yPercent: 30, filter: 'blur(14px)' }, { scale: 1, opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.38, ease: 'power3.out' }, 0)
      .to(num, { scale: 1.5, opacity: 0, yPercent: -25, filter: 'blur(10px)', duration: 0.32, ease: 'power2.in' }, 0.66)
      .fromTo(text, { autoAlpha: 0, y: 120, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' }, 0.14)
      .to(text, { autoAlpha: 0, y: -140, filter: 'blur(8px)', duration: 0.26, ease: 'power2.in' }, 0.7)
      .fromTo(wipe, { yPercent: -120, opacity: 0 }, { yPercent: 280, opacity: 1, duration: 0.34, ease: 'power1.inOut' }, 0.02)
      .to(wipe, { opacity: 0, duration: 0.06 }, 0.36)
      .fromTo(wipe, { yPercent: -120, opacity: 0 }, { yPercent: 280, opacity: 1, duration: 0.3, ease: 'power1.inOut', immediateRender: false }, 0.66)
      .to(wipe, { opacity: 0, duration: 0.05 }, 0.96);
  });

  setupScenes();

  // Plynulé dobíhání: časová osa se k pozici scrollu přibližuje s mírným zpožděním
  const progressEl = document.getElementById('progress');
  const depthBar = document.getElementById('depth-bar');
  const depthVal = document.getElementById('depth-value');
  const depthZone = document.getElementById('depth-zone');
  const rootStyle = document.documentElement.style;
  // barva vody podle hloubky: tyrkysová u hladiny, pak modrá, nakonec skoro černá
  const WATER = [
    [0, [29, 106, 116], [10, 42, 51]],
    [0.25, [14, 62, 82], [6, 26, 38]],
    [0.6, [7, 28, 46], [3, 11, 20]],
    [1, [3, 6, 10], [0, 0, 0]],
  ];
  const ZONES = [[0, 'Hladina'], [12, 'Světlá zóna'], [80, 'Světlo slábne'], [160, 'Soumračná zóna'], [240, 'Temná hloubka'], [295, 'Dno · 300 m']];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  let lastZone = '', lastM = -1;
  function setDepth(p) {
    let i = 0;
    while (i < WATER.length - 2 && p > WATER[i + 1][0]) i++;
    const [p0, a0, b0] = WATER[i], [p1, a1, b1] = WATER[i + 1];
    const t = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
    rootStyle.setProperty('--w1', `rgb(${mix(a0, a1, t)})`);
    rootStyle.setProperty('--w2', `rgb(${mix(b0, b1, t)})`);
    rootStyle.setProperty('--rays', String(Math.max(0, 1 - p * 4)));
    const m = Math.round(p * 300);
    if (m !== lastM) { depthVal.textContent = m; lastM = m; }
    const z = ZONES.filter(([d]) => m >= d).pop()[1];
    if (z !== lastZone) { depthZone.textContent = z; lastZone = z; }
  }
  let target = 0, current = 0, moving = false, stillFor = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => { target = self.progress; },
    onRefresh: (self) => { build(); target = self.progress; },
  });

  // Jemné naklánění podle myši
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  gsap.ticker.add(() => {
    current += (target - current) * 0.07;
    if (Math.abs(target - current) < 0.00005) current = target;
    // Během pohybu GPU vrstvy, v klidu ostré překreslení (proto není zoom rozmazaný)
    if (Math.abs(target - current) > 0.0004) { stillFor = 0; if (!moving) { moving = true; html.classList.add('moving'); } }
    else if (moving && ++stillFor > 8) { moving = false; html.classList.remove('moving'); }
    tl.progress(current);
    tx += (mx - tx) * 0.06; ty += (my - ty) * 0.06;
    const tt = performance.now() / 1000;
    tilt.style.transform = `rotateY(${tx * 12 + Math.sin(tt * 0.6) * 9}deg) rotateX(${-ty * 9 + Math.sin(tt * 0.45) * 4}deg) rotateZ(${Math.sin(tt * 0.3) * 1.5}deg)`;
    hud.style.transform = `translate(-50%, -50%) rotateX(${-ty * 9}deg) rotateY(${tx * 12}deg) rotate(${current * 540 + tt * 2}deg)`;
    progressEl.style.width = (target * 100).toFixed(2) + '%';
    depthBar.style.transform = `scaleY(${current})`;
    setDepth(current);
    updateLabels();
  });

  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { duration: 1.8 });
    }));
  }
}

/* =========================================================
   Na ruce: filmové scény. Plovoucí hodinky „přistanou“ na zápěstí,
   kamera odjede, další scény se otevírají kruhem kolem hodinek.
   ========================================================= */
function setupScenes() {
  const sec = document.getElementById('na-ruce');
  const scenes = [...sec.querySelectorAll('.scene')];
  const countEl = document.getElementById('wrist-count');
  const intro = document.getElementById('intro');
  const tilt = document.getElementById('tilt');
  const N = scenes.length;
  let tl2;

  const geo = scenes.map((el) => ({
    el, plate: el.querySelector('.plate'), title: el.querySelector('h2'),
    x: +el.dataset.x / 100, y: +el.dataset.y / 100, r: +el.dataset.r / 100, ratio: +el.dataset.ratio,
    cam: { px: 0, py: 0, k: 1 }, clip: { r: 0 },
  }));

  function layout() {
    const vw = innerWidth, vh = innerHeight, mobile = vw < 760;
    geo.forEach((g) => {
      // fotka vždy pokryje celou obrazovku (žádné okraje, žádné pozadí pod ní)
      g.pw = Math.max(vw, vh * g.ratio) * 1.04;
      g.ph = g.pw / g.ratio;
      g.plate.style.width = g.pw + 'px';
      g.plate.style.height = g.ph + 'px';
      const X = Math.min(0, Math.max(vw - g.pw, vw * (mobile ? 0.5 : 0.58) - g.x * g.pw));
      const Y = Math.min(0, Math.max(vh - g.ph, vh * (mobile ? 0.4 : 0.48) - g.y * g.ph));
      g.fx = X + g.x * g.pw; g.fy = Y + g.y * g.ph;
      g.full = Math.hypot(Math.max(g.fx, vw - g.fx), Math.max(g.fy, vh - g.fy)) * 1.05;
    });
  }
  const apply = (g) => {
    const { px, py, k } = g.cam;
    g.plate.style.transform = `translate(${px - g.x * g.pw * k}px, ${py - g.y * g.ph * k}px) scale(${k})`;
    g.el.style.clipPath = `circle(${g.clip.r}px at ${px}px ${py}px)`;
  };

  function build() {
    if (tl2) { tl2.scrollTrigger.kill(); tl2.kill(); }
    layout();
    // kde jsou plovoucí hodinky (střed ciferníku) a jak jsou velké
    const tr = tilt.getBoundingClientRect();
    const cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
    const watchW = document.getElementById('watch').offsetWidth;
    const sWrist = innerWidth < 760 ? 0.78 : 0.8;
    const bezelPx = 0.36 * watchW * sWrist;

    tl2 = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onToggle: (self) => sec.classList.toggle('live', self.isActive),
        onUpdate: (self) => {
          const i = Math.min(N - 1, Math.floor(self.progress * N * 0.999));
          countEl.textContent = String(i + 1).padStart(2, '0');
          if (self.isActive) story.set(geo[i].el.dataset.time, geo[i].el.dataset.line);
          geo.forEach((g, j) => {
            const on = self.isActive && j === i;
            g.el.classList.toggle('on', on);
            g.title.classList.toggle('in', on);
          });
        },
      },
    });

    geo.forEach((g, i) => {
      const t0 = i; // každá scéna má 1 jednotku
      if (i === 0) {
        // 1) hodinky přesně na místě plovoucích hodinek, stejně velké
        const k0 = bezelPx / (g.r * g.pw);
        tl2.fromTo(g.cam, { px: cx, py: cy, k: k0 }, { px: g.fx, py: g.fy, k: 1, duration: 0.7, ease: 'power3.inOut', onUpdate: () => apply(g), immediateRender: false }, 0);
        tl2.fromTo(g.clip, { r: 0 }, { r: bezelPx * 1.05, duration: 0.03, ease: 'none', onUpdate: () => apply(g), immediateRender: false }, 0);
        tl2.fromTo(g.clip, { r: bezelPx * 1.05 }, { r: g.full, duration: 0.45, ease: 'power2.in', onUpdate: () => apply(g), immediateRender: false }, 0.03);
        tl2.fromTo(intro, { opacity: 1 }, { opacity: 0, duration: 0.12, ease: 'none', immediateRender: false }, 0.02);
        tl2.fromTo(g.cam, { k: 1 }, { k: 1.06, duration: 0.6, ease: 'none', onUpdate: () => apply(g), immediateRender: false }, 0.7);
        g.cam.px = cx; g.cam.py = cy; g.cam.k = k0; g.clip.r = 0; apply(g);
      } else {
        // další scény: kruh se otevře kolem hodinek, kamera pomalu najíždí
        g.cam.px = g.fx; g.cam.py = g.fy; g.cam.k = 1.15; g.clip.r = 0; apply(g);
        tl2.fromTo(g.clip, { r: 0 }, { r: g.full, duration: 0.5, ease: 'power3.inOut', onUpdate: () => apply(g), immediateRender: false }, t0 - 0.2);
        tl2.fromTo(g.cam, { k: 1.15 }, { k: 1.0, duration: 0.6, ease: 'power3.out', onUpdate: () => apply(g), immediateRender: false }, t0 - 0.2);
        tl2.fromTo(g.cam, { k: 1.0 }, { k: 1.06, duration: 0.6, ease: 'none', onUpdate: () => apply(g), immediateRender: false }, t0 + 0.4);
        // předchozí scéna se mírně vzdálí a ztmavne
        const p = geo[i - 1];
        tl2.fromTo(p.plate, { filter: 'brightness(1)' }, { filter: 'brightness(0.6)', duration: 0.5, immediateRender: false }, t0 - 0.2);
      }
    });
    // konec: scéna zmizí a vrátí se plovoucí hodinky
    const last = geo[N - 1];
    tl2.to(last.el, { opacity: 0, duration: 0.3, ease: 'none' }, N - 0.45);
    tl2.fromTo(intro, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none', immediateRender: false }, N - 0.45);
  }
  build();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); ScrollTrigger.refresh(); }, 250); });
}

if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
// Pojistka: kdyby se knihovny vůbec nenačetly
setTimeout(() => { if (!window.gsap) document.documentElement.classList.add('noanim'); }, 6000);
