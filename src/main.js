import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { ROOMS, TOUR_STOPS } from './buildingSpec.js';
import { createMaterials } from './materials.js';
import { buildArchitecture } from './architecture.js';
import { buildFurnitureAndSite } from './furnishingsAndSite.js';
import { createMinimap } from './minimap.js';

// =========================================================
// 1. RENDERER, SCENE & CAMERA
// =========================================================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc7dff0);
scene.fog = new THREE.FogExp2(0xc7dff0, 0.0022);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.25, 650);
camera.position.set(...TOUR_STOPS[0].pos);

// =========================================================
// 2. LIGHTING RIG & PRESETS
// =========================================================
const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x4d5e3b, 0.82);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4df, 2.1);
sunLight.position.set(-48, 62, 54);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -75;
sunLight.shadow.camera.right = 75;
sunLight.shadow.camera.top = 75;
sunLight.shadow.camera.bottom = -75;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 220;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Interior architectural fill lights (illuminates Exhibition, Lecture, Lobby, Kitchen, Basement)
const interiorLights = [];
const addInteriorLight = (x, y, z, dist = 36) => {
  const pl = new THREE.PointLight(0xffe6bd, 0.8, dist, 1.4);
  pl.position.set(x, y, z);
  scene.add(pl);
  interiorLights.push(pl);
};
addInteriorLight(11, 14, 16, 40); // Exhibition Hall cathedral ceiling
addInteriorLight(28, 8.5, 4, 24); // Vestibule
addInteriorLight(12, 9.0, 39, 44); // Lecture / Demo Hall
addInteriorLight(28, 8.8, 29, 26); // Lobby
addInteriorLight(30, 8.8, 48, 26); // Catering Kitchen
const basementLightA = new THREE.PointLight(0xfff0d4, 1.8, 65, 1.2);
basementLightA.position.set(16, -2.2, 22);
scene.add(basementLightA);
const basementLightB = new THREE.PointLight(0xfff0d4, 1.6, 65, 1.2);
basementLightB.position.set(22, -2.2, 42);
scene.add(basementLightB);

// =========================================================
// 3. BUILD ARCHITECTURE, FURNITURE & LANDSCAPING
// =========================================================
const mats = createMaterials();
const arch = buildArchitecture(mats);
scene.add(arch.group);

const site = buildFurnitureAndSite(mats);
scene.add(site.furnitureGroup);
scene.add(site.siteGroup);

const LIGHTING_PRESETS = {
  afternoon: {
    sky: 0xc7dff0,
    fogDensity: 0.0022,
    sunPos: [-48, 62, 54],
    sunColor: 0xfff4df,
    sunInt: 2.1,
    hemiInt: 0.82,
    interiorInt: 0.75,
    pathInt: 0,
    bulbEmissive: 0.2,
  },
  morning: {
    sky: 0xd9ecfa,
    fogDensity: 0.0025,
    sunPos: [68, 42, 22],
    sunColor: 0xfff8ed,
    sunInt: 1.9,
    hemiInt: 0.88,
    interiorInt: 0.7,
    pathInt: 0,
    bulbEmissive: 0.2,
  },
  golden: {
    sky: 0xf2bf8c,
    fogDensity: 0.003,
    sunPos: [-78, 20, 44],
    sunColor: 0xffb36b,
    sunInt: 2.35,
    hemiInt: 0.62,
    interiorInt: 1.35,
    pathInt: 0.9,
    bulbEmissive: 0.8,
  },
  evening: {
    sky: 0x1a2639,
    fogDensity: 0.0038,
    sunPos: [-40, 35, -30],
    sunColor: 0x6f8ec9,
    sunInt: 0.45,
    hemiInt: 0.34,
    interiorInt: 2.5,
    pathInt: 2.4,
    bulbEmissive: 1.6,
  },
};

function applyLighting(presetKey) {
  const p = LIGHTING_PRESETS[presetKey] || LIGHTING_PRESETS.afternoon;
  scene.background.setHex(p.sky);
  scene.fog.color.setHex(p.sky);
  scene.fog.density = p.fogDensity;
  sunLight.position.set(...p.sunPos);
  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunInt;
  hemiLight.intensity = p.hemiInt;
  for (const il of interiorLights) il.intensity = p.interiorInt;
  for (const pl of site.pathLights) pl.intensity = p.pathInt;
  site.bulbMat.emissiveIntensity = p.bulbEmissive;
}
applyLighting('afternoon');

