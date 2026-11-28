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
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.2 });
function startReveals() { document.querySelectorAll('.reveal, .split').forEach((el) => io.observe(el)); }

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

/* ---------- Video v úvodu (při omezení pohybu zůstane jen fotka) ---------- */
(() => {
  const v = document.getElementById('hero-video');
  if (!v || reduceMotion) return;
  v.playbackRate = 0.8;
  const play = () => v.play().catch(() => {});
  play();
  v.addEventListener('canplay', play, { once: true });
})();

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

// Barvy lunety (filtr na vrstvě lunety)
const bezelFilters = {
  green: 'none',
  black: 'saturate(0) brightness(.62) contrast(1.15)',
  blue: 'hue-rotate(78deg) saturate(1.25) brightness(.95)',
  red: 'hue-rotate(-152deg) saturate(1.1) brightness(.8)',
};
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    P.bezel.querySelector('img').style.filter = bezelFilters[btn.dataset.bezel];
    if (window.gsap && !reduceMotion) {
      gsap.fromTo(P.bezel, { rotation: 0 }, { rotation: -30, duration: 0.5, ease: 'power2.out', yoyo: true, repeat: 1, transformOrigin: '44.3% 48.7%' });
    }
  });
});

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
  const KEYS = {
    hero: { ...base, scale: S(0.92, 0.9), rotation: -8, xPercent: 5.7 + S(22, 0) },
    manifest: { ...base, scale: S(0.78, 0.7), rotation: 6, rotationY: -16, xPercent: 5.7 + S(-22, 0) },
    bezel: { ...base, ...focus(0.24, 0.36, S(1.55, 1.35)), ...side(-0.17), rotation: 3 },
    dial: { ...base, ...focus(0.48, 0.52, S(1.7, 1.45)), ...side(0.17), rotation: 0 },
    crown: { ...base, ...focus(0.84, 0.49, S(1.85, 1.5)), ...side(0.16), rotation: -4 },
    bracelet: { ...base, ...focus(0.45, 0.8, S(1.5, 1.3)), ...side(-0.17), rotation: 0 },
    wrist: { ...base, scale: S(0.4, 0.4), rotation: 20, opacity: 0, yPercent: 1.3 - 40 },
    explode: { ...base, scale: S(0.64, 0.62), rotationX: 54, rotation: -30, xPercent: 5.7 + S(10, 0), yPercent: 1.3 + S(20, 30) },
    colors: { ...base, scale: S(0.82, 0.72), rotation: -4, xPercent: 5.7 + S(20, 0) },
    specs: { ...base, scale: S(0.74, 0.66), rotation: 10, rotationY: 14, xPercent: 5.7 + S(-20, 0) },
    cta: { ...base, scale: S(0.5, 0.46), yPercent: 1.3 + S(-22, -8), rotation: 0 },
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
    crystal: { z: 530, opacity: 1 },
  };
  if (mobile) Object.values(EXPLODED).forEach((v) => { v.z *= 0.45; });
  const ASSEMBLED = {
    strapTop: { yPercent: 0, z: 0 }, strapBottom: { yPercent: 0, z: 0 }, case: { z: 0 },
    movement: { z: 0, opacity: 0 }, dial: { z: 0 }, ring: { z: 0 }, bezel: { z: 0 },
    crown: { xPercent: 0, z: 0 }, crystal: { z: 0, opacity: 0 },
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
      const t = at(sec);
      // u každé sekce hodinky chvíli stojí (hold), přesun probíhá jen mezi sekcemi
      const hold = key === 'explode' ? 0 : (innerHeight * 0.22) / maxScroll();
      const tStart = Math.max(prevT, t - hold);
      const d = Math.max(0.001, tStart - prevT);
      tl.fromTo(watch, { ...KEYS[prevKey] }, { ...KEYS[key], duration: d, ease: 'sine.inOut', immediateRender: false }, prevT);
      if (key === 'explode') {
        const h = innerHeight;
        const tFull = at(sec, h * 1.0);
        const tHold = at(sec, h * 1.9);
        tl.fromTo('#sweep', { opacity: 1 }, { opacity: 0, duration: (tFull - t) * 0.3, immediateRender: false }, t);
        Object.entries(EXPLODED).forEach(([k, v]) => tl.fromTo(P[k], { ...ASSEMBLED[k] }, { ...v, duration: tFull - t, ease: 'power3.inOut', immediateRender: false }, t));
        tl.fromTo(lab, { v: 0 }, { v: 1, immediateRender: false, duration: (tFull - t) * 0.4, onUpdate: () => { labelsOn = lab.v; } }, t + (tFull - t) * 0.6);
        KEYS.explodeEnd = { ...KEYS.explode, rotation: -20, rotationX: 48 };
        tl.fromTo(watch, { ...KEYS.explode }, { ...KEYS.explodeEnd, duration: tHold - tFull, ease: 'none', immediateRender: false }, tFull);
        tl.fromTo(lab, { v: 1 }, { v: 0, immediateRender: false, duration: (tHold - tFull) * 0.15, onUpdate: () => { labelsOn = lab.v; } }, tHold - (tHold - tFull) * 0.1);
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
    // Video v úvodu se při scrollu pomalu přiblíží a zmizí
    tl.fromTo('#hero-media', { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.15, duration: Math.max(0.01, at(sections[1]) * 0.9), ease: 'none' }, 0);
    tl.fromTo('.bigword', { xPercent: 0 }, { xPercent: -45, duration: 1, ease: 'none' }, 0);
    tl.fromTo('#orbit', { rotation: 0 }, { rotation: 200, duration: at(sections[2]), ease: 'none' }, 0);
    tl.fromTo('#orbit', { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.7, duration: 0.04, immediateRender: false }, Math.max(0, at(sections[2]) - 0.05));
    tl.set('#orbit', {}, 1);
  }
  build();

  // Na ruce: fotky jedou zleva doprava, uvnitř rámečků se pomalu posouvají (parallax)
  const wristSec = document.getElementById('na-ruce');
  const track = document.getElementById('wrist-track');
  const shots = [...track.querySelectorAll('.shot')];
  gsap.to(track, {
    x: () => -(track.scrollWidth - innerWidth),
    ease: 'none',
    scrollTrigger: { trigger: wristSec, start: 'top top', end: 'bottom bottom', scrub: 1.2, invalidateOnRefresh: true },
  });
  shots.forEach((shot, i) => {
    const img = shot.querySelector('img');
    gsap.fromTo(img, { xPercent: 8, scale: 1.12 }, {
      xPercent: -8, scale: 1, ease: 'none',
      scrollTrigger: { trigger: wristSec, start: 'top bottom', end: 'bottom top', scrub: 1.2 },
    });
    gsap.fromTo(shot, { opacity: 0.35, rotation: i % 2 ? 2 : -2 }, {
      opacity: 1, rotation: 0, ease: 'none',
      scrollTrigger: { trigger: wristSec, start: () => 'top+=' + (i / shots.length) * (wristSec.offsetHeight - innerHeight * 1.4) + ' top', end: '+=' + innerHeight * 0.7, scrub: 1 },
    });
  });

  // Plynulé dobíhání: časová osa se k pozici scrollu přibližuje s mírným zpožděním
  const progressEl = document.getElementById('progress');
  const depthBar = document.getElementById('depth-bar');
  const depthVal = document.getElementById('depth-value');
  let target = 0, current = 0;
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
    current += (target - current) * 0.085;
    if (Math.abs(target - current) < 0.00005) current = target;
    tl.progress(current);
    tx += (mx - tx) * 0.06; ty += (my - ty) * 0.06;
    tilt.style.transform = `rotateY(${tx * 7}deg) rotateX(${-ty * 6}deg)`;
    progressEl.style.width = (target * 100).toFixed(2) + '%';
    depthBar.style.transform = `scaleY(${current})`;
    depthVal.textContent = Math.round(current * 300) + ' m';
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

if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
// Pojistka: kdyby se knihovny vůbec nenačetly
setTimeout(() => { if (!window.gsap) document.documentElement.classList.add('noanim'); }, 6000);
