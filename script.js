// Leafquill: a fictional Ceylon tea and spice counter, a Compass Digital portfolio concept.
// Contacts are Compass Digital's own (compassdigital.space); nothing is sold, paid or confirmed here.

const CONFIG = {
  brand: 'Leafquill',
  whatsapp: '94763651998',
  whatsappDisplay: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  phone: '+94 76 365 1998',
  address: 'Colombo, Sri Lanka',
};

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = matchMedia('(max-width: 767px)').matches;
const STOPS = ['Chest', 'Estate', 'Plucking', 'Spices', 'Packing', 'Gift', 'Photos', 'Order'];
const STORY_UNITS = 7;
const DATE_FMT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- contacts ---------- */
function fillContacts() {
  $$('[data-contact]').forEach((el) => {
    const key = el.dataset.contact;
    const value = CONFIG[key];
    if (!value) {
      el.textContent = 'to be added';
      el.classList.add('is-missing');
      return;
    }
    if (key === 'whatsapp') {
      el.href = `https://wa.me/${CONFIG.whatsapp}`;
      el.textContent = `WhatsApp ${CONFIG.whatsappDisplay}`;
    } else if (key === 'email') {
      el.href = `mailto:${CONFIG.email}`;
      el.textContent = CONFIG.email;
    } else if (key === 'phone') {
      el.href = `tel:${CONFIG.phone.replace(/\s/g, '')}`;
      el.textContent = CONFIG.phone;
    } else {
      el.textContent = value;
    }
  });
}

/* ---------- compass dial navigation ---------- */
let story = null; // set when the 3D story runs: { trigger }

function stopTarget(i) {
  if (story && i <= 5) {
    const st = story.trigger;
    const units = i === 0 ? 0 : i + 0.45; // land beside the chest, photo behind it
    return st.start + (units / STORY_UNITS) * (st.end - st.start);
  }
  if (i === 0) return 0;
  const ids = ['top', 'estate', 'plucking', 'spices', 'packing', 'gift', 'photos', 'order'];
  const el = document.getElementById(ids[i]);
  return el ? el.getBoundingClientRect().top + scrollY - 8 : 0;
}

function currentStop() {
  if (story) {
    const st = story.trigger;
    if (scrollY < st.end - 2) {
      const T = ((scrollY - st.start) / Math.max(1, st.end - st.start)) * STORY_UNITS;
      return Math.max(0, Math.min(5, Math.floor(T)));
    }
  }
  const order = $('#order');
  const photos = $('#photos');
  if (order && order.getBoundingClientRect().top < innerHeight * 0.5) return 7;
  if (photos && photos.getBoundingClientRect().top < innerHeight * 0.5) return 6;
  if (story) return 5;
  let idx = 0;
  ['top', 'estate', 'plucking', 'spices', 'packing', 'gift'].forEach((id, k) => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top < innerHeight * 0.5) idx = k;
  });
  return idx;
}

function setupDial() {
  const dial = $('.dial');
  if (!dial) return;
  const face = $('.dial-face', dial);
  const now = $('.dial-now', dial);
  const count = $('.dial-count', dial);
  const arc = $('.dial-progress', dial);
  const needle = $('.dial-needle', dial);
  const links = $$('.dial-stops a', dial);
  const circumference = 2 * Math.PI * 50;
  arc.style.strokeDasharray = `${circumference}`;
  let last = -1;

  const close = () => {
    dial.classList.remove('is-open');
    face.setAttribute('aria-expanded', 'false');
  };
  face.addEventListener('click', () => {
    const open = !dial.classList.contains('is-open');
    dial.classList.toggle('is-open', open);
    face.setAttribute('aria-expanded', String(open));
    if (open) links[Math.max(0, last)].focus();
  });
  dial.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close();
      face.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!dial.contains(e.target)) close();
  });
  // every in-page link to a stop (dial, hero, outro) lands on the matching point of the story
  const hrefs = links.map((a) => a.getAttribute('href'));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const i = hrefs.indexOf(a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault();
    close();
    scrollTo({ top: stopTarget(i), behavior: REDUCE ? 'auto' : 'smooth' });
    history.replaceState(null, '', hrefs[i]);
  });

  let openedAt = 0;
  face.addEventListener('click', () => (openedAt = scrollY));
  const tick = () => {
    if (dial.classList.contains('is-open') && Math.abs(scrollY - openedAt) > 120) close();
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    arc.style.strokeDashoffset = `${circumference * (1 - p)}`;
    const i = currentStop();
    if (i !== last) {
      last = i;
      now.textContent = STOPS[i];
      count.textContent = `${i + 1} of ${STOPS.length}`;
      needle.style.transform = `rotate(${i * 45}deg)`;
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    }
  };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  tick();
}

/* ---------- sentence order note -> packing slip ---------- */
function slipNumber(date) {
  const d = date || new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `LQ-${String(d.getFullYear()).slice(2)}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}`;
}