// =========================================================
// 4. CONTROLS & NAVIGATION MODES (tour | walk | orbit)
// =========================================================
const isTouchDevice =
  window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle('is-touch', isTouchDevice);

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.07;
orbitControls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};
orbitControls.target.set(...TOUR_STOPS[0].target);
orbitControls.enabled = false;

const pointerLock = new PointerLockControls(camera, renderer.domElement);

let currentMode = 'tour'; // 'tour' | 'walk' | 'orbit'
let activeStopIdx = 0;
let autoFly = false;
let autoFlyTimer = 0;

// Smooth camera tween state for Guided Tour
const camTween = {
  active: false,
  t: 0,
  duration: 1.5,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
};
const currentLookTarget = new THREE.Vector3(...TOUR_STOPS[0].target);
camera.lookAt(currentLookTarget);

// Walk/Fly state + desktop mouse-drag look + multi-touch look
const keys = new Set();
let isDraggingLook = false;
let lastMouse = { x: 0, y: 0 };
let lookTouchId = null;
let lastLookTouch = { x: 0, y: 0 };
const euler = new THREE.Euler(0, 0, 0, 'YXZ');

// Virtual joystick & elevation rocker state
const stickVec = { x: 0, y: 0 };
let stickTouchId = null;
let stickPointerId = null;
let elevDir = 0;

renderer.domElement.addEventListener('click', () => {
  if (currentMode === 'walk' && !isTouchDevice && !pointerLock.isLocked) {
    try {
      const req = renderer.domElement.requestPointerLock?.();
      if (req && typeof req.catch === 'function') req.catch(() => {});
    } catch {
      // Drag-to-look fallback remains active when Pointer Lock is unavailable
    }
  }
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  if (currentMode === 'walk' && !pointerLock.isLocked) {
    isDraggingLook = true;
    lastMouse = { x: e.clientX, y: e.clientY };
  }
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') return;
  isDraggingLook = false;
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  if (currentMode === 'walk' && isDraggingLook && !pointerLock.isLocked) {
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    lastMouse = { x: e.clientX, y: e.clientY };
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= dx * 0.003;
    euler.x = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, euler.x - dy * 0.003));
    camera.quaternion.setFromEuler(euler);
  }
});

// Touch look & seamless Tour -> Orbit transition on canvas
renderer.domElement.addEventListener(
  'touchstart',
  (e) => {
    if (currentMode === 'tour') {
      // Let touch users immediately orbit/pinch/pan without needing HUD buttons
      setMode('orbit');
      return;
    }
    if (currentMode === 'walk' && lookTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastLookTouch = { x: t.clientX, y: t.clientY };
    }
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  (e) => {
    if (currentMode === 'walk' && lookTouchId !== null) {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          const dx = t.clientX - lastLookTouch.x;
          const dy = t.clientY - lastLookTouch.y;
          lastLookTouch = { x: t.clientX, y: t.clientY };
          euler.setFromQuaternion(camera.quaternion);
          euler.y -= dx * 0.0045;
          euler.x = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, euler.x - dy * 0.0045));
          camera.quaternion.setFromEuler(euler);
          break;
        }
      }
    }
  },
  { passive: true }
);

const clearLookTouch = (e) => {
  if (lookTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      lookTouchId = null;
      break;
    }
  }
};
window.addEventListener('touchend', clearLookTouch, { passive: true });
window.addEventListener('touchcancel', clearLookTouch, { passive: true });

// =========================================================
// 5. FLOATING 3D ROOM LABELS
// =========================================================
let showLabels = true;
const labelElements = ROOMS.map((room) => {
  const el = document.createElement('div');
  el.className = 'room-label';
  el.innerHTML = `${room.name}<small>${room.dim}</small>`;
  document.body.appendChild(el);
  return { room, el, vec: new THREE.Vector3(room.cx, room.cy, room.cz) };
});

