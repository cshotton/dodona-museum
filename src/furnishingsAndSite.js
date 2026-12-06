import * as THREE from 'three';
import { DIM } from './buildingSpec.js';

function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createChair(woodMat, frameMat) {
  const g = new THREE.Group();
  // Seat
  const seat = box(1.45, 0.1, 1.45, woodMat);
  seat.position.y = 1.45;
  // Backrest
  const back = box(1.42, 1.1, 0.1, woodMat);
  back.position.set(0, 2.35, 0.68);
  back.rotation.x = 0.08;
  // 4 legs
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.62, 0.62]) {
      const leg = box(0.09, 1.45, 0.09, frameMat);
      leg.position.set(lx, 0.725, lz);
      g.add(leg);
    }
  }
  g.add(seat, back);
  return g;
}

function createExhibitCase(mats) {
  const g = new THREE.Group();
  // Pedestal base
  const base = box(3.6, 3.0, 2.2, mats.timber);
  base.position.y = 1.5;
  // Glass vitrine hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 2.0), mats.glass);
  hood.position.y = 3.9;
  // Trim cap
  const trim = box(3.5, 0.12, 2.1, mats.forestGreen);
  trim.position.y = 3.04;
  // Miniature display artifact & brass plaque inside
  const artifact = box(1.4, 0.45, 0.9, mats.plaqueGold);
  artifact.position.set(-0.5, 3.3, 0);
  const doc = box(1.1, 0.08, 1.3, mats.trimWhite);
  doc.position.set(0.8, 3.12, 0);
  doc.rotation.y = 0.15;
  g.add(base, trim, hood, artifact, doc);
  return g;
}

function createExhibitPanel(w, h, mats) {
  const g = new THREE.Group();
  const frame = box(w + 0.25, h + 0.25, 0.14, mats.forestGreen);
  const board = box(w, h, 0.18, mats.exhibitGraphic);
  const headerStripe = box(w - 0.4, 0.22, 0.22, mats.plaqueGold);
  headerStripe.position.y = h * 0.32;
  g.add(frame, board, headerStripe);
  return g;
}

function createEvergreenTree(height, scaleR = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x244628, roughness: 0.88 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, height * 0.25, 7), trunkMat);
  trunk.position.y = height * 0.125;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const coneR = (4.8 * (1 - t * 0.68)) * scaleR;
    const coneH = height * 0.34;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 9), pineMat);
    cone.position.y = height * (0.26 + t * 0.62);
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  return g;
}

function createDeciduousTree(height, leafColor) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x524134, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, height * 0.45, 8), trunkMat);
  trunk.position.y = height * 0.225;
  trunk.castShadow = true;
  g.add(trunk);

  const blobs = [
    [0, height * 0.68, 0, height * 0.28],
    [-height * 0.15, height * 0.58, height * 0.12, height * 0.21],
    [height * 0.16, height * 0.6, -height * 0.1, height * 0.22],
    [0, height * 0.78, height * 0.12, height * 0.19],
  ];
  for (const [bx, by, bz, r] of blobs) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    crown.position.set(bx, by, bz);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  }
  return g;
}

function createBoxwood(radius = 1.35) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x2f5429, roughness: 0.9 });
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 2), mat);
  m.scale.set(1.1, 0.82, 1.1);
  m.position.y = radius * 0.65;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createParkBench(mats) {
  const g = new THREE.Group();
  const seat = box(5.0, 0.18, 1.6, mats.timber);
  seat.position.y = 1.5;
  const back = box(5.0, 1.0, 0.16, mats.timber);
  back.position.set(0, 2.25, -0.7);
  back.rotation.x = -0.15;
  for (const lx of [-2.1, 2.1]) {
    const leg = box(0.22, 1.5, 1.4, mats.steel);
    leg.position.set(lx, 0.75, 0);
    g.add(leg);
  }
  g.add(seat, back);
  return g;
}

