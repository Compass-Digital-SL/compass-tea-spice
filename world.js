// Leafquill 3D world: a tea chest on a round packing table, cinnamon quills, and five
// curved photographs standing in a ring. Built from primitives and canvas textures.
// THREE and a canvas factory are passed in, so Node tests can build it without a browser.

import { PANEL_COUNT, PANEL_RADIUS, PANEL_Y, PANEL_HEIGHT, PANEL_ARC, panelAngle } from './path.js';

const GROUND = 0xf3f1e8;
const CHEST_W = 2.0;
const CHEST_H = 1.15;
const CHEST_D = 1.4;
const WALL = 0.06;

function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Pale tea-chest plywood with darker plank joins and grain.
function drawWood(ctx, w, h, { base, dark, seed, planks, stencil }) {
  const r = rand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 160; i++) {
    const y = r() * h;
    ctx.strokeStyle = r() > 0.5 ? dark : '#f7e3c6';
    ctx.lineWidth = 0.6 + r() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / (40 + r() * 60) + i) * (2 + r() * 5));
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  for (let p = 1; p < planks; p++) {
    const y = (h / planks) * p;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (stencil) {
    ctx.fillStyle = 'rgba(38, 54, 40, 0.82)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(h * 0.17)}px Georgia, serif`;
    ctx.fillText('LEAFQUILL', w / 2, h * 0.36);
    ctx.font = `500 ${Math.round(h * 0.075)}px "Courier New", monospace`;
    ctx.fillText('CEYLON TEA & SPICE  ·  PACKED TO ORDER', w / 2, h * 0.56);
    ctx.fillStyle = 'rgba(140, 70, 40, 0.8)';
    ctx.fillText('CHEST No. 1  ·  CONCEPT SAMPLE', w / 2, h * 0.7);
  }
}

function canvasTexture(THREE, makeCanvas, w, h, paint) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A rolled cinnamon quill: a thin spiral band, extruded.
function quillGeometry(THREE, length, seed) {
  const r = rand(seed);
  const turns = 1.7 + r() * 0.4;
  const outer = [];
  const inner = [];
  const steps = 60;
  for (let k = 0; k <= steps; k++) {
    const a = (k / steps) * turns * Math.PI * 2;
    const rad = 0.035 + (k / steps) * 0.05;
    outer.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad));
    inner.push(new THREE.Vector2(Math.cos(a) * (rad - 0.009), Math.sin(a) * (rad - 0.009)));
  }
  const shape = new THREE.Shape([...outer, ...inner.reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -length / 2);
  return geo;
}