function updateRoomLabels() {
  if (!showLabels) {
    for (const item of labelElements) item.el.style.display = 'none';
    return;
  }

  // Project and sort nearest-first so we can declutter overlapping labels
  const candidates = [];
  for (const item of labelElements) {
    const proj = item.vec.clone().project(camera);
    const dist = camera.position.distanceTo(item.vec);
    if (proj.z > 1 || dist > 115 || dist < 4.5) {
      item.el.style.display = 'none';
      continue;
    }
    const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
    if (sx < 60 || sx > window.innerWidth - 60 || sy < 70 || sy > window.innerHeight - 95) {
      item.el.style.display = 'none';
      continue;
    }
    candidates.push({ item, dist, sx, sy });
  }
  candidates.sort((a, b) => a.dist - b.dist);

  const placed = [];
  const boxW = 176;
  const boxH = 44;
  for (const c of candidates) {
    const overlaps = placed.some(
      (p) => Math.abs(p.sx - c.sx) < boxW && Math.abs(p.sy - c.sy) < boxH
    );
    if (overlaps) {
      c.item.el.style.display = 'none';
      continue;
    }
    placed.push(c);
    c.item.el.style.display = 'block';
    c.item.el.style.left = `${c.sx}px`;
    c.item.el.style.top = `${c.sy}px`;
  }
}

// =========================================================
// 6. UI WIRING & TOUR CONTROLS
// =========================================================
const stopCounterEl = document.getElementById('stop-counter');
const stopTitleEl = document.getElementById('stop-title');
const stopDescEl = document.getElementById('stop-desc');
const stopChipsEl = document.getElementById('stop-chips');
const walkHintEl = document.getElementById('walk-hint');
const orbitHintEl = document.getElementById('orbit-hint');
const playBtn = document.getElementById('btn-play-tour');
const elevReadout = document.getElementById('elev-readout');
const minimapPanel = document.getElementById('minimap-panel');
const renderMinimap = createMinimap(document.getElementById('minimap-canvas'));

const stopChipBtns = TOUR_STOPS.map((stop, idx) => {
  const btn = document.createElement('button');
  btn.className = 'stop-chip' + (idx === 0 ? ' active' : '');
  btn.textContent = `${idx + 1}. ${stop.title}`;
  btn.addEventListener('click', () => {
    setMode('tour');
    goToStop(idx);
  });
  stopChipsEl.appendChild(btn);
  return btn;
});

function goToStop(idx, duration = 1.4) {
  activeStopIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length;
  const stop = TOUR_STOPS[activeStopIdx];

  stopCounterEl.textContent = `Stop ${activeStopIdx + 1} / ${TOUR_STOPS.length}`;
  stopTitleEl.textContent = stop.title;
  stopDescEl.textContent = stop.desc;
  stopChipBtns.forEach((b, i) => b.classList.toggle('active', i === activeStopIdx));
  stopChipBtns[activeStopIdx].scrollIntoView({ inline: 'nearest', behavior: 'smooth' });

  camTween.active = true;
  camTween.t = 0;
  camTween.duration = duration;
  camTween.startPos.copy(camera.position);
  camTween.endPos.set(...stop.pos);
  camTween.startTarget.copy(currentLookTarget);
  camTween.endTarget.set(...stop.target);
}

const touchWalkHud = document.getElementById('touch-walk-hud');
const hiddenToolbar = document.getElementById('hidden-toolbar');
const miniModeBtns = document.querySelectorAll('.mini-pill');

function syncTouchHud() {
  touchWalkHud.classList.toggle('hidden', !(currentMode === 'walk' && isTouchDevice));
  miniModeBtns.forEach((b) => {
    b.classList.toggle('active', b.dataset.miniMode === currentMode);
  });
}

function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  walkHintEl.classList.toggle('hidden', mode !== 'walk' || isTouchDevice);
  orbitHintEl.classList.toggle('hidden', mode !== 'orbit' || isTouchDevice);
  syncTouchHud();

  if (mode !== 'walk' && pointerLock.isLocked) {
    pointerLock.unlock();
  }
  if (mode !== 'tour') {
    autoFly = false;
    playBtn.textContent = '▶ Auto-Fly';
    camTween.active = false;
  }

  if (mode === 'orbit') {
    orbitControls.enabled = true;
    orbitControls.target.copy(currentLookTarget);
    orbitControls.update();
  } else {
    orbitControls.enabled = false;
  }
}

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

document.getElementById('btn-prev-stop').addEventListener('click', () => {
  setMode('tour');
  goToStop(activeStopIdx - 1);
});
document.getElementById('btn-next-stop').addEventListener('click', () => {
  setMode('tour');
  goToStop(activeStopIdx + 1);
});
playBtn.addEventListener('click', () => {
  if (currentMode !== 'tour') setMode('tour');
  autoFly = !autoFly;
  autoFlyTimer = 0;
  playBtn.textContent = autoFly ? '⏸ Pause Fly' : '▶ Auto-Fly';
  if (autoFly) goToStop(activeStopIdx + 1, 2.2);
});

