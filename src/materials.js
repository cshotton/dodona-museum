import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMaterials() {
  // 1. Vertical Board-and-Batten Siding (warm heritage off-white)
  const { canvas: bbCanvas, ctx: bbCtx } = makeCanvas(512, 512);
  bbCtx.fillStyle = '#ebe8df';
  bbCtx.fillRect(0, 0, 512, 512);
  const numBoards = 8;
  const step = 512 / numBoards;
  for (let i = 0; i < numBoards; i++) {
    const x = i * step;
    // subtle wood-tone variation per board
    const shade = 232 + ((i * 7) % 7) - 3;
    bbCtx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 10})`;
    bbCtx.fillRect(x, 0, step, 512);
    // batten strip shadow + raised strip
    bbCtx.fillStyle = 'rgba(55, 53, 46, 0.34)';
    bbCtx.fillRect(x - 2.5, 0, 3.5, 512);
    bbCtx.fillStyle = '#f5f3ec';
    bbCtx.fillRect(x + 1, 0, 9, 512);
    bbCtx.fillStyle = 'rgba(65, 62, 54, 0.36)';
    bbCtx.fillRect(x + 10, 0, 3.5, 512);
  }
  const bbTex = toTexture(bbCanvas, 2, 2, true);

  // 2. Standing-Seam Metal Roof (copper / barn-rust terracotta)
  const { canvas: roofCanvas, ctx: roofCtx } = makeCanvas(512, 512);
  roofCtx.fillStyle = '#8b4332';
  roofCtx.fillRect(0, 0, 512, 512);
  const pans = 10;
  const panW = 512 / pans;
  for (let i = 0; i < pans; i++) {
    const x = i * panW;
    const grad = roofCtx.createLinearGradient(x, 0, x + panW, 0);
    grad.addColorStop(0, '#783728');
    grad.addColorStop(0.15, '#954b38');
    grad.addColorStop(0.85, '#8a4231');
    grad.addColorStop(1, '#682d20');
    roofCtx.fillStyle = grad;
    roofCtx.fillRect(x, 0, panW, 512);
    // Standing seam ridge
    roofCtx.fillStyle = '#b4624c';
    roofCtx.fillRect(x, 0, 3.5, 512);
    roofCtx.fillStyle = '#4e2016';
    roofCtx.fillRect(x + 3.5, 0, 2.5, 512);
  }
  const roofTex = toTexture(roofCanvas, 1.5, 1.5, true);

  // 3. Running-bond Red Brick Pavers (interior & exterior walkways)
  const { canvas: brickCanvas, ctx: brickCtx } = makeCanvas(512, 512);
  brickCtx.fillStyle = '#9b8d80'; // mortar
  brickCtx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const cols = 8;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  const palette = ['#9b4734', '#8b3d2c', '#a8523d', '#7c3627', '#944331', '#a04d39'];
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const color = palette[(r * 5 + c * 3 + 100) % palette.length];
      brickCtx.fillStyle = color;
      brickCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
    }
  }
  const brickTex = toTexture(brickCanvas, 1, 1, true);

  // 4. Warm Fired-Clay Terra Cotta Tile (Vestibule, Entryway/Lobby, Stair Hall, Kitchen)
  const { canvas: tileCanvas, ctx: tileCtx } = makeCanvas(512, 512);
  tileCtx.fillStyle = '#6f6156'; // grout joints
  tileCtx.fillRect(0, 0, 512, 512);
  const tGrid = 8; // 8x8 tiles per 4' repeat = 6"x6" quarry tiles
  const tSize = 512 / tGrid;
  const terraPalette = [
    [186, 102, 68],
    [176, 94, 61],
    [194, 110, 74],
    [168, 88, 57],
    [182, 99, 65],
  ];
  for (let r = 0; r < tGrid; r++) {
    for (let c = 0; c < tGrid; c++) {
      const [tr, tg, tb] = terraPalette[(r * 5 + c * 3) % terraPalette.length];
      tileCtx.fillStyle = `rgb(${tr}, ${tg}, ${tb})`;
      tileCtx.fillRect(c * tSize + 2.5, r * tSize + 2.5, tSize - 5, tSize - 5);
      // Subtle kiln edge highlight
      tileCtx.strokeStyle = 'rgba(235, 165, 130, 0.16)';
      tileCtx.lineWidth = 1.5;
      tileCtx.strokeRect(c * tSize + 3.5, r * tSize + 3.5, tSize - 7, tSize - 7);
    }
  }
  const terraTileTex = toTexture(tileCanvas, 1, 1, true);

  // 4b. Warm Heart-Pine Plank Floor (Orientation/Exhibition Space & Lecture/Classroom)
  const { canvas: pineCanvas, ctx: pineCtx } = makeCanvas(512, 512);
  pineCtx.fillStyle = '#c89b62';
  pineCtx.fillRect(0, 0, 512, 512);
  const numPlanks = 8; // 8 planks per 4' repeat = 6" wide boards
  const plankH = 512 / numPlanks;
  const pineTones = ['#cca067', '#c29359', '#d2a76f', '#bc8d53', '#c89a60', '#d0a36a'];
  for (let p = 0; p < numPlanks; p++) {
    const py = p * plankH;
    pineCtx.fillStyle = pineTones[(p * 3 + 1) % pineTones.length];
    pineCtx.fillRect(0, py, 512, plankH);

    // Fine wood grain lines along board length
    for (let g = 0; g < 10; g++) {
      const gy = py + 4 + ((g * 6) % (plankH - 6));
      pineCtx.fillStyle = g % 2 === 0 ? 'rgba(130, 82, 36, 0.14)' : 'rgba(242, 205, 148, 0.16)';
      pineCtx.fillRect(0, gy, 512, 1.5);
    }

    // Staggered butt joint per plank
    const jointX = ((p * 173 + 90) % 440) + 36;
    pineCtx.fillStyle = 'rgba(78, 48, 22, 0.52)';
    pineCtx.fillRect(jointX, py, 2, plankH);

    // Subtle knot every couple of boards
    if (p % 3 === 1) {
      const kx = ((jointX + 190) % 440) + 36;
      const ky = py + plankH * 0.5;
      pineCtx.fillStyle = 'rgba(112, 68, 30, 0.34)';
      pineCtx.beginPath();
      pineCtx.ellipse(kx, ky, 7, 3.5, 0.1, 0, Math.PI * 2);
      pineCtx.fill();
    }

    // Crisp dark plank seam
    pineCtx.fillStyle = 'rgba(72, 44, 19, 0.45)';
    pineCtx.fillRect(0, py, 512, 2);
  }
  const pineFloorTex = toTexture(pineCanvas, 1, 1, true);

  // 5. Lush Grass Ground Texture
  const { canvas: grassCanvas, ctx: grassCtx } = makeCanvas(512, 512);
  grassCtx.fillStyle = '#4f7337';
  grassCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    const gShade = i % 3 === 0 ? '#5c8340' : i % 3 === 1 ? '#44652f' : '#658b47';
    grassCtx.fillStyle = gShade;
    grassCtx.fillRect(gx, gy, 3, 5);
  }
  const grassTex = toTexture(grassCanvas, 28, 28, true);

  // 6. Warm Timber Truss Wood Texture
  const { canvas: woodCanvas, ctx: woodCtx } = makeCanvas(256, 256);
  woodCtx.fillStyle = '#9a683e';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    woodCtx.fillStyle = y % 6 === 0 ? 'rgba(72, 42, 20, 0.22)' : 'rgba(190, 140, 92, 0.14)';
    woodCtx.fillRect(0, y, 256, 2);
  }
  const woodTex = toTexture(woodCanvas, 1, 1, true);

  return {
    siding: new THREE.MeshStandardMaterial({
      map: bbTex,
      roughness: 0.85,
      metalness: 0.02,
    }),
    drywall: new THREE.MeshStandardMaterial({
      color: 0xf4f1e8,
      roughness: 0.9,
      metalness: 0.0,
    }),
    trimWhite: new THREE.MeshStandardMaterial({
      color: 0xf2efe6,
      roughness: 0.72,
      metalness: 0.03,
    }),
    forestGreen: new THREE.MeshStandardMaterial({
      color: 0x264830,
      roughness: 0.55,
      metalness: 0.08,
    }),
    metalRoof: new THREE.MeshStandardMaterial({
      map: roofTex,
      roughness: 0.42,
      metalness: 0.38,
    }),
    flatFascia: new THREE.MeshStandardMaterial({
      color: 0x864431,
      roughness: 0.45,
      metalness: 0.35,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xcbe3ea,
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.1,
      reflectivity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    brickInterior: new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.82,
      metalness: 0.04,
    }),
    brickPaver: new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.88,
      metalness: 0.02,
    }),
    tileTerracotta: new THREE.MeshStandardMaterial({
      map: terraTileTex,
      roughness: 0.62,
      metalness: 0.04,
    }),
    tileKitchen: new THREE.MeshStandardMaterial({
      map: terraTileTex,
      roughness: 0.62,
      metalness: 0.04,
    }),
    pineFloor: new THREE.MeshStandardMaterial({
      map: pineFloorTex,
      roughness: 0.56,
      metalness: 0.03,
    }),
    tileRestroom: new THREE.MeshStandardMaterial({
      color: 0xd6cfc4,
      roughness: 0.55,
      metalness: 0.05,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0x8e918d,
      roughness: 0.92,
      metalness: 0.04,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x3b4045,
      roughness: 0.45,
      metalness: 0.7,
    }),
    stainless: new THREE.MeshStandardMaterial({
      color: 0xcbd0d4,
      roughness: 0.3,
      metalness: 0.82,
    }),
    timber: new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.72,
      metalness: 0.04,
    }),
    chairWood: new THREE.MeshStandardMaterial({
      color: 0xc4955e,
      roughness: 0.58,
      metalness: 0.05,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    exhibitGraphic: new THREE.MeshStandardMaterial({
      color: 0x263947,
      roughness: 0.5,
      metalness: 0.1,
    }),
    plaqueGold: new THREE.MeshStandardMaterial({
      color: 0xc9a456,
      roughness: 0.35,
      metalness: 0.75,
    }),
  };
}