export function buildFurnitureAndSite(mats) {
  const furnitureGroup = new THREE.Group();
  const siteGroup = new THREE.Group();
  const pathLights = [];

  // =========================================================
  // 1. NOTIONAL INTERIOR FURNITURE & EXHIBITS
  // =========================================================

  // 1a. Lecture / Demonstration Area: 30 lecture chairs + lectern + AV screen
  const screen = box(10.0, 5.5, 0.16, mats.exhibitGraphic);
  screen.position.set(6.8, 5.8, DIM.northWingEndZ + 0.28);
  const screenFrame = box(10.4, 5.9, 0.1, mats.steel);
  screenFrame.position.set(6.8, 5.8, DIM.northWingEndZ + 0.23);
  furnitureGroup.add(screen, screenFrame);

  // Lectern / Podium
  const podium = box(2.4, 3.8, 1.8, mats.timber);
  podium.position.set(11.0, DIM.slabY + 1.9, 27.2);
  furnitureGroup.add(podium);

  // 5 rows x 6 chairs = 30 chairs facing North (matching SW rendering density)
  const chairXCols = [3.2, 5.6, 8.0, 13.8, 16.2, 18.6];
  const chairZRows = [32.5, 36.2, 39.9, 43.6, 47.3];
  for (const rz of chairZRows) {
    for (const cx of chairXCols) {
      const ch = createChair(mats.chairWood, mats.steel);
      ch.position.set(cx, DIM.slabY, rz);
      furnitureGroup.add(ch);
    }
  }

  // 1b. Orientation / Exhibition Space (31'-8" x 14'-10"): glass display cases & wall panels
  const case1 = createExhibitCase(mats);
  case1.position.set(8.5, DIM.slabY, 15.8);
  const case2 = createExhibitCase(mats);
  case2.position.set(16.5, DIM.slabY, 15.8);
  const case3 = createExhibitCase(mats);
  case3.position.set(24.5, DIM.slabY, 15.8);
  furnitureGroup.add(case1, case2, case3);

  // Historical exhibit panels along North & South walls
  for (const px of [5.5, 12.5, 19.5]) {
    const pNorth = createExhibitPanel(4.2, 3.2, mats);
    pNorth.position.set(px, 5.2, 8.38);
    furnitureGroup.add(pNorth);
  }
  const pSouth = createExhibitPanel(6.5, 3.5, mats);
  pSouth.position.set(8.5, 5.2, DIM.northWingEndZ - 0.62);
  furnitureGroup.add(pSouth);

  // 1c. Welcome Lobby: kept open per A101 (no reception desk or bench)

  // 1d. Catering Kitchen (per A101): North wall REFR + 2'-0" counter/sinks + floor-level Material Lift (9'-6" x 4'-6")
  const fridge = box(2.6, 6.8, 2.2, mats.stainless);
  fridge.position.set(25.3, DIM.slabY + 3.4, DIM.restroomEndZ + 1.3);
  const northCounter = box(10.5, 3.0, 2.0, mats.stainless);
  northCounter.position.set(32.0, DIM.slabY + 1.5, DIM.restroomEndZ + 1.2);
  // Flush floor-level Material Lift platform + safety curb (9'-6" x 4'-6")
  const liftPlate = box(9.5, 0.14, 4.5, mats.steel);
  liftPlate.position.set(31.2, DIM.slabY + 0.06, 51.3);
  const liftCurb = box(9.7, 0.24, 4.7, mats.concrete);
  liftCurb.position.set(31.2, DIM.slabY + 0.02, 51.3);
  furnitureGroup.add(fridge, northCounter, liftCurb, liftPlate);

  // 1e. Restrooms (re-centered 6'-6" x 7'-10" each, X=23.75..37.5) & Drinking Fountains (DF)
  for (const wallX of [24.0, 31.0]) {
    const sink = box(1.4, 0.8, 1.8, mats.trimWhite);
    sink.position.set(wallX + 0.7, 2.8, DIM.lobbyEndZ + 1.8);
    const mirror = box(0.1, 2.6, 1.6, mats.stainless);
    mirror.position.set(wallX + 0.08, 4.8, DIM.lobbyEndZ + 1.8);
    const toilet = box(2.2, 1.5, 1.4, mats.trimWhite);
    toilet.position.set(wallX + 1.2, DIM.slabY + 0.75, DIM.restroomEndZ - 1.5);
    furnitureGroup.add(sink, mirror, toilet);
  }
  for (const dfx of [31.5, 32.8]) {
    const df = box(1.0, 0.9, 1.1, mats.stainless);
    df.position.set(dfx, 2.8, DIM.lobbyEndZ - 0.65);
    furnitureGroup.add(df);
  }

  // =========================================================
  // 2. NOTIONAL LANDSCAPING & SITE (Matching Renderings)
  // =========================================================

  // Ground Lawn (4 strips framing the basement footprint X=0.4..37.35, Z=8.4..54.25 so grass never cuts into basement)
  const addLawnStrip = (x0, x1, z0, z1) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const mat = mats.grass.clone();
    mat.map = mats.grass.map.clone();
    mat.map.repeat.set(w / 12, d / 12);
    mat.map.needsUpdate = true;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    strip.rotation.x = -Math.PI * 0.5;
    strip.position.set((x0 + x1) * 0.5, -0.02, (z0 + z1) * 0.5);
    strip.receiveShadow = true;
    siteGroup.add(strip);
  };
  addLawnStrip(-160, 200, -150, 0.0);       // North of building
  addLawnStrip(-160, 200, 54.67, 210);     // South of basement
  addLawnStrip(-160, 0.0, 0.0, 54.67);     // West of building
  addLawnStrip(37.75, 200, 0.0, 54.67);    // East of building

  // Exterior Brick Walkways (East Entrance Walk, North-East Spur, South-East Spur, North Porch Walk)
  const addWalk = (x0, x1, z0, z1) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const mat = mats.brickPaver.clone();
    const walk = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), mat);
    // Scale UVs
    const uv = walk.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * w) / 4, (uv.getY(i) * d) / 4);
    }
    walk.position.set((x0 + x1) * 0.5, 0.03, (z0 + z1) * 0.5);
    walk.receiveShadow = true;
    siteGroup.add(walk);
  };

  addWalk(37.75, 43.0, 23.9, 49.0); // East brick walkway flush against Lobby, Restrooms & Kitchen door
  addWalk(37.75, 76, 25.5, 31.5); // East entry walk
  addWalk(43, 48.5, -24, 25.5); // North-East walkway
  addWalk(43, 48.5, 31.5, 78); // South-East walkway
  addWalk(8.5, 43, -5.5, 0); // North Porch walkway connecting East path

  // Foundation Boxwood Shrubs (matching Renderings 1 & 2)
  const shrubPositions = [
    // Along North Porch & Vestibule
    [-2.0, -2.0], [3.5, -2.0], [23.8, -1.8], [27.0, -1.8], [32.5, -1.8], [36.2, -1.8],
    // Along East Wall (North Wing & Catering Kitchen)
    [39.5, 2.5], [39.5, 6.2], [39.5, 10.0], [39.5, 14.0], [39.5, 18.0], [39.5, 21.8],
    [39.5, 51.5], [39.5, 54.8],
    // Along South Catering Kitchen Wall
    [35.8, 56.5], [32.5, 56.5], [28.2, 56.5], [25.2, 56.5],
    // Along West Wall of Exhibition Space (north of barn doors)
    [-1.8, 9.8], [-1.8, 12.2], [-1.8, 20.5],
  ];
  for (const [sx, sz] of shrubPositions) {
    const bush = createBoxwood(1.28);
    bush.position.set(sx, 0, sz);
    siteGroup.add(bush);
  }

  // Park Benches along East Walk (facing inward toward Z=25.5..31.5 entry walkway)
  const bench1 = createParkBench(mats);
  bench1.position.set(49.5, 0.05, 22.8);
  bench1.rotation.y = 0;
  const bench2 = createParkBench(mats);
  bench2.position.set(49.5, 0.05, 34.0);
  bench2.rotation.y = Math.PI;
  siteGroup.add(bench1, bench2);

  // Low Path Bollard Lights
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x264830, roughness: 0.5 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4aa,
    emissive: 0xffb84d,
    emissiveIntensity: 0.25,
  });
  for (const [lx, lz] of [
    [42.2, 25.0], [54.0, 25.0], [66.0, 25.0],
    [42.2, 32.0], [54.0, 32.0], [66.0, 32.0],
    [42.2, 6.0], [44.0, 49.5],
  ]) {
    const post = box(0.35, 2.4, 0.35, bollardMat);
    post.position.set(lx, 1.2, lz);
    const cap = box(0.45, 0.45, 0.45, bulbMat);
    cap.position.set(lx, 2.55, lz);
    siteGroup.add(post, cap);

    const pt = new THREE.PointLight(0xffcb7d, 0, 18, 1.8);
    pt.position.set(lx, 2.9, lz);
    siteGroup.add(pt);
    pathLights.push(pt);
  }

  // Tall Evergreen Pines (North-West & North backdrop, matching Renderings 1 & 2)
  const evergreens = [
    [-22, -26, 36, 1.2], [-8, -34, 42, 1.3], [8, -38, 38, 1.1],
    [-30, -6, 32, 1.05], [-34, 14, 34, 1.1], [26, -32, 35, 1.15],
  ];
  for (const [tx, tz, th, sc] of evergreens) {
    const tree = createEvergreenTree(th, sc);
    tree.position.set(tx, 0, tz);
    siteGroup.add(tree);
  }

  // Deciduous Shade & Autumn-Foliage Trees (East, South-West & Perimeter, clear of tour camera sightlines)
  const deciduous = [
    [54, -22, 28, 0xc75126], // Autumn maple (NE)
    [68, -14, 24, 0xd46a29], // Autumn orange (NE)
    [76, 6, 26, 0x3b6930],   // Deep green oak (East perimeter)
    [68, 46, 30, 0x457335],  // SE green oak
    [56, 66, 25, 0xc45828],  // SE autumn maple
    [-34, 34, 28, 0x3e6a31], // SW shade tree (left of SW view, matches Rendering 2)
    [-46, 66, 26, 0x4a7738], // Far SW foreground shade (clear of Stop 1)
    [32, 88, 28, 0x3d6730],  // South lawn oak (clear of Stop 1 & 9)
  ];
  for (const [tx, tz, th, col] of deciduous) {
    const tree = createDeciduousTree(th, col);
    tree.position.set(tx, 0, tz);
    siteGroup.add(tree);
  }

  return {
    furnitureGroup,
    siteGroup,
    pathLights,
    bulbMat,
    setFurnitureVisible(v) {
      furnitureGroup.visible = v;
    },
  };
}