document.getElementById('select-lighting').addEventListener('change', (e) => {
  applyLighting(e.target.value);
});

const wireToggle = (id, initial, onChange) => {
  let state = initial;
  const btn = document.getElementById(id);
  btn.classList.toggle('active', state);
  btn.addEventListener('click', () => {
    state = !state;
    btn.classList.toggle('active', state);
    onChange(state);
  });
};

wireToggle('btn-toggle-roof', false, (v) => arch.setRoofCutaway(v));
wireToggle('btn-toggle-bifolds', false, (v) => arch.setBifoldsOpen(v));
wireToggle('btn-toggle-labels', true, (v) => {
  showLabels = v;
});
wireToggle('btn-toggle-furniture', true, (v) => site.setFurnitureVisible(v));
wireToggle('btn-toggle-basement', false, (v) => arch.setBasementXRay(v));
wireToggle('btn-toggle-minimap', true, (v) => {
  minimapPanel.classList.toggle('hidden', !v);
});

const showUiBtn = document.getElementById('btn-show-ui');
let uiHidden = false;
function setUiHidden(hidden) {
  uiHidden = hidden;
  document.body.classList.toggle('ui-hidden', hidden);
  hiddenToolbar.classList.toggle('hidden', !hidden);
  syncTouchHud();
}
document.getElementById('btn-hide-ui').addEventListener('click', () => setUiHidden(true));
showUiBtn.addEventListener('click', () => setUiHidden(false));
miniModeBtns.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.miniMode));
});

// Virtual joystick interaction (supports multi-touch + pointer fallback)
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
const maxStickR = 34;

function updateStickFromClient(clientX, clientY) {
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxStickR) {
    dx = (dx / dist) * maxStickR;
    dy = (dy / dist) * maxStickR;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  const nx = dx / maxStickR;
  const ny = dy / maxStickR;
  const mag = Math.hypot(nx, ny);
  if (mag < 0.08) {
    stickVec.x = 0;
    stickVec.y = 0;
  } else {
    stickVec.x = nx;
    stickVec.y = ny;
  }
}

function resetStick() {
  stickTouchId = null;
  stickPointerId = null;
  stickVec.x = 0;
  stickVec.y = 0;
  joystickBase.classList.remove('active');
  joystickKnob.style.transform = 'translate(0px, 0px)';
}

joystickBase.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (stickTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      stickTouchId = t.identifier;
      joystickBase.classList.add('active');
      updateStickFromClient(t.clientX, t.clientY);
    }
  },
  { passive: false }
);

window.addEventListener(
  'touchmove',
  (e) => {
    if (stickTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === stickTouchId) {
        updateStickFromClient(t.clientX, t.clientY);
        break;
      }
    }
  },
  { passive: true }
);

const endStickTouch = (e) => {
  if (stickTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === stickTouchId) {
      resetStick();
      break;
    }
  }
};
window.addEventListener('touchend', endStickTouch, { passive: true });
window.addEventListener('touchcancel', endStickTouch, { passive: true });

// Pointer fallback for mouse/stylus testing of the joystick
joystickBase.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  e.stopPropagation();
  stickPointerId = e.pointerId;
  joystickBase.setPointerCapture(e.pointerId);
  joystickBase.classList.add('active');
  updateStickFromClient(e.clientX, e.clientY);
});
joystickBase.addEventListener('pointermove', (e) => {
  if (e.pointerId === stickPointerId) updateStickFromClient(e.clientX, e.clientY);
});
joystickBase.addEventListener('pointerup', (e) => {
  if (e.pointerId === stickPointerId) resetStick();
});
joystickBase.addEventListener('pointercancel', (e) => {
  if (e.pointerId === stickPointerId) resetStick();
});

// Elevation rocker (▲ / ▼)
const wireElevBtn = (id, dir) => {
  const btn = document.getElementById(id);
  const start = (e) => {
    e.preventDefault();
    e.stopPropagation();
    elevDir = dir;
    btn.classList.add('active');
  };
  const stop = (e) => {
    e.stopPropagation();
    if (elevDir === dir) elevDir = 0;
    btn.classList.remove('active');
  };
  btn.addEventListener('touchstart', start, { passive: false });
  btn.addEventListener('touchend', stop, { passive: true });
  btn.addEventListener('touchcancel', stop, { passive: true });
  btn.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') start(e);
  });
  btn.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') stop(e);
  });
  btn.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') stop(e);
  });
};
wireElevBtn('btn-elev-up', 1);
wireElevBtn('btn-elev-down', -1);