function setupForm() {
  const form = $('#note-form');
  if (!form) return;
  const slip = $('#slip');
  const dateInput = form.elements.date;
  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  dateInput.min = iso(today);

  // inline blanks grow with their text
  const fit = (el) => {
    if (el.tagName === 'SELECT') {
      const text = el.options[el.selectedIndex]?.text || '';
      el.style.width = `calc(${Math.max(4, text.length)}ch + 2.2em)`;
    } else if (el.type !== 'date') {
      const len = Math.max((el.value || el.placeholder || '').length, 6);
      el.style.width = `calc(${len}ch + 1em)`;
    }
  };
  $$('.blank select, .blank input', form).forEach((el) => {
    fit(el);
    el.addEventListener('input', () => {
      fit(el);
      clearError(el);
    });
    el.addEventListener('change', () => fit(el));
  });

  function setError(el, msg) {
    const id = `${el.name}-error`;
    let out = document.getElementById(id);
    if (!out) return;
    out.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', id);
  }
  function clearError(el) {
    const out = document.getElementById(`${el.name}-error`);
    if (out) out.textContent = '';
    el.removeAttribute('aria-invalid');
  }

  const text = (el) => (el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value.trim());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    const errors = [];
    if (!f.name.value.trim()) errors.push([f.name, 'Add the name we should write the slip to']);
    const phone = f.phone.value.replace(/[^\d+]/g, '');
    if (phone.replace(/\D/g, '').length < 9) errors.push([f.phone, 'Add a phone number with at least 9 digits']);
    if (f.date.value && f.date.value < iso(today)) errors.push([f.date, 'Pick today or a later day']);
    $$('input, select', form).forEach(clearError);
    errors.forEach(([el, msg]) => setError(el, msg));
    const status = $('#note-status');
    if (errors.length) {
      const count = ['One blank needs', 'Two blanks need', 'Three blanks need'][errors.length - 1];
      status.textContent = `${count} a look before the slip can be filled.`;
      errors[0][0].focus();
      return;
    }
    status.textContent = 'Packing slip filled in. Send it on WhatsApp or by email below.';

    const when = f.date.value ? DATE_FMT.format(new Date(`${f.date.value}T12:00:00`)) : 'Any day that suits';
    const lines = [
      ['Tea', text(f.tea)],
      ['Weight', text(f.weight)],
      ['With', text(f.spice)],
      ['Packed as', text(f.packing)],
      ['Needed by', when],
      ['Card reads', f.card.value.trim() || 'No card'],
      ['From', f.name.value.trim()],
      ['Phone', f.phone.value.trim()],
    ];
    const no = slipNumber(new Date());
    $('#slip-no').textContent = no;
    $('#slip-date').textContent = DATE_FMT.format(today);
    const list = $('#slip-lines');
    list.replaceChildren(
      ...lines.map(([k, v]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        row.append(dt, dd);
        return row;
      })
    );
    const message = [
      `Leafquill order note (Compass Digital concept), slip ${no}`,
      ...lines.map(([k, v]) => `${k}: ${v}`),
      'Please reply with the price and delivery. Nothing has been paid.',
    ].join('\n');
    $('#send-wa').href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
    $('#send-mail').href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Leafquill order note ${no}`)}&body=${encodeURIComponent(message)}`;

    form.classList.add('is-sent');
    slip.hidden = false;
    requestAnimationFrame(() => slip.classList.add('is-printed'));
    $('#slip-title').focus();
  });

  $('#slip-edit').addEventListener('click', () => {
    slip.classList.remove('is-printed');
    slip.hidden = true;
    form.classList.remove('is-sent');
    $('#note-status').textContent = 'Your note is open again.';
    form.elements.weight.focus();
  });
}

