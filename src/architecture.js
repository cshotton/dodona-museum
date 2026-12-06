import * as THREE from 'three';
import { DIM, FLOOR_ZONES } from './buildingSpec.js';

// Scale box UVs proportionally to world dimensions in feet so siding/bricks keep consistent scale
function scaleBoxUV(geo, w, h, d, tileFeet = 4) {
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (nx > 0.5) {
      uv.setXY(i, (pz + d * 0.5) / tileFeet, (py + h * 0.5) / tileFeet);
    } else if (ny > 0.5) {
      uv.setXY(i, (px + w * 0.5) / tileFeet, (pz + d * 0.5) / tileFeet);
    } else {
      uv.setXY(i, (px + w * 0.5) / tileFeet, (py + h * 0.5) / tileFeet);
    }
  }
  uv.needsUpdate = true;
}

function makeBox(w, h, d, mat, tileFeet = 4) {
  const geo = new THREE.BoxGeometry(w, h, d);
  scaleBoxUV(geo, w, h, d, tileFeet);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Build a wall aligned along X or Z from (x0, z0) to (x1, z1), height [y0, y1], with rectangular openings.
// openings: array of { u0, u1, v0, v1 } where u is distance along wall from start, v is world Y.
function addWallWithOpenings(parent, {
  x0, z0, x1, z1,
  y0 = DIM.slabY,
  y1 = DIM.gableEaveY,
  thickness = 0.5,
  matExterior,
  matInterior,
  flipFaces = false,
  openings = [],
  tileFeet = 5,
}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);

  const group = new THREE.Group();
  group.position.set(x0, 0, z0);
  group.rotation.y = angle;

  // Collect sorted unique U breakpoints
  const uPoints = new Set([0, length]);
  for (const op of openings) {
    uPoints.add(Math.max(0, Math.min(length, op.u0)));
    uPoints.add(Math.max(0, Math.min(length, op.u1)));
  }
  const sortedU = [...uPoints].sort((a, b) => a - b);

  for (let i = 0; i < sortedU.length - 1; i++) {
    const ua = sortedU[i];
    const ub = sortedU[i + 1];
    const segW = ub - ua;
    if (segW < 0.01) continue;
    const uMid = (ua + ub) * 0.5;

    // Find openings covering this horizontal slice
    const sliceOps = openings
      .filter((op) => op.u0 <= ua + 0.005 && op.u1 >= ub - 0.005)
      .sort((a, b) => a.v0 - b.v0);

    // Fill vertical intervals between openings
    let cursorY = y0;
    const spans = [];
    for (const op of sliceOps) {
      if (op.v0 > cursorY + 0.01) {
        spans.push([cursorY, Math.min(y1, op.v0)]);
      }
      cursorY = Math.max(cursorY, op.v1);
    }
    if (cursorY < y1 - 0.01) {
      spans.push([cursorY, y1]);
    }

    for (const [sy0, sy1] of spans) {
      const sh = sy1 - sy0;
      if (sh < 0.01) continue;
      // Split thickness slightly if exterior and interior materials differ
      if (matInterior && matInterior !== matExterior) {
        const extSign = flipFaces ? -1 : 1;
        const extMesh = makeBox(segW, sh, thickness * 0.5, matExterior, tileFeet);
        extMesh.position.set(uMid, (sy0 + sy1) * 0.5, extSign * thickness * 0.25);
        group.add(extMesh);

        const intMesh = makeBox(segW, sh, thickness * 0.5, matInterior, tileFeet);
        intMesh.position.set(uMid, (sy0 + sy1) * 0.5, -extSign * thickness * 0.25);
        group.add(intMesh);
      } else {
        const mesh = makeBox(segW, sh, thickness, matExterior, tileFeet);
        mesh.position.set(uMid, (sy0 + sy1) * 0.5, 0);
        group.add(mesh);
      }
    }
  }

  parent.add(group);
  return group;
}

// Build a gable triangle with an optional window hole, extruded to thickness
function addGableTriangle(parent, {
  spanWidth,
  peakHeight,
  thickness = 0.5,
  position,
  rotationY = 0,
  matExterior,
  matInterior = null,
  flipFaces = false,
  hole = null, // { cx, cy, w, h } relative to base-center of gable
}) {
  const shape = new THREE.Shape();
  const hw = spanWidth * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, peakHeight);
  shape.closePath();

  if (hole) {
    const hp = new THREE.Path();
    const x0 = hole.cx - hole.w * 0.5;
    const x1 = hole.cx + hole.w * 0.5;
    const y0 = hole.cy - hole.h * 0.5;
    const y1 = hole.cy + hole.h * 0.5;
    hp.moveTo(x0, y0);
    hp.lineTo(x1, y0);
    hp.lineTo(x1, y1);
    hp.lineTo(x0, y1);
    hp.closePath();
    shape.holes.push(hp);
  }

  const makeLayer = (mat, depth, offsetZ) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth * 0.5 + offsetZ);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / 5, pos.getY(i) / 5);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(position);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  if (matInterior && matInterior !== matExterior) {
    const extSign = flipFaces ? -1 : 1;
    makeLayer(matExterior, thickness * 0.5, extSign * thickness * 0.25);
    return makeLayer(matInterior, thickness * 0.5, -extSign * thickness * 0.25);
  }
  return makeLayer(matExterior, thickness, 0);
}

// Build a multi-lite fixed casement window (Type A: 2x3 = 6 lites, Type B: 2x2 = 4 lites)
function createWindow({ w, h, cols, rows, mats }) {
  const g = new THREE.Group();
  const frameT = 0.16;
  const depth = 0.42;

  // Outer perimeter frame
  const top = makeBox(w, frameT, depth, mats.forestGreen);
  top.position.y = h * 0.5 - frameT * 0.5;
  const bot = makeBox(w, frameT, depth + 0.12, mats.forestGreen);
  bot.position.y = -h * 0.5 + frameT * 0.5;
  const left = makeBox(frameT, h, depth, mats.forestGreen);
  left.position.x = -w * 0.5 + frameT * 0.5;
  const right = makeBox(frameT, h, depth, mats.forestGreen);
  right.position.x = w * 0.5 - frameT * 0.5;
  g.add(top, bot, left, right);

  // Muntins
  const innerW = w - frameT * 2;
  const innerH = h - frameT * 2;
  for (let c = 1; c < cols; c++) {
    const mx = -innerW * 0.5 + (c / cols) * innerW;
    const bar = makeBox(0.07, innerH, 0.14, mats.forestGreen);
    bar.position.x = mx;
    g.add(bar);
  }
  for (let r = 1; r < rows; r++) {
    const my = -innerH * 0.5 + (r / rows) * innerH;
    const bar = makeBox(innerW, 0.07, 0.14, mats.forestGreen);
    bar.position.y = my;
    g.add(bar);
  }

  // Glass sheet
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), mats.glass);
  g.add(glass);

  return g;
}

// Build a single panel wood/glass door (optionally divided-lite glass to match exterior units)
function createDoor({ w, h, hasGlass = false, dividedLites = false, openAngle = 0, mats }) {
  const g = new THREE.Group();
  const frameT = 0.14;
  const depth = 0.44;

  // Frame jambs + header
  const top = makeBox(w, frameT, depth, mats.forestGreen);
  top.position.y = h - frameT * 0.5;
  const left = makeBox(frameT, h, depth, mats.forestGreen);
  left.position.set(-w * 0.5 + frameT * 0.5, h * 0.5, 0);
  const right = makeBox(frameT, h, depth, mats.forestGreen);
  right.position.set(w * 0.5 - frameT * 0.5, h * 0.5, 0);
  g.add(top, left, right);

  // Leaf pivot at left jamb
  const leafPivot = new THREE.Group();
  leafPivot.position.set(-w * 0.5 + frameT, 0, 0);
  leafPivot.rotation.y = openAngle;
  const lw = w - frameT * 2;
  const lh = h - frameT;

  if (hasGlass) {
    const stileW = 0.22;
    const botH = dividedLites ? 0.55 : 0.9;
    const topH = 0.35;
    const sL = makeBox(stileW, lh, 0.14, mats.forestGreen);
    sL.position.set(stileW * 0.5, lh * 0.5, 0);
    const sR = makeBox(stileW, lh, 0.14, mats.forestGreen);
    sR.position.set(lw - stileW * 0.5, lh * 0.5, 0);
    const botRail = makeBox(lw, botH, 0.14, mats.forestGreen);
    botRail.position.set(lw * 0.5, botH * 0.5, 0);
    const topRail = makeBox(lw, topH, 0.14, mats.forestGreen);
    topRail.position.set(lw * 0.5, lh - topH * 0.5, 0);
    const glassH = lh - botH - topH;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(lw - stileW * 2, glassH), mats.glass);
    glass.position.set(lw * 0.5, botH + glassH * 0.5, 0);
    leafPivot.add(sL, sR, botRail, topRail, glass);

    if (dividedLites) {
      for (let k = 1; k <= 3; k++) {
        const bar = makeBox(lw - stileW * 2, 0.07, 0.12, mats.forestGreen);
        bar.position.set(lw * 0.5, botH + (k / 4) * glassH, 0);
        leafPivot.add(bar);
      }
    }
  } else {
    const leaf = makeBox(lw, lh, 0.15, mats.forestGreen);
    leaf.position.set(lw * 0.5, lh * 0.5, 0);
    leafPivot.add(leaf);
  }

  // Brass lever handle
  const knob = makeBox(0.32, 0.08, 0.24, mats.plaqueGold);
  knob.position.set(lw - 0.35, 3.1, 0);
  leafPivot.add(knob);

  g.add(leafPivot);
  return g;
}