// Start phones cleanly with full HUD collapsed so the 3D scene isn't crowded
if (isTouchDevice && window.innerWidth <= 768) {
  setUiHidden(true);
}

// Settings modal (Classroom wall text override)
const DEFAULT_WALL_TEXT = 'Gen. Marshall Hall';
let currentWallText = DEFAULT_WALL_TEXT;
const settingsModal = document.getElementById('settings-modal');
const settingsForm = document.getElementById('settings-form');
const wallTextInput = document.getElementById('input-wall-text');

function openSettings() {
  wallTextInput.value = currentWallText;
  settingsModal.classList.remove('hidden');
  keys.clear();
  setTimeout(() => {
    wallTextInput.focus();
    wallTextInput.select();
  }, 0);
}

function closeSettings() {
  settingsModal.classList.add('hidden');
}

document.getElementById('btn-open-settings').addEventListener('click', openSettings);
document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
document.getElementById('btn-cancel-settings').addEventListener('click', closeSettings);
document.getElementById('btn-reset-settings').addEventListener('click', () => {
  wallTextInput.value = DEFAULT_WALL_TEXT;
  wallTextInput.focus();
});
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettings();
});
settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextText = wallTextInput.value.trim() || DEFAULT_WALL_TEXT;
  currentWallText = nextText;
  arch.setClassroomWallText(currentWallText);
  closeSettings();
});

// Keyboard shortcuts & movement
window.addEventListener('keydown', (e) => {
  if (!settingsModal.classList.contains('hidden')) {
    if (e.code === 'Escape') closeSettings();
    return;
  }
  keys.add(e.code);
  if (e.code === 'KeyH') {
    setUiHidden(!uiHidden);
  }
  if (currentMode === 'tour') {
    if (e.code === 'ArrowRight') goToStop(activeStopIdx + 1);
    if (e.code === 'ArrowLeft') goToStop(activeStopIdx - 1);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================
// 7. MAIN RENDER LOOP
// =========================================================
const clock = new THREE.Clock();
const tmpDir = new THREE.Vector3();
const tmpRight = new THREE.Vector3();

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.08);

  if (currentMode === 'tour') {
    if (camTween.active) {
      camTween.t += dt / camTween.duration;
      const u = easeInOutCubic(Math.min(1, camTween.t));
      camera.position.lerpVectors(camTween.startPos, camTween.endPos, u);
      currentLookTarget.lerpVectors(camTween.startTarget, camTween.endTarget, u);
      camera.lookAt(currentLookTarget);
      if (camTween.t >= 1) camTween.active = false;
    } else if (autoFly) {
      autoFlyTimer += dt;
      if (autoFlyTimer > 3.0) {
        autoFlyTimer = 0;
        goToStop(activeStopIdx + 1, 2.6);
      }
    }
  } else if (currentMode === 'walk') {
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 26 : 12;
    camera.getWorldDirection(tmpDir);
    tmpRight.crossVectors(tmpDir, camera.up).normalize();

    const move = new THREE.Vector3();
    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(tmpDir);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(tmpDir);
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(tmpRight);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(tmpRight);
    if (keys.has('KeyE') || keys.has('Space')) move.y += 0.7;
    if (keys.has('KeyQ') || keys.has('KeyC')) move.y -= 0.7;

    // Combine analog virtual joystick & elevation rocker
    if (stickVec.y !== 0) move.addScaledVector(tmpDir, -stickVec.y);
    if (stickVec.x !== 0) move.addScaledVector(tmpRight, stickVec.x);
    if (elevDir !== 0) move.y += elevDir * 0.7;

    const mag = move.length();
    if (mag > 0) {
      if (mag > 1) move.divideScalar(mag);
      move.multiplyScalar(speed * dt);
      camera.position.add(move);
      camera.position.y = Math.max(-8.0, Math.min(85, camera.position.y));
    }
    camera.getWorldDirection(tmpDir);
    currentLookTarget.copy(camera.position).addScaledVector(tmpDir, 15);
  } else if (currentMode === 'orbit') {
    orbitControls.update();
    currentLookTarget.copy(orbitControls.target);
  }

  // Update 2D floorplan radar & floating labels
  camera.getWorldDirection(tmpDir);
  renderMinimap(camera.position, tmpDir);
  elevReadout.textContent = `Y: ${camera.position.y.toFixed(1)} ft`;
  updateRoomLabels();

  renderer.render(scene, camera);
}

animate();