/* ---------- tasting-tray gallery ---------- */
function setupGallery() {
  const cards = $$('.tray-card');
  const dlg = $('#viewer');
  if (!cards.length || !dlg) return;
  const img = $('#viewer-img');
  const credit = $('#viewer-credit');
  let at = 0;
  const show = (i) => {
    at = (i + cards.length) % cards.length;
    const src = $('img', cards[at]);
    img.src = src.dataset.large || src.src;
    img.alt = src.alt;
    credit.textContent = cards[at].dataset.credit || '';
  };
  cards.forEach((c, i) =>
    c.addEventListener('click', () => {
      show(i);
      dlg.showModal();
    })
  );
  $('#viewer-prev').addEventListener('click', () => show(at - 1));
  $('#viewer-next').addEventListener('click', () => show(at + 1));
  $('#viewer-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
}

function setupTrayMotion() {
  if (REDUCE || !window.gsap || !window.ScrollTrigger) return;
  const plane = $('.tray-plane');
  if (!plane) return;
  gsap.fromTo(
    plane,
    { rotationX: 56, z: -120, scale: 0.92 },
    {
      rotationX: 6,
      z: 0,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#photos', start: 'top 85%', end: 'center 55%', scrub: 0.6 },
    }
  );
  gsap.from('.tray-card', {
    z: (i) => 90 + (i % 3) * 40,
    rotationZ: (i) => (i % 2 ? 7 : -6),
    ease: 'none',
    stagger: 0.05,
    scrollTrigger: { trigger: '#photos', start: 'top 80%', end: 'center 60%', scrub: 0.6 },
  });
}

/* ---------- 3D story: orbit round the chest ---------- */
function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

async function setupStory3D() {
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 && SMALL;
  if (REDUCE || lowPower || !webglOK() || !window.gsap || !window.ScrollTrigger) return false;

  const THREE = await import('three');
  const { createWorld } = await import('./world.js');
  const { storyState, STORY_LENGTH } = await import('./path.js');

  const canvas = $('#scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !SMALL, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !SMALL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const world = createWorld(THREE, {
    mobile: SMALL,
    makeCanvas: (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  world.scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  world.scene.environmentIntensity = 0.55;

  // photographs: the same files the chapters show, loaded as textures
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  $$('.chapter[data-panel] .ch-photo img').forEach((img) => {
    const i = Number(img.closest('.chapter').dataset.panel);
    loader.load(img.dataset.texture || img.currentSrc || img.src, (tex) => {
      world.setPhoto(i, tex);
      requestRender();
    });
  });
  const leafSrc = $('#packing .ch-photo img');
  if (leafSrc) loader.load(leafSrc.dataset.texture || leafSrc.src, (tex) => {
    world.setLeaf(tex.clone());
    requestRender();
  });

  document.documentElement.classList.add('has-3d');
  const stageEl = $('.stage');
  const chapters = $$('.story .chapter');

  let target = 0; // story time from scroll
  let shown = 0; // eased story time
  let yaw = 0;
  let yawVel = 0;
  let dragging = false;
  let lastX = 0;
  let tilt = 0;
  let tiltTo = 0;
  let visible = true;
  let raf = 0;
  let active = -1;

  const size = () => {
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    renderer.setSize(w, h, false);
    world.resize(w, h);
  };
  size();
  addEventListener('resize', () => {
    size();
    requestRender();
  });

  const setChapter = (k) => {
    if (k === active) return;
    active = k;
    chapters.forEach((c, i) => {
      c.classList.toggle('is-active', i === k);
      c.setAttribute('aria-hidden', i === k ? 'false' : 'true');
      c.inert = i !== k;
    });
  };

  const frame = (now) => {
    raf = 0;
    const t = now / 1000;
    shown += (target - shown) * 0.1;
    if (Math.abs(target - shown) < 0.0005) shown = target;
    if (!dragging) {
      yaw += yawVel;
      yawVel *= 0.92;
      yaw *= 0.985; // settle back to the stencil side
    }
    tilt += (tiltTo - tilt) * 0.08;
    const state = storyState(shown);
    world.update(state, { time: t, yaw, tilt });
    renderer.render(world.scene, world.camera);
    setChapter(state.chapter);
    const moving = Math.abs(target - shown) > 0.0005 || Math.abs(yawVel) > 0.0004 || Math.abs(yaw) > 0.001 || state.quills > 0.001 || Math.abs(tilt - tiltTo) > 0.001;
    if (visible && moving) requestRender();
  };
  function requestRender() {
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) requestRender();
  }).observe(stageEl);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible) requestRender();
  });

  // drag to turn the chest; pointer height tilts the view a little
  stageEl.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    stageEl.setPointerCapture(e.pointerId);
    stageEl.classList.add('is-dragging');
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yaw += dx * 0.008;
      yawVel = dx * 0.0016;
    } else if (e.pointerType === 'mouse') {
      tiltTo = ((e.clientY / innerHeight) - 0.5) * -0.35;
    }
    requestRender();
  });
  const endDrag = () => {
    dragging = false;
    stageEl.classList.remove('is-dragging');
    requestRender();
  };
  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);

  gsap.registerPlugin(ScrollTrigger);
  const trigger = ScrollTrigger.create({
    trigger: '#story',
    start: 'top top',
    end: () => `+=${innerHeight * (SMALL ? 5.5 : 7)}`,
    pin: '.story-pin',
    pinSpacing: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      target = self.progress * STORY_LENGTH;
      requestRender();
    },
  });
  story = { trigger };
  target = trigger.progress * STORY_LENGTH;
  shown = target;
  setChapter(storyState(shown).chapter);
  requestRender();
  return true;
}

/* ---------- start (last, after every const above) ---------- */
async function startLeafquill() {
  fillContacts();
  setupForm();
  setupGallery();
  try {
    await setupStory3D();
  } catch (err) {
    console.error('Leafquill 3D story could not start; showing the still chapters.', err);
    document.documentElement.classList.remove('has-3d');
  }
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    setupTrayMotion();
    ScrollTrigger.refresh();
  }
  setupDial();
  document.documentElement.classList.add('is-ready');
}

startLeafquill();