// Build fixed interior glass sidelite/wall panel (Section 'A': 7'-0" tall, clean full-pane or divided-lite)
function createInteriorGlassWall({ w, h = 7.0, dividedLites = false, mats }) {
  const g = new THREE.Group();
  const frameT = 0.15;
  const depth = 0.42;

  const head = makeBox(w, frameT, depth, mats.forestGreen);
  head.position.y = h - frameT * 0.5;
  const sill = makeBox(w, 0.45, depth, mats.forestGreen);
  sill.position.y = 0.225;
  const jambL = makeBox(frameT, h, depth, mats.forestGreen);
  jambL.position.set(-w * 0.5 + frameT * 0.5, h * 0.5, 0);
  const jambR = makeBox(frameT, h, depth, mats.forestGreen);
  jambR.position.set(w * 0.5 - frameT * 0.5, h * 0.5, 0);
  g.add(head, sill, jambL, jambR);

  const innerW = w - frameT * 2;
  const glassH = h - frameT - 0.45;
  if (w > 4.5) {
    const vBar = makeBox(0.08, glassH, 0.14, mats.forestGreen);
    vBar.position.set(0, 0.45 + glassH * 0.5, 0);
    g.add(vBar);
  }
  if (dividedLites) {
    for (let k = 1; k <= 3; k++) {
      const hBar = makeBox(innerW, 0.07, 0.12, mats.forestGreen);
      hBar.position.set(0, 0.45 + (k / 4) * glassH, 0);
      g.add(hBar);
    }
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(innerW, glassH), mats.glass);
  glass.position.set(0, 0.45 + glassH * 0.5, 0);
  g.add(glass);
  return g;
}

// Build Site-Built Double Barn Door (#8 on West wall of Exhibition Space)
function createBarnDoor({ w = 7.0, h = 7.0, mats }) {
  const g = new THREE.Group();
  const trimT = 0.18;
  const halfW = w * 0.5;

  // Outer perimeter casing (0.56 thick so trim sits 0.03' proud of 0.5' wall faces, slightly inset at reveal to prevent jamb z-fighting)
  const casingDepth = 0.56;
  const top = makeBox(w + 0.3, trimT, casingDepth, mats.forestGreen);
  top.position.y = h + trimT * 0.5 - 0.02;
  const left = makeBox(trimT, h, casingDepth, mats.forestGreen);
  left.position.set(-halfW - trimT * 0.5 + 0.03, h * 0.5, 0);
  const right = makeBox(trimT, h, casingDepth, mats.forestGreen);
  right.position.set(halfW + trimT * 0.5 - 0.03, h * 0.5, 0);
  g.add(top, left, right);

  // Two solid barn leaves + center astragal seal (no hairline light gap)
  for (const side of [-1, 1]) {
    const leaf = makeBox(halfW, h, 0.2, mats.forestGreen);
    leaf.position.set(side * halfW * 0.5, h * 0.5, 0);
    g.add(leaf);

    // Mid rail + bottom rail overlay for architectural relief
    const midRail = makeBox(halfW - 0.02, 0.35, 0.26, mats.forestGreen);
    midRail.position.set(side * halfW * 0.5, 3.1, 0);
    const botRail = makeBox(halfW - 0.02, 0.4, 0.26, mats.forestGreen);
    botRail.position.set(side * halfW * 0.5, 0.2, 0);
    g.add(midRail, botRail);
  }
  const astragal = makeBox(0.08, h, 0.28, mats.forestGreen);
  astragal.position.set(0, h * 0.5, 0);
  g.add(astragal);
  return g;
}

// Build 4-panel Bi-Folding Glass Curtain Wall (Units 1, 4, 5, 6, 7)
// Each panel has 3 horizontal muntin bars (4 stacked lites) as seen in SW Rendering
function createBifoldUnit({ w = 10.0, h = 8.0, mats }) {
  const g = new THREE.Group();
  const frameT = 0.15;
  const depth = 0.45;

  // Outer frame head & jambs
  const head = makeBox(w, frameT, depth, mats.forestGreen);
  head.position.y = h - frameT * 0.5;
  const sill = makeBox(w, 0.08, depth, mats.forestGreen);
  sill.position.y = 0.04;
  const jambL = makeBox(frameT, h, depth, mats.forestGreen);
  jambL.position.set(-w * 0.5 + frameT * 0.5, h * 0.5, 0);
  const jambR = makeBox(frameT, h, depth, mats.forestGreen);
  jambR.position.set(w * 0.5 - frameT * 0.5, h * 0.5, 0);
  g.add(head, sill, jambL, jambR);

  const innerW = w - frameT * 2;
  const panelW = innerW / 4;
  const panelH = h - frameT - 0.08;

  const makePanel = () => {
    const p = new THREE.Group();
    const stile = 0.14;
    const rail = 0.18;
    const sL = makeBox(stile, panelH, 0.16, mats.forestGreen);
    sL.position.set(stile * 0.5, panelH * 0.5, 0);
    const sR = makeBox(stile, panelH, 0.16, mats.forestGreen);
    sR.position.set(panelW - stile * 0.5, panelH * 0.5, 0);
    const rTop = makeBox(panelW, rail, 0.16, mats.forestGreen);
    rTop.position.set(panelW * 0.5, panelH - rail * 0.5, 0);
    const rBot = makeBox(panelW, rail * 1.4, 0.16, mats.forestGreen);
    rBot.position.set(panelW * 0.5, rail * 0.7, 0);
    p.add(sL, sR, rTop, rBot);

    // 3 horizontal muntin bars -> 4 stacked glass lites
    const glassH = panelH - rail * 2.4;
    for (let k = 1; k <= 3; k++) {
      const bar = makeBox(panelW - stile * 2, 0.07, 0.12, mats.forestGreen);
      bar.position.set(panelW * 0.5, rail * 1.4 + (k / 4) * glassH, 0);
      p.add(bar);
    }

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(panelW - stile * 2, glassH),
      mats.glass
    );
    glass.position.set(panelW * 0.5, rail * 1.4 + glassH * 0.5, 0);
    p.add(glass);
    return p;
  };

  // Left pair (panels 1 & 2 fold accordion-style to left jamb)
  const p1Pivot = new THREE.Group();
  p1Pivot.position.set(-innerW * 0.5, 0.08, 0);
  p1Pivot.add(makePanel());

  const p2Pivot = new THREE.Group();
  p2Pivot.position.set(panelW, 0, 0);
  p2Pivot.add(makePanel());
  p1Pivot.add(p2Pivot);

  // Right pair (panels 4 & 3 fold accordion-style to right jamb)
  const p4Pivot = new THREE.Group();
  p4Pivot.position.set(innerW * 0.5, 0.08, 0);
  const p4 = makePanel();
  p4.position.x = -panelW;
  p4Pivot.add(p4);

  const p3Pivot = new THREE.Group();
  p3Pivot.position.set(-panelW, 0, 0);
  const p3 = makePanel();
  p3.position.x = -panelW;
  p3Pivot.add(p3);
  p4Pivot.add(p3Pivot);

  g.add(p1Pivot, p4Pivot);

  return {
    group: g,
    setOpen(fraction) {
      const a = fraction * (Math.PI * 0.45); // fold to ~81 deg
      p1Pivot.rotation.y = -a;
      p2Pivot.rotation.y = a * 2;
      p4Pivot.rotation.y = a;
      p3Pivot.rotation.y = -a * 2;
    },
  };
}