export function createWorld(THREE, { makeCanvas, mobile = false } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GROUND);
  scene.fog = new THREE.Fog(GROUND, 12, 30);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 80);

  // light: soft sky from above, warm window light from one side
  scene.add(new THREE.HemisphereLight(0xf8f6ec, 0x5d5140, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  sun.position.set(3.5, 7, 4.5);
  sun.castShadow = !mobile;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -3;
  sun.shadow.camera.right = 3;
  sun.shadow.camera.top = 3;
  sun.shadow.camera.bottom = -3;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // floor and packing table
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(40, 48),
    new THREE.MeshStandardMaterial({ color: 0xe4e2d3, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  scene.add(floor);

  const tableTex = canvasTexture(THREE, makeCanvas, 1024, 1024, (ctx, w, h) =>
    drawWood(ctx, w, h, { base: '#6f4a32', dark: '#3b2416', seed: 7, planks: 6 })
  );
  const tableMat = new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.55, metalness: 0 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 72), tableMat);
  table.position.y = -0.06;
  table.receiveShadow = true;
  scene.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 1.9, 32), tableMat);
  leg.position.y = -1.07;
  scene.add(leg);

  // the chest
  const chest = new THREE.Group();
  scene.add(chest);
  const sideTex = canvasTexture(THREE, makeCanvas, 1024, 512, (ctx, w, h) =>
    drawWood(ctx, w, h, { base: '#c39a6b', dark: '#7a5534', seed: 3, planks: 3 })
  );
  const frontTex = canvasTexture(THREE, makeCanvas, 1024, 512, (ctx, w, h) =>
    drawWood(ctx, w, h, { base: '#c39a6b', dark: '#7a5534', seed: 5, planks: 3, stencil: true })
  );
  const wood = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.78 });
  const woodFront = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.78 });
  const foil = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, metalness: 0.9, roughness: 0.32 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8d8f86, metalness: 0.85, roughness: 0.38 });

  const wallBox = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    chest.add(m);
    return m;
  };
  // walls: front and back carry the stencil (front faces +z)
  wallBox(CHEST_W, CHEST_H, WALL, 0, CHEST_H / 2, CHEST_D / 2 - WALL / 2, [wood, wood, wood, wood, woodFront, wood]);
  wallBox(CHEST_W, CHEST_H, WALL, 0, CHEST_H / 2, -CHEST_D / 2 + WALL / 2, [wood, wood, wood, wood, wood, woodFront]);
  wallBox(WALL, CHEST_H, CHEST_D - WALL * 2, CHEST_W / 2 - WALL / 2, CHEST_H / 2, 0, wood);
  wallBox(WALL, CHEST_H, CHEST_D - WALL * 2, -CHEST_W / 2 + WALL / 2, CHEST_H / 2, 0, wood);
  wallBox(CHEST_W, WALL, CHEST_D, 0, WALL / 2, 0, wood);
  // foil lining just inside the walls
  const lining = new THREE.Mesh(
    new THREE.BoxGeometry(CHEST_W - WALL * 2 - 0.01, CHEST_H - WALL, CHEST_D - WALL * 2 - 0.01),
    new THREE.MeshStandardMaterial({ color: 0xd9d6cc, metalness: 0.9, roughness: 0.32, side: THREE.BackSide })
  );
  lining.position.y = CHEST_H / 2 + WALL / 2;
  chest.add(lining);
  // the tea inside: a photograph of black leaf laid as the surface (set later)
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.95 });
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(CHEST_W - WALL * 2 - 0.02, CHEST_D - WALL * 2 - 0.02), leafMat);
  leaf.rotation.x = -Math.PI / 2;
  leaf.position.y = CHEST_H - 0.16;
  chest.add(leaf);
  // metal corners and two straps
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, CHEST_H + 0.02, 0.1), metal);
      c.position.set(sx * (CHEST_W / 2 - 0.035), CHEST_H / 2, sz * (CHEST_D / 2 - 0.035));
      c.castShadow = true;
      chest.add(c);
    }
  }
  for (const y of [0.26, 0.86]) {
    const strapX = new THREE.Mesh(new THREE.BoxGeometry(CHEST_W + 0.02, 0.07, CHEST_D + 0.02), metal);
    strapX.position.y = y;
    chest.add(strapX);
  }

  // lid, hinged along the back top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, CHEST_H, -CHEST_D / 2);
  chest.add(lidPivot);
  const topTex = canvasTexture(THREE, makeCanvas, 1024, 768, (ctx, w, h) =>
    drawWood(ctx, w, h, { base: '#c8a073', dark: '#7a5534', seed: 11, planks: 4 })
  );
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(CHEST_W + 0.04, 0.08, CHEST_D + 0.04),
    [wood, wood, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.75 }), foil, wood, wood]
  );
  lid.position.set(0, 0.04, CHEST_D / 2 + 0.02);
  lid.castShadow = true;
  lidPivot.add(lid);

  // gift ribbon: two bands and a bow that grow out of the chest
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x8a3b26, roughness: 0.55 });
  const ribbon = new THREE.Group();
  ribbon.position.y = CHEST_H / 2;
  chest.add(ribbon);
  const bandA = new THREE.Mesh(new THREE.BoxGeometry(CHEST_W + 0.07, CHEST_H + 0.2, 0.18), ribbonMat);
  const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.18, CHEST_H + 0.2, CHEST_D + 0.07), ribbonMat);
  ribbon.add(bandA, bandB);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 12, 32), ribbonMat);
    loop.position.set(side * 0.17, CHEST_H / 2 + 0.2, 0);
    loop.rotation.set(Math.PI / 2.4, 0, side * 0.5);
    ribbon.add(loop);
  }
  ribbon.visible = false;

  // cinnamon quills resting on the table, in front of the chest
  const quillMat = new THREE.MeshStandardMaterial({ color: 0x9c5b32, roughness: 0.82, side: THREE.DoubleSide });
  const quills = new THREE.Group();
  quills.position.set(0.55, 0.09, 1.25);
  scene.add(quills);
  const quillRest = [];
  for (let q = 0; q < 3; q++) {
    const m = new THREE.Mesh(quillGeometry(THREE, 0.95 - q * 0.08, 20 + q), quillMat);
    m.position.set(q * 0.17 - 0.17, q === 1 ? 0.08 : 0, q * 0.05);
    m.rotation.set(0, Math.PI / 2 + (q - 1) * 0.18, q * 1.3);
    m.castShadow = true;
    quills.add(m);
    quillRest.push({ m, y: m.position.y, rz: m.rotation.z });
  }

  // five curved photographs in a ring, each with a paper margin behind it
  const panels = [];
  const paper = new THREE.MeshBasicMaterial({ color: 0xfbfaf4, side: THREE.BackSide });
  for (let i = 0; i < PANEL_COUNT; i++) {
    const a = panelAngle(i);
    const mat = new THREE.MeshBasicMaterial({ color: 0xcfd6c4, side: THREE.BackSide });
    const photo = new THREE.Mesh(
      new THREE.CylinderGeometry(PANEL_RADIUS, PANEL_RADIUS, PANEL_HEIGHT, 48, 1, true, a - PANEL_ARC / 2, PANEL_ARC),
      mat
    );
    photo.position.y = PANEL_Y;
    scene.add(photo);
    const margin = new THREE.Mesh(
      new THREE.CylinderGeometry(PANEL_RADIUS + 0.04, PANEL_RADIUS + 0.04, PANEL_HEIGHT + 0.36, 48, 1, true, a - PANEL_ARC / 2 - 0.03, PANEL_ARC + 0.06),
      paper
    );
    margin.position.y = PANEL_Y;
    scene.add(margin);
    panels.push({ photo, mat });
  }

  const panelAspect = (PANEL_RADIUS * PANEL_ARC) / PANEL_HEIGHT;

  // Crop a photo to cover a panel, mirrored so it reads the right way round from inside the ring.
  function setPhoto(i, tex) {
    const img = tex.image;
    const aspect = img && img.width && img.height ? img.width / img.height : 1.5;
    let cw = 1;
    let ch = 1;
    if (aspect > panelAspect) cw = panelAspect / aspect;
    else ch = aspect / panelAspect;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.repeat.set(-cw, ch);
    tex.offset.set((1 - cw) / 2 + cw, (1 - ch) / 2);
    const p = panels[i];
    p.mat.map = tex;
    p.mat.color.set(0xffffff);
    p.mat.needsUpdate = true;
  }

  function setLeaf(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    leafMat.map = tex;
    leafMat.color.set(0xffffff);
    leafMat.needsUpdate = true;
  }

  // Apply story state (from path.js storyState) plus pointer input.
  function update(state, { time = 0, yaw = 0, tilt = 0 } = {}) {
    camera.position.set(state.pos[0], state.pos[1], state.pos[2]);
    camera.lookAt(state.target[0], state.target[1] + tilt, state.target[2]);
    if (Math.abs(camera.fov - state.fov) > 0.01) {
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }
    chest.rotation.y = yaw;
    lidPivot.rotation.x = -state.lid;
    ribbon.visible = state.ribbon > 0.01;
    ribbon.scale.setScalar(0.86 + 0.14 * state.ribbon);
    const q = state.quills;
    quills.position.y = 0.09 + q * 1.15;
    quills.rotation.y = q * (0.6 + time * 0.25);
    quillRest.forEach(({ m, y, rz }, k) => {
      m.position.y = y + q * (k - 1) * 0.22 + q * Math.sin(time * 1.3 + k) * 0.04;
      m.rotation.z = rz + q * time * (0.3 + k * 0.1);
    });
  }

  function resize(w, h) {
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  return { scene, camera, chest, panels, sun, setPhoto, setLeaf, update, resize };
}