// Build a pitched roof slope plane with thickness & underside soffit
function addPitchedSlope(parent, {
  widthX,
  runZ,
  riseY,
  pitchAxis = 'z', // 'z' means slope runs along Z; 'x' means slope runs along X
  origin, // lower eave corner center
  dirSign = 1,
  mats,
}) {
  const slopeLen = Math.hypot(runZ, riseY);
  const angle = Math.atan2(riseY, runZ);
  const thick = 0.45;

  const group = new THREE.Group();
  group.position.copy(origin);

  const topMat = mats.metalRoof;
  const soffitMat = mats.trimWhite;

  if (pitchAxis === 'z') {
    const topGeo = new THREE.BoxGeometry(widthX, thick * 0.55, slopeLen);
    scaleBoxUV(topGeo, widthX, thick * 0.55, slopeLen, 6);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, thick * 0.275, dirSign * slopeLen * 0.5);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const botMesh = makeBox(widthX, thick * 0.45, slopeLen, soffitMat, 6);
    botMesh.position.set(0, -thick * 0.225, dirSign * slopeLen * 0.5);

    const pitchGroup = new THREE.Group();
    pitchGroup.rotation.x = -dirSign * angle;
    pitchGroup.add(topMesh, botMesh);
    group.add(pitchGroup);
  } else {
    const topGeo = new THREE.BoxGeometry(slopeLen, thick * 0.55, widthX);
    scaleBoxUV(topGeo, slopeLen, thick * 0.55, widthX, 6);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(dirSign * slopeLen * 0.5, thick * 0.275, 0);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const botMesh = makeBox(slopeLen, thick * 0.45, widthX, soffitMat, 6);
    botMesh.position.set(dirSign * slopeLen * 0.5, -thick * 0.225, 0);

    const pitchGroup = new THREE.Group();
    pitchGroup.rotation.z = dirSign * angle;
    pitchGroup.add(topMesh, botMesh);
    group.add(pitchGroup);
  }

  parent.add(group);
  return group;
}

// Build exposed timber truss for Orientation / Exhibition Space (Section 'A')
function createTimberTruss(spanZ, ridgeH, mat) {
  const g = new THREE.Group();
  const beamThick = 0.45;
  // Horizontal bottom chord
  const chord = makeBox(beamThick, 0.65, spanZ - 0.5, mat, 4);
  chord.position.y = 0.32;
  g.add(chord);

  // King post
  const king = makeBox(beamThick, ridgeH - 0.6, 0.55, mat, 4);
  king.position.y = ridgeH * 0.5;
  g.add(king);

  // Diagonal web struts
  for (const s of [-1, 1]) {
    const strutLen = Math.hypot(spanZ * 0.24, ridgeH * 0.45);
    const strut = makeBox(beamThick * 0.85, strutLen, 0.42, mat, 4);
    strut.position.set(0, ridgeH * 0.28, s * spanZ * 0.14);
    strut.rotation.x = s * 0.55;
    g.add(strut);
  }
  return g;
}

export function buildArchitecture(mats) {
  const root = new THREE.Group();
  const roofGroup = new THREE.Group();
  const firstFloorSlabs = [];
  const bifolds = [];

  // =========================================================
  // 1. BASEMENT LEVEL (A102: 36'-0" x 44'-11", Y = -9.5 to 0.5)
  // =========================================================
  const basementGroup = new THREE.Group();
  const bFloor = makeBox(37.75, 0.5, 46.67, mats.concrete, 8);
  bFloor.position.set(37.75 * 0.5, DIM.basementFloorY - 0.25, 8.0 + 46.67 * 0.5);
  basementGroup.add(bFloor);

  // Basement perimeter foundation walls (10" thick, top at grade Y=0.05 so exterior siding covers 0.05..0.50 cleanly)
  const bWallH = 9.55;
  const bWallY = DIM.basementFloorY + bWallH * 0.5;
  const bwN = makeBox(37.75, bWallH, 0.83, mats.concrete, 8);
  bwN.position.set(37.75 * 0.5, bWallY, 8.42);
  const bwS = makeBox(37.75, bWallH, 0.83, mats.concrete, 8);
  bwS.position.set(37.75 * 0.5, bWallY, DIM.southWallZ - 0.42);
  const bwW = makeBox(0.83, bWallH, 46.67, mats.concrete, 8);
  bwW.position.set(0.42, bWallY, 8.0 + 46.67 * 0.5);
  const bwE = makeBox(0.83, bWallH, 46.67, mats.concrete, 8);
  bwE.position.set(37.75 - 0.42, bWallY, 8.0 + 46.67 * 0.5);
  basementGroup.add(bwN, bwS, bwW, bwE);

  // 4 Steel basement columns (matching A102 2x2 grid)
  for (const cx of [12.5, 24.5]) {
    for (const cz of [23.5, 39.0]) {
      const col = makeBox(0.55, 10.0, 0.55, mats.steel, 4);
      col.position.set(cx, bWallY, cz);
      basementGroup.add(col);
    }
  }

  // Basement Material Lift enclosure (A102 South-East: 9'-6" x 4'-6")
  const liftWall = makeBox(0.4, 9.5, 5.2, mats.concrete, 6);
  liftWall.position.set(27.8, bWallY, 51.6);
  const liftDeck = makeBox(4.8, 0.35, 4.2, mats.steel, 4);
  liftDeck.position.set(30.8, DIM.basementFloorY + 0.18, 51.8);
  basementGroup.add(liftWall, liftDeck);

  // Basement 17-riser staircase (descending North->South along East wall X=33.0..37.2, Z=8.4..22.6)
  const steps = 17;
  const runTotal = 14.2;
  const riseTotal = 10.0;
  for (let s = 0; s < steps; s++) {
    const tread = makeBox(4.0, riseTotal / steps, runTotal / steps + 0.08, mats.timber, 4);
    tread.position.set(
      35.1,
      DIM.slabY - (s + 0.5) * (riseTotal / steps),
      8.4 + (s + 0.5) * (runTotal / steps)
    );
    basementGroup.add(tread);
  }
  // Stair stringer & handrail
  const stairRail = makeBox(0.15, 0.2, Math.hypot(runTotal, riseTotal), mats.steel, 4);
  stairRail.position.set(33.15, -1.6, 15.5);
  stairRail.rotation.x = Math.atan2(riseTotal, runTotal);
  basementGroup.add(stairRail);

  root.add(basementGroup);

  // =========================================================
  // 2. GROUND FLOOR SLABS & EXTERIOR BRICK APRONS
  // =========================================================
  for (const z of FLOOR_ZONES) {
    const w = z.x1 - z.x0;
    const d = z.z1 - z.z0;
    const mat = mats[z.material].clone();

    if (z.stairCutout) {
      // Split slab around stair cutout so you can see down to basement stairs
      const c = z.stairCutout;
      const leftW = c.x0 - z.x0;
      const sLeft = makeBox(leftW, 0.45, d, mat, 4);
      sLeft.position.set(z.x0 + leftW * 0.5, z.y - 0.225, (z.z0 + z.z1) * 0.5);
      root.add(sLeft);
      firstFloorSlabs.push(sLeft);

      const remD = z.z1 - c.z1;
      const remW = z.x1 - c.x0;
      const sSouth = makeBox(remW, 0.45, remD, mat, 4);
      sSouth.position.set(c.x0 + remW * 0.5, z.y - 0.225, c.z1 + remD * 0.5);
      root.add(sSouth);
      firstFloorSlabs.push(sSouth);
    } else {
      const slab = makeBox(w, z.y > 0.2 ? 0.45 : 0.2, d, mat, 4);
      slab.position.set((z.x0 + z.x1) * 0.5, z.y - (z.y > 0.2 ? 0.225 : 0.06), (z.z0 + z.z1) * 0.5);
      root.add(slab);
      if (z.z0 >= 8.0 && z.x0 >= 0 && z.x1 <= 37.75 && z.y >= 0.49) {
        firstFloorSlabs.push(slab);
      }
    }
  }

  // =========================================================
  // 3. NORTH PORCH COLUMNS & BEAM (A101: 24'-0" x 8'-0")
  // =========================================================
  for (const px of [0.38, 12.25, 24.12]) {
    const post = makeBox(0.68, DIM.porchBeamY - 0.42, 0.68, mats.trimWhite, 4);
    post.position.set(px, 0.42 + (DIM.porchBeamY - 0.42) * 0.5, 0.38);
    root.add(post);
  }
  const porchBeam = makeBox(DIM.porchEndX, 1.02, 0.72, mats.trimWhite, 4);
  porchBeam.position.set(DIM.porchEndX * 0.5, DIM.porchBeamY + 0.51, 0.38);
  root.add(porchBeam);

  // =========================================================
  // 4. EXTERIOR WALLS & PUNCHED OPENINGS (A101, A201, A202)
  // =========================================================

  // 4a. Vestibule North Wall (Z=0, X=24.5..37.75), Window A — extends upward to meet 3:12 shed roof sheathing
  addWallWithOpenings(root, {
    x0: DIM.porchEndX, z0: 0.25, x1: 37.75, z1: 0.25,
    y0: 0.05, y1: 9.75,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
    openings: [{ u0: 3.5, u1: 6.0, v0: 2.6, v1: 7.27 }],
  });
  const winANorth = createWindow({ w: 2.5, h: 4.67, cols: 2, rows: 3, mats });
  winANorth.position.set(DIM.porchEndX + 4.75, (2.6 + 7.27) * 0.5, 0.25);
  root.add(winANorth);

  // Small NE Vestibule Closet (2'-6" x 3'-0", Door #4 per A101 clip)
  addWallWithOpenings(root, {
    x0: 31.2, z0: 0.4, x1: 31.2, z1: 3.1,
    y0: DIM.slabY, y1: 9.7, thickness: 0.35,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });
  addWallWithOpenings(root, {
    x0: 31.2, z0: 3.1, x1: 34.0, z1: 3.1,
    y0: DIM.slabY, y1: 9.7, thickness: 0.35,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });

  // 4b. Vestibule West Wall (X=24.5, Z=0..8.0), Egress Door #3 (3'-6" x 7'-0" opening West onto Porch)
  // Extended upward to 9.70 + 2.0 slope so it intersects cleanly with the 3:12 shed roof
  addWallWithOpenings(root, {
    x0: DIM.porchEndX, z0: 0, x1: DIM.porchEndX, z1: 8.0,
    y0: 0.4, y1: 9.7,
    matExterior: mats.siding, matInterior: mats.drywall,
    openings: [{ u0: 3.0, u1: 6.5, v0: DIM.slabY, v1: 7.5 }],
  });
  // Sloped spandrel infill on Vestibule West Wall matching the 3:12 shed roof pitch
  {
    const spShape = new THREE.Shape();
    spShape.moveTo(0, 0);
    spShape.lineTo(8.0, 0);
    spShape.lineTo(8.0, 2.0);
    spShape.closePath();
    const spGeo = new THREE.ExtrudeGeometry(spShape, { depth: 0.48, bevelEnabled: false });
    spGeo.translate(0, 0, -0.24);
    const uv = spGeo.attributes.uv;
    const pos = spGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, pos.getX(i) / 5, pos.getY(i) / 5);
    }
    uv.needsUpdate = true;
    const spMesh = new THREE.Mesh(spGeo, mats.siding);
    spMesh.position.set(DIM.porchEndX, 9.7, 0);
    spMesh.rotation.y = -Math.PI * 0.5;
    spMesh.castShadow = true;
    spMesh.receiveShadow = true;
    root.add(spMesh);
  }
  const door3 = createDoor({ w: 3.5, h: 7.0, hasGlass: true, openAngle: 0.45, mats });
  door3.position.set(DIM.porchEndX, DIM.slabY, 4.75);
  door3.rotation.y = Math.PI * 0.5;
  root.add(door3);

  // 4c. North Wall of Orientation/Exhibition Space & Stairwell Loft (Z=8.0, X=0..37.5)
  // Solid Door #3 (3'-6" x 7'-0") in NE corner of Exhibit Space opening OUTWARD (North) into Vestibule
  // Open 8'-0" high doorway (X=32.75..37.5, Y=0.5..8.5) from Vestibule to Stairwell; solid above 8'-0" for Loft
  addWallWithOpenings(root, {
    x0: 0, z0: 8.0, x1: 37.5, z1: 8.0,
    y0: 0.4, y1: 12.82,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
    openings: [
      { u0: 26.8, u1: 30.3, v0: DIM.slabY, v1: 7.5 },
      { u0: DIM.stairWallX, u1: 37.5, v0: DIM.slabY, v1: 8.5 },
    ],
  });
  const exhibNeDoor = createDoor({ w: 3.5, h: 7.0, hasGlass: false, openAngle: 0.65, mats });
  exhibNeDoor.position.set(28.55, DIM.slabY, 8.0);
  root.add(exhibNeDoor);

  // 4d. Exhibition Space West Wall (X=0, Z=8.0..23.9), Double Barn Door #8 (7'-0" x 7'-0")
  const nSpan = DIM.northWingEndZ - DIM.porchEndZ; // 15.9
  const nPeak = DIM.northWingRidgeY - DIM.gableEaveY; // 7.95
  const nMidZ = (DIM.porchEndZ + DIM.northWingEndZ) * 0.5; // 15.95

  addWallWithOpenings(root, {
    x0: 0.25, z0: 8.0, x1: 0.25, z1: DIM.northWingEndZ,
    y0: 0.05, y1: DIM.gableEaveY,
    matExterior: mats.siding, matInterior: mats.drywall,
    openings: [{ u0: 4.45, u1: 11.45, v0: DIM.slabY, v1: 7.5 }],
  });
  const barn8 = createBarnDoor({ w: 7.0, h: 7.0, mats });
  barn8.position.set(0.25, DIM.slabY, nMidZ);
  barn8.rotation.y = Math.PI * 0.5;
  root.add(barn8);

  // 4e. North Wing West & East Gable Triangles (Z=8.0..23.9) with Window B (2'-2" x 2'-4")
  addGableTriangle(root, {
    spanWidth: nSpan, peakHeight: nPeak,
    position: new THREE.Vector3(0.25, DIM.gableEaveY, nMidZ),
    rotationY: Math.PI * 0.5,
    matExterior: mats.siding,
    matInterior: mats.drywall,
    flipFaces: true,
    hole: { cx: 0, cy: 2.7, w: 2.17, h: 2.33 },
  });
  const winBW = createWindow({ w: 2.17, h: 2.33, cols: 2, rows: 2, mats });
  winBW.position.set(0.25, DIM.gableEaveY + 2.7, nMidZ);
  winBW.rotation.y = Math.PI * 0.5;
  root.add(winBW);

  addGableTriangle(root, {
    spanWidth: nSpan, peakHeight: nPeak,
    position: new THREE.Vector3(37.5, DIM.gableEaveY, nMidZ),
    rotationY: Math.PI * 0.5,
    matExterior: mats.siding,
    matInterior: mats.drywall,
    hole: { cx: 0, cy: 2.7, w: 2.17, h: 2.33 },
  });
  const winBE = createWindow({ w: 2.17, h: 2.33, cols: 2, rows: 2, mats });
  winBE.position.set(37.5, DIM.gableEaveY + 2.7, nMidZ);
  winBE.rotation.y = Math.PI * 0.5;
  root.add(winBE);

  // 4f. North Wing East Wall: Vestibule section (Z=0..8.0, extended to 9.7+2.0 slope) + Main Wing (Z=8.0..23.9, Window A)
  addWallWithOpenings(root, {
    x0: 37.5, z0: 0, x1: 37.5, z1: 8.0,
    y0: 0.05, y1: 9.7,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
  });
  {
    const spShapeE = new THREE.Shape();
    spShapeE.moveTo(0, 0);
    spShapeE.lineTo(8.0, 0);
    spShapeE.lineTo(8.0, 2.0);
    spShapeE.closePath();
    const spGeoE = new THREE.ExtrudeGeometry(spShapeE, { depth: 0.48, bevelEnabled: false });
    spGeoE.translate(0, 0, -0.24);
    const uv = spGeoE.attributes.uv;
    const pos = spGeoE.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, pos.getX(i) / 5, pos.getY(i) / 5);
    }
    uv.needsUpdate = true;
    const spMeshE = new THREE.Mesh(spGeoE, mats.siding);
    spMeshE.position.set(37.5, 9.7, 0);
    spMeshE.rotation.y = -Math.PI * 0.5;
    spMeshE.castShadow = true;
    spMeshE.receiveShadow = true;
    root.add(spMeshE);
  }
  addWallWithOpenings(root, {
    x0: 37.5, z0: 8.0, x1: 37.5, z1: DIM.northWingEndZ,
    y0: 0.05, y1: DIM.gableEaveY,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
    openings: [{ u0: 6.7, u1: 9.2, v0: 2.6, v1: 7.27 }],
  });
  const winAEast = createWindow({ w: 2.5, h: 4.67, cols: 2, rows: 3, mats });
  winAEast.position.set(37.5, (2.6 + 7.27) * 0.5, nMidZ);
  winAEast.rotation.y = Math.PI * 0.5;
  root.add(winAEast);

  // 4g. Lecture/Demo West Wall (X=0.25, Z=23.9..54.67), Bi-Fold Units #7 & #6 (10'-0" x 8'-0" ea.)
  addWallWithOpenings(root, {
    x0: 0.25, z0: DIM.northWingEndZ, x1: 0.25, z1: 54.67,
    y0: 0.05, y1: DIM.flatCeilingY,
    matExterior: mats.siding, matInterior: mats.drywall,
    openings: [
      { u0: 3.5, u1: 13.5, v0: DIM.slabY, v1: 8.5 }, // Unit #7
      { u0: 17.0, u1: 27.0, v0: DIM.slabY, v1: 8.5 }, // Unit #6
    ],
  });
  const bifold7 = createBifoldUnit({ w: 10.0, h: 8.0, mats });
  bifold7.group.position.set(0.25, DIM.slabY, DIM.northWingEndZ + 8.5);
  bifold7.group.rotation.y = -Math.PI * 0.5; // local +Z faces West (outward onto apron)
  root.add(bifold7.group);
  bifolds.push(bifold7);

  const bifold6 = createBifoldUnit({ w: 10.0, h: 8.0, mats });
  bifold6.group.position.set(0.25, DIM.slabY, DIM.northWingEndZ + 22.0);
  bifold6.group.rotation.y = -Math.PI * 0.5; // local +Z faces West (outward onto apron)
  root.add(bifold6.group);
  bifolds.push(bifold6);

  // 4h. Lecture/Demo South Wall (Z=54.42, X=0..23.75), Bi-Fold Units #5 & #4 (10'-0" x 8'-0" ea.)
  addWallWithOpenings(root, {
    x0: 0, z0: 54.42, x1: 23.75, z1: 54.42,
    y0: 0.05, y1: DIM.flatCeilingY,
    matExterior: mats.siding, matInterior: mats.drywall,
    openings: [
      { u0: 1.3, u1: 11.3, v0: DIM.slabY, v1: 8.5 }, // Unit #5
      { u0: 12.6, u1: 22.6, v0: DIM.slabY, v1: 8.5 }, // Unit #4
    ],
  });
  const bifold5 = createBifoldUnit({ w: 10.0, h: 8.0, mats });
  bifold5.group.position.set(6.3, DIM.slabY, 54.42);
  root.add(bifold5.group);
  bifolds.push(bifold5);

  const bifold4 = createBifoldUnit({ w: 10.0, h: 8.0, mats });
  bifold4.group.position.set(17.6, DIM.slabY, 54.42);
  root.add(bifold4.group);
  bifolds.push(bifold4);

  // 4i. Flush East Wall of Lobby (Z=23.9..34.6) & Restrooms (Z=34.6..42.6) at X=37.5
  // Centered 3'-6" x 8'-0" glass egress door (#1) flanked by matching 2'-6" sidelites (total 8'-6" centered at Z=29.25)
  addWallWithOpenings(root, {
    x0: 37.5, z0: DIM.northWingEndZ, x1: 37.5, z1: DIM.lobbyEndZ,
    y0: 0.05, y1: DIM.flatCeilingY,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
    openings: [{ u0: 1.1, u1: 9.6, v0: DIM.slabY, v1: 8.5 }],
  });
  addWallWithOpenings(root, {
    x0: 37.5, z0: DIM.lobbyEndZ, x1: 37.5, z1: DIM.restroomEndZ,
    y0: 0.05, y1: 12.6,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
  });

  // Lobby East Entrance: 2'-6" N sidelite + centered 3'-6" glass egress door (#1, hinged North, opens East) + 2'-6" S sidelite
  const lobbyEastSideliteN = createInteriorGlassWall({ w: 2.5, h: 8.0, dividedLites: false, mats });
  lobbyEastSideliteN.position.set(37.5, DIM.slabY, DIM.northWingEndZ + 2.35);
  lobbyEastSideliteN.rotation.y = -Math.PI * 0.5;
  root.add(lobbyEastSideliteN);

  const lobbyEastDoor1 = createDoor({ w: 3.5, h: 8.0, hasGlass: true, dividedLites: false, openAngle: 0.65, mats });
  lobbyEastDoor1.position.set(37.5, DIM.slabY, DIM.northWingEndZ + 5.35);
  lobbyEastDoor1.rotation.y = -Math.PI * 0.5; // hinged North, swings outward (East)
  root.add(lobbyEastDoor1);

  const lobbyEastSideliteS = createInteriorGlassWall({ w: 2.5, h: 8.0, dividedLites: false, mats });
  lobbyEastSideliteS.position.set(37.5, DIM.slabY, DIM.northWingEndZ + 8.35);
  lobbyEastSideliteS.rotation.y = -Math.PI * 0.5;
  root.add(lobbyEastSideliteS);

  // 4j. Catering Kitchen East Wall (X=37.5, Z=42.6..54.67), Door #2 (3'-0" x 7'-0" hinged North, opens East)
  addWallWithOpenings(root, {
    x0: 37.5, z0: DIM.restroomEndZ, x1: 37.5, z1: 54.67,
    y0: 0.05, y1: 12.6,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
    openings: [{ u0: 2.5, u1: 5.5, v0: DIM.slabY, v1: 7.5 }],
  });
  const door2 = createDoor({ w: 3.0, h: 7.0, hasGlass: false, openAngle: 0.45, mats });
  door2.position.set(37.5, DIM.slabY, DIM.restroomEndZ + 4.0);
  door2.rotation.y = -Math.PI * 0.5;
  root.add(door2);

  // Overhang canopy at Catering Kitchen Door #2 (A101: 2'-6" x 4'-0")
  const doorCanopy = makeBox(2.8, 0.45, 4.4, mats.flatFascia, 4);
  doorCanopy.position.set(39.0, 8.75, DIM.restroomEndZ + 4.0);
  root.add(doorCanopy);

  // 4k. Catering Kitchen South Wall (Z=54.42, X=23.75..37.75), Window A + South Gable Window B
  addWallWithOpenings(root, {
    x0: 23.75, z0: 54.42, x1: 37.75, z1: 54.42,
    y0: 0.05, y1: DIM.gableEaveY,
    matExterior: mats.siding, matInterior: mats.drywall,
    openings: [{ u0: 5.75, u1: 8.25, v0: 2.6, v1: 7.27 }],
  });
  const winASouth = createWindow({ w: 2.5, h: 4.67, cols: 2, rows: 3, mats });
  winASouth.position.set(30.75, (2.6 + 7.27) * 0.5, 54.42);
  root.add(winASouth);

  const eastWingSpan = 14.0; // X=23.75..37.75
  const eastWingPeak = DIM.eastWingRidgeY - DIM.gableEaveY; // 7.0
  addGableTriangle(root, {
    spanWidth: eastWingSpan, peakHeight: eastWingPeak,
    position: new THREE.Vector3(30.75, DIM.gableEaveY, 54.42),
    rotationY: 0,
    matExterior: mats.siding,
    matInterior: mats.drywall,
    hole: { cx: 0, cy: 2.4, w: 2.17, h: 2.33 },
  });
  const winBSouth = createWindow({ w: 2.17, h: 2.33, cols: 2, rows: 2, mats });
  winBSouth.position.set(30.75, DIM.gableEaveY + 2.4, 54.42);
  root.add(winBSouth);

  // East Wing North Gable Triangle (Z=34.6, above Restrooms North Wall y=12.88)
  addGableTriangle(root, {
    spanWidth: eastWingSpan, peakHeight: eastWingPeak,
    position: new THREE.Vector3(30.75, DIM.gableEaveY, DIM.lobbyEndZ),
    rotationY: 0,
    matExterior: mats.siding,
    matInterior: mats.drywall,
    flipFaces: true,
  });

  // Note: East Wing West Wall (X=23.75, Z=34.6..54.67) is built continuously in Section 5 below (0.5..12.6)

  // =========================================================
  // 5. INTERIOR PARTITIONS (A101)
  // =========================================================

  // South Wall of Orientation/Exhibition Space (Z=23.65, extending X=0..32.75 to Stairway):
  //   - Solid & unbroken along Lecture/Demo (X=0..23.75) and short stub (X=23.75..26.5)
  //   - SE Corner (X=26.5..32.5): 7'-0" Glass partition (26.5..29.0) + 3'-6" x 7'-0" Glass Door #2 opening INWARD (North)
  addWallWithOpenings(root, {
    x0: 0, z0: DIM.northWingEndZ - 0.25, x1: DIM.stairWallX, z1: DIM.northWingEndZ - 0.25,
    y0: DIM.slabY, y1: 12.4,
    thickness: 0.5,
    matExterior: mats.drywall, matInterior: mats.drywall,
    openings: [
      { u0: 26.5, u1: 29.0, v0: DIM.slabY, v1: 7.5 }, // SE 7'-0" Glass partition
      { u0: 29.0, u1: 32.5, v0: DIM.slabY, v1: 7.5 }, // SE 7'-0" Glass door #2 opening inward
    ],
  });
  const exhibSeGlass = createInteriorGlassWall({ w: 2.5, h: 7.0, dividedLites: false, mats });
  exhibSeGlass.position.set(27.75, DIM.slabY, DIM.northWingEndZ - 0.25);
  root.add(exhibSeGlass);

  // Hinged on East jamb (32.5) swinging North-West (inward into Orientation Space)
  const exhibSeDoor = createDoor({ w: 3.5, h: 7.0, hasGlass: true, dividedLites: false, openAngle: -0.65, mats });
  exhibSeDoor.position.set(30.75, DIM.slabY, DIM.northWingEndZ - 0.25);
  exhibSeDoor.rotation.y = Math.PI;
  root.add(exhibSeDoor);

  // Architectural wall lettering on North wall of Classroom (default: "Gen. Marshall Hall")
  // Centered on the full classroom North wall (X=0..23.75 -> X=11.88), above chalkboard/screen top (Y=8.75)
  const DEFAULT_WALL_TEXT = 'Gen. Marshall Hall';
  const textCanvas = document.createElement('canvas');
  textCanvas.width = 2048;
  textCanvas.height = 256;
  const tctx = textCanvas.getContext('2d');
  const textTex = new THREE.CanvasTexture(textCanvas);
  textTex.colorSpace = THREE.SRGBColorSpace;
  textTex.anisotropy = 8;

  function renderClassroomWallText(rawText) {
    const label = (rawText || '').trim() || DEFAULT_WALL_TEXT;
    tctx.clearRect(0, 0, textCanvas.width, textCanvas.height);
    let fontSize = 158;
    tctx.font = `600 ${fontSize}px "New York", Georgia, "Times New Roman", serif`;
    const measured = tctx.measureText(label).width;
    if (measured > 1920) {
      fontSize = Math.max(54, Math.floor(fontSize * (1920 / measured)));
      tctx.font = `600 ${fontSize}px "New York", Georgia, "Times New Roman", serif`;
    }
    tctx.fillStyle = '#243c2c';
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillText(label, textCanvas.width * 0.5, textCanvas.height * 0.52);
    textTex.needsUpdate = true;
  }

  renderClassroomWallText(DEFAULT_WALL_TEXT);
  const textMat = new THREE.MeshBasicMaterial({
    map: textTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 0.96), textMat);
  textMesh.position.set(11.88, 9.26, DIM.northWingEndZ + 0.02);
  root.add(textMesh);

  // Stairway Dividing Wall (X=32.75, Z=8.0..23.9): runs ONLY to the 8'-0" ceiling (Y=8.5)
  // Above 8'-0" is open to the Exhibit Space, forming an open exhibit loft over the stairwell (no railing/ladder)
  addWallWithOpenings(root, {
    x0: DIM.stairWallX, z0: 8.0, x1: DIM.stairWallX, z1: DIM.northWingEndZ,
    y0: DIM.slabY, y1: 8.5,
    thickness: 0.46,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });

  // SHVS Recessed Bookshelf Niche at South end of Stairway (Z=22.6..23.9, X=32.75..37.5) facing South into Lobby
  addWallWithOpenings(root, {
    x0: DIM.stairWallX, z0: 22.6, x1: 37.5, z1: 22.6,
    y0: DIM.slabY, y1: 8.5, thickness: 0.35,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });
  addWallWithOpenings(root, {
    x0: DIM.stairWallX, z0: DIM.northWingEndZ - 0.25, x1: 37.5, z1: DIM.northWingEndZ - 0.25,
    y0: DIM.slabY, y1: 12.4, thickness: 0.35,
    matExterior: mats.drywall, matInterior: mats.drywall,
    openings: [{ u0: 0.6, u1: 4.1, v0: 0.85, v1: 7.5 }],
  });
  // Bookshelf trim & 4 wooden shelves inside SHVS recess
  const shvsBoxW = 3.5;
  const shvsCenterX = DIM.stairWallX + 2.35;
  const shvsBackZ = 22.8;
  for (const sy of [0.9, 2.5, 4.1, 5.7, 7.35]) {
    const shelf = makeBox(shvsBoxW, 0.12, 0.9, mats.timber, 4);
    shelf.position.set(shvsCenterX, sy, 23.22);
    root.add(shelf);
  }
  for (const sx of [shvsCenterX - shvsBoxW * 0.5 + 0.06, shvsCenterX + shvsBoxW * 0.5 - 0.06]) {
    const side = makeBox(0.12, 6.55, 0.9, mats.timber, 4);
    side.position.set(sx, 4.15, 23.22);
    root.add(side);
  }
  // Notional books/archival binders on the shelves
  const bookColors = [mats.forestGreen, mats.exhibitGraphic, mats.flatFascia, mats.plaqueGold];
  for (let row = 0; row < 3; row++) {
    const baseY = 2.56 + row * 1.6;
    for (let b = 0; b < 6; b++) {
      const bh = 0.72 + ((row + b) % 3) * 0.14;
      const book = makeBox(0.22, bh, 0.55, bookColors[(row + b) % bookColors.length], 2);
      book.position.set(shvsCenterX - 1.25 + b * 0.48, baseY + bh * 0.5, shvsBackZ + 0.38);
      root.add(book);
    }
  }

  // 8'-0" Ceilings over Vestibule (Z=0..8.0) and Stairwell Loft Deck (Z=8.0..23.9)
  // Placed in roofGroup so Cutaway Roof reveals Vestibule & Stairs cleanly from overhead
  const vestibuleCeiling = makeBox(12.8, 0.25, 7.6, mats.drywall, 4);
  vestibuleCeiling.position.set(31.0, 8.625, 4.1);
  roofGroup.add(vestibuleCeiling);

  const stairwellLoftDeck = makeBox(4.6, 0.35, 15.6, mats.pineFloor, 4);
  stairwellLoftDeck.position.set(35.05, 8.675, 15.9);
  roofGroup.add(stairwellLoftDeck);
  const stairwellCeilingUnderside = makeBox(4.5, 0.1, 15.5, mats.drywall, 4);
  stairwellCeilingUnderside.position.set(35.05, 8.48, 15.9);
  roofGroup.add(stairwellCeilingUnderside);

  // Static museum display pedestals on the open stairwell loft (viewed from Exhibit floor level)
  for (const lz of [12.8, 19.0]) {
    const ped = makeBox(1.8, 2.2, 1.8, mats.timber, 4);
    ped.position.set(35.0, 8.85 + 1.1, lz);
    const vitrine = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.6), mats.glass);
    vitrine.position.set(35.0, 8.85 + 2.85, lz);
    const artifact = makeBox(0.9, 0.55, 0.7, mats.plaqueGold, 2);
    artifact.position.set(35.0, 8.85 + 2.48, lz);
    roofGroup.add(ped, vitrine, artifact);
  }

  // Small Duct Chase in NE corner of Lecture/Demonstration Area (X=21.75..23.75, Z=23.9..27.2)
  const ductChase = makeBox(2.0, DIM.flatCeilingY - DIM.slabY, 3.3, mats.drywall, 4);
  ductChase.position.set(22.75, (DIM.slabY + DIM.flatCeilingY) * 0.5, DIM.northWingEndZ + 1.65);
  root.add(ductChase);

  // Lecture/Demo <-> Lobby East Wall (X=23.75, Z=23.9..34.6):
  //   - Solid behind duct chase (Z=23.9..27.2)
  //   - 3'-6" x 7'-0" Glass door #1 hinged on NORTH (left) jamb, opening outward (East) into Lobby (Z=27.2..30.7)
  //   - Matching 7'-0" clear glass sidelite extending South to NW corner of Restroom (Z=30.7..34.6)
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.northWingEndZ, x1: 23.75, z1: DIM.lobbyEndZ,
    y0: DIM.slabY, y1: DIM.flatCeilingY,
    thickness: 0.42,
    matExterior: mats.drywall, matInterior: mats.drywall,
    openings: [
      { u0: 3.3, u1: 6.8, v0: DIM.slabY, v1: 7.5 },   // Glass door opening outward to Lobby
      { u0: 6.8, u1: 10.7, v0: DIM.slabY, v1: 7.5 },  // 7'-0" Glass wall connecting to NW corner of Restroom
    ],
  });
  const lectureLobbyDoor = createDoor({ w: 3.5, h: 7.0, hasGlass: true, dividedLites: false, openAngle: 0.65, mats });
  lectureLobbyDoor.position.set(23.75, DIM.slabY, DIM.northWingEndZ + 5.05);
  lectureLobbyDoor.rotation.y = -Math.PI * 0.5; // hinge at North (left) side, swings East into Lobby
  root.add(lectureLobbyDoor);

  const lectureLobbyGlass = createInteriorGlassWall({ w: 3.9, h: 7.0, dividedLites: false, mats });
  lectureLobbyGlass.position.set(23.75, DIM.slabY, DIM.northWingEndZ + 8.75);
  lectureLobbyGlass.rotation.y = -Math.PI * 0.5;
  root.add(lectureLobbyGlass);

  // Restrooms North Wall (Z=34.6, X=23.75..37.5) — re-centered 6'-6" x 7'-10" restrooms
  // Lower tier (Y=0.5..10.0) drywall inside Lobby/Restrooms with 2 inward-opening 3'-0" doors
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.lobbyEndZ, x1: 37.5, z1: DIM.lobbyEndZ,
    y0: DIM.slabY, y1: DIM.flatCeilingY,
    thickness: 0.42,
    matExterior: mats.drywall, matInterior: mats.drywall,
    openings: [
      { u0: 3.55, u1: 6.55, v0: DIM.slabY, v1: 7.5 },   // Left restroom door (#6)
      { u0: 10.35, u1: 13.35, v0: DIM.slabY, v1: 7.5 }, // Right restroom door (#6)
    ],
  });
  // Upper tier (Y=10.0..12.88) closes the gap between Flat Roof (11.15) and East Wing North Gable (12.88)
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.lobbyEndZ, x1: 37.5, z1: DIM.lobbyEndZ,
    y0: DIM.flatCeilingY, y1: DIM.gableEaveY,
    thickness: 0.45,
    matExterior: mats.siding, matInterior: mats.drywall,
    flipFaces: true,
  });
  // Both restroom doors hinged on their East (right) jambs, swinging inward (South)
  const rrDoor1 = createDoor({ w: 3.0, h: 7.0, openAngle: -0.45, mats });
  rrDoor1.position.set(23.75 + 5.05, DIM.slabY, DIM.lobbyEndZ);
  rrDoor1.rotation.y = Math.PI;
  const rrDoor2 = createDoor({ w: 3.0, h: 7.0, openAngle: -0.45, mats });
  rrDoor2.position.set(23.75 + 11.85, DIM.slabY, DIM.lobbyEndZ);
  rrDoor2.rotation.y = Math.PI;
  root.add(rrDoor1, rrDoor2);

  // Restroom center divider (X=30.75, Z=34.6..42.6) & South wall (Z=42.6, X=23.75..37.5) up to Loft Floor (Y=9.5)
  addWallWithOpenings(root, {
    x0: 30.75, z0: DIM.lobbyEndZ, x1: 30.75, z1: DIM.restroomEndZ,
    y0: DIM.slabY, y1: 9.5, thickness: 0.35,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.restroomEndZ, x1: 37.5, z1: DIM.restroomEndZ,
    y0: DIM.slabY, y1: 9.5, thickness: 0.42,
    matExterior: mats.drywall, matInterior: mats.drywall,
  });

  // Lecture/Demo <-> Restrooms & Catering Kitchen wall (X=23.75, Z=34.6..54.67)
  // Lower tier (0.5..10.0): interior drywall both sides + Kitchen door; Upper tier (10.0..12.6): siding outside above Flat Roof, drywall inside
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.lobbyEndZ, x1: 23.75, z1: 54.67,
    y0: DIM.slabY, y1: DIM.flatCeilingY,
    thickness: 0.45,
    matExterior: mats.drywall, matInterior: mats.drywall,
    openings: [
      { u0: 15.5, u1: 18.8, v0: DIM.slabY, v1: 7.5 }, // kitchen entry door
    ],
  });
  addWallWithOpenings(root, {
    x0: 23.75, z0: DIM.lobbyEndZ, x1: 23.75, z1: 54.67,
    y0: DIM.flatCeilingY, y1: 12.6,
    thickness: 0.45,
    matExterior: mats.siding, matInterior: mats.drywall,
  });
  const kitchenDoor = createDoor({ w: 3.3, h: 7.0, openAngle: 0.55, mats });
  kitchenDoor.position.set(23.75, DIM.slabY, DIM.lobbyEndZ + 17.15);
  kitchenDoor.rotation.y = Math.PI * 0.5;
  root.add(kitchenDoor);

  // =========================================================
  // 6. EXPOSED TIMBER TRUSSES & RESTROOM LOFT ACCESS
  // =========================================================
  // Orientation Space trusses (A101 bays: 8'-6", 8'-0", 8'-0" -> X=8.5, 16.5, 24.5)
  for (const tx of [8.5, 16.5, 24.5]) {
    const truss = createTimberTruss(nSpan, nPeak, mats.timber);
    truss.position.set(tx, DIM.gableEaveY - 0.35, nMidZ);
    root.add(truss);
  }

  // Catering Kitchen exposed beam trusses (vaulted 12:12 East Wing ceiling, spanning East-West)
  for (const kz of [46.5, 50.8]) {
    const kTruss = createTimberTruss(eastWingSpan, eastWingPeak, mats.timber);
    kTruss.position.set(30.75, DIM.gableEaveY - 0.35, kz);
    kTruss.rotation.y = Math.PI * 0.5;
    root.add(kTruss);
  }

  // Open Loft Deck above Restrooms (Y=9.5, Z=34.6..42.6, X=23.75..37.5), accessible from Kitchen
  // Placed in roofGroup so Cutaway Roof reveals the restrooms cleanly from overhead
  const restroomLoftDeck = makeBox(13.5, 0.35, 7.8, mats.timber, 4);
  restroomLoftDeck.position.set(30.65, 9.5, (DIM.lobbyEndZ + DIM.restroomEndZ) * 0.5);
  roofGroup.add(restroomLoftDeck);

  // Mezzanine safety railing along South edge of Restroom Loft overlooking Catering Kitchen (with ladder opening at East)
  const loftRail = makeBox(10.5, 0.22, 0.22, mats.timber, 4);
  loftRail.position.set(29.2, 12.6, DIM.restroomEndZ - 0.15);
  roofGroup.add(loftRail);
  for (const rx of [24.3, 27.6, 30.9, 34.3]) {
    const post = makeBox(0.22, 3.0, 0.22, mats.timber, 4);
    post.position.set(rx, 11.1, DIM.restroomEndZ - 0.15);
    roofGroup.add(post);
  }

  // Kitchen-to-Loft wooden access ladder (East side of Z=42.6 opening)
  // Foot on Kitchen floor at Z=44.75 (Y=0.5), top resting at Loft edge Z=42.75 (Y=9.5)
  const ladderRise = 9.0;
  const ladderRun = 2.0;
  const ladderLen = Math.hypot(ladderRun, ladderRise);
  const ladderTilt = -Math.atan2(ladderRun, ladderRise); // top leans North (-Z) to loft edge
  for (const lx of [35.4, 36.8]) {
    const rail = makeBox(0.14, ladderLen, 0.24, mats.timber, 4);
    rail.position.set(lx, DIM.slabY + ladderRise * 0.5, DIM.restroomEndZ + 1.15);
    rail.rotation.x = ladderTilt;
    root.add(rail);
  }
  for (let r = 1; r <= 8; r++) {
    const t = r / 9;
    const rung = makeBox(1.4, 0.12, 0.14, mats.timber, 4);
    rung.position.set(
      36.1,
      DIM.slabY + t * ladderRise,
      DIM.restroomEndZ + 2.15 - t * ladderRun
    );
    root.add(rung);
  }

  // =========================================================
  // 7. ROOFS, OVERHANGS & GUTTERS (A103, A201, A202, PDF 2)
  // =========================================================

  // 7a. North Porch + Vestibule Shed Roof (3:12 pitch, X=-0.8..38.55, Z=-0.9..8.2)
  // Seated cleanly on top of the Porch Beam (Y=9.39 at Z=0.38 -> Y=9.07 at Z=-0.9)
  addPitchedSlope(roofGroup, {
    widthX: 39.35,
    runZ: 9.1,
    riseY: 9.1 * (3 / 12),
    pitchAxis: 'z',
    origin: new THREE.Vector3(18.88, 9.48, -0.9),
    dirSign: 1,
    mats,
  });

  // 7b. North Wing 12:12 Gable Roof (ridge E-W at Z=16.19, X=-1.0..38.75)
  const nHalfRun = nSpan * 0.5 + 1.0; // include 1'-0" eave overhang
  const nSlopeRise = nHalfRun; // 12:12 pitch
  const nEaveY = DIM.northWingRidgeY - nSlopeRise;
  addPitchedSlope(roofGroup, {
    widthX: 39.75,
    runZ: nHalfRun,
    riseY: nSlopeRise,
    pitchAxis: 'z',
    origin: new THREE.Vector3(18.88, nEaveY, nMidZ - nHalfRun),
    dirSign: 1,
    mats,
  });
  addPitchedSlope(roofGroup, {
    widthX: 39.75,
    runZ: nHalfRun,
    riseY: nSlopeRise,
    pitchAxis: 'z',
    origin: new THREE.Vector3(18.88, nEaveY, nMidZ + nHalfRun),
    dirSign: -1,
    mats,
  });

  // 7c. East Wing 12:12 Gable Roof (ridge N-S at X=30.75, Z=33.9..55.67)
  const eHalfRun = eastWingSpan * 0.5 + 1.0; // 8.0' with 1'-0" overhang
  const eSlopeRise = eHalfRun; // 12:12 pitch
  const eEaveY = DIM.eastWingRidgeY - eSlopeRise;
  const eStartZ = DIM.lobbyEndZ - 0.7;
  const eLengthZ = 55.67 - eStartZ;
  const eMidZ = (55.67 + eStartZ) * 0.5;
  addPitchedSlope(roofGroup, {
    widthX: eLengthZ,
    runZ: eHalfRun,
    riseY: eSlopeRise,
    pitchAxis: 'x',
    origin: new THREE.Vector3(30.75 - eHalfRun, eEaveY, eMidZ),
    dirSign: 1,
    mats,
  });
  addPitchedSlope(roofGroup, {
    widthX: eLengthZ,
    runZ: eHalfRun,
    riseY: eSlopeRise,
    pitchAxis: 'x',
    origin: new THREE.Vector3(30.75 + eHalfRun, eEaveY, eMidZ),
    dirSign: -1,
    mats,
  });

  // 7d. Flat Roof over Lecture/Demo + Lobby (4'-0" cantilevered overhang on West, South & East Lobby)
  const flatMainStartZ = DIM.northWingEndZ + 0.25; // start flush at South face of Exhibition dividing wall
  const flatMainW = 23.75 - -4.0; // 27.75' (X=-4.0..23.75)
  const flatMainD = 58.67 - flatMainStartZ;
  const flatRoofH = DIM.flatFasciaTopY - DIM.flatFasciaBottomY;
  const flatMain = makeBox(flatMainW, flatRoofH, flatMainD, mats.flatFascia, 6);
  flatMain.position.set(-4.0 + flatMainW * 0.5, (DIM.flatFasciaBottomY + DIM.flatFasciaTopY) * 0.5, flatMainStartZ + flatMainD * 0.5);
  roofGroup.add(flatMain);

  // Flat Roof white soffit & interior ceiling under Lecture/Demo
  const flatSoffit = makeBox(flatMainW - 0.3, 0.14, flatMainD - 0.3, mats.trimWhite, 6);
  flatSoffit.position.set(-4.0 + flatMainW * 0.5, DIM.flatFasciaBottomY - 0.02, flatMainStartZ + flatMainD * 0.5);
  roofGroup.add(flatSoffit);

  // Flat Roof Lobby East Extension (X=23.75..41.75, Z=24.15..34.6 — includes 4'-0" East entrance overhang)
  const lobbyRoofStartZ = DIM.northWingEndZ + 0.25;
  const lobbyRoofD = DIM.lobbyEndZ - lobbyRoofStartZ;
  const lobbyRoofW = 18.0; // 14'-0" building width + 4'-0" East overhang
  const flatLobby = makeBox(lobbyRoofW, flatRoofH, lobbyRoofD, mats.flatFascia, 6);
  flatLobby.position.set(23.75 + lobbyRoofW * 0.5, (DIM.flatFasciaBottomY + DIM.flatFasciaTopY) * 0.5, lobbyRoofStartZ + lobbyRoofD * 0.5);
  roofGroup.add(flatLobby);

  const flatLobbySoffit = makeBox(lobbyRoofW - 0.2, 0.14, lobbyRoofD - 0.2, mats.trimWhite, 6);
  flatLobbySoffit.position.set(23.75 + lobbyRoofW * 0.5, DIM.flatFasciaBottomY - 0.02, lobbyRoofStartZ + lobbyRoofD * 0.5);
  roofGroup.add(flatLobbySoffit);

  // 7e. Forest-Green Half-Round Gutters & Downspouts (matching Renderings & A103)
  const gutterSpecs = [
    { x: 18.88, y: 9.35, z: -0.98, len: 39.4, rotY: 0 }, // North Porch gutter
    { x: 18.88, y: nEaveY - 0.1, z: nMidZ - nHalfRun - 0.1, len: 39.8, rotY: 0 }, // North Gable N gutter
    { x: 18.88, y: nEaveY - 0.1, z: nMidZ + nHalfRun + 0.1, len: 39.8, rotY: 0 }, // North Gable S gutter
    { x: 30.75 + eHalfRun + 0.1, y: eEaveY - 0.1, z: eMidZ, len: eLengthZ, rotY: Math.PI * 0.5 }, // East Wing E gutter
  ];
  for (const gs of gutterSpecs) {
    const gut = makeBox(gs.len, 0.28, 0.28, mats.forestGreen, 4);
    gut.position.set(gs.x, gs.y, gs.z);
    gut.rotation.y = gs.rotY;
    roofGroup.add(gut);
  }
  // Corner downspouts
  for (const [dx, dz, h] of [
    [0.15, 7.9, 11.8],
    [37.65, 7.9, 11.8],
    [37.65, 54.5, 11.8],
  ]) {
    const ds = makeBox(0.22, h, 0.22, mats.forestGreen, 4);
    ds.position.set(dx, h * 0.5, dz);
    roofGroup.add(ds);
  }

  root.add(roofGroup);

  return {
    group: root,
    roofGroup,
    bifolds,
    setRoofCutaway(cutaway) {
      roofGroup.visible = !cutaway;
    },
    setBifoldsOpen(open) {
      for (const b of bifolds) b.setOpen(open ? 1 : 0);
    },
    setBasementXRay(enabled) {
      for (const s of firstFloorSlabs) {
        s.material.transparent = enabled;
        s.material.opacity = enabled ? 0.24 : 1.0;
        s.material.needsUpdate = true;
      }
    },
    setClassroomWallText(text) {
      renderClassroomWallText(text);
    },
  };
}
