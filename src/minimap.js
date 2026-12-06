import { DIM, ROOMS } from './buildingSpec.js';

export function createMinimap(canvas) {
  const ctx = canvas.getContext('2d');
  const pad = 18;
  // Building world bounds: X [-6..44], Z [-8..62]
  const minX = -8;
  const maxX = 46;
  const minZ = -8;
  const maxZ = 64;
  const scale = Math.min(
    (canvas.width - pad * 2) / (maxX - minX),
    (canvas.height - pad * 2) / (maxZ - minZ)
  );

  const toCanvas = (x, z) => [
    pad + (x - minX) * scale,
    pad + (z - minZ) * scale,
  ];

  const drawRect = (x0, z0, x1, z1, fill, stroke) => {
    const [cx0, cz0] = toCanvas(x0, z0);
    const [cx1, cz1] = toCanvas(x1, z1);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(cx0, cz0, cx1 - cx0, cz1 - cz0);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx0, cz0, cx1 - cx0, cz1 - cz0);
    }
  };

  return function renderMinimap(camPos, camDir) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Aprons
    drawRect(-4, DIM.northWingEndZ, 0, DIM.southWallZ, 'rgba(160, 82, 61, 0.28)', 'rgba(160, 82, 61, 0.5)');
    drawRect(-4, DIM.southWallZ, 24, DIM.southApronEndZ, 'rgba(160, 82, 61, 0.28)', 'rgba(160, 82, 61, 0.5)');

    // Building zones
    drawRect(0, 0, DIM.porchEndX, 8.0, 'rgba(160, 82, 61, 0.24)', '#7c8f83'); // Porch (Brick)
    drawRect(DIM.porchEndX, 0, 37.75, 8.0, 'rgba(186, 102, 68, 0.28)', '#d29e83'); // Vestibule (Terra cotta)
    drawRect(0, 8.0, DIM.stairWallX, DIM.northWingEndZ, 'rgba(204, 160, 103, 0.24)', '#d4b483'); // Exhibition (Pine)
    drawRect(DIM.stairWallX, 8.0, 37.75, DIM.northWingEndZ, 'rgba(30, 38, 34, 0.6)', '#8ea396'); // Stairway
    drawRect(0, DIM.northWingEndZ, 23.75, DIM.southWallZ, 'rgba(204, 160, 103, 0.24)', '#d4b483'); // Lecture (Pine)
    drawRect(23.75, DIM.northWingEndZ, 37.75, DIM.lobbyEndZ, 'rgba(186, 102, 68, 0.28)', '#d29e83'); // Lobby (Terra cotta)
    drawRect(23.75, DIM.lobbyEndZ, 37.75, DIM.restroomEndZ, 'rgba(120, 135, 145, 0.25)', '#a2b0a7'); // Restrooms
    drawRect(30.75, DIM.lobbyEndZ, 30.75, DIM.restroomEndZ, 'rgba(162, 176, 167, 0.5)', '#a2b0a7'); // Restroom center divider
    drawRect(23.75, DIM.restroomEndZ, 37.75, DIM.southWallZ, 'rgba(186, 102, 68, 0.28)', '#d29e83'); // Kitchen (Terra cotta)
    drawRect(21.75, DIM.northWingEndZ, 23.75, DIM.northWingEndZ + 3.3, 'rgba(200, 210, 204, 0.4)', '#c6d1ca'); // NE Duct chase

    // Room labels
    ctx.fillStyle = 'rgba(235, 242, 238, 0.72)';
    ctx.font = '8.5px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const shortLabels = {
      porch: 'PORCH',
      vestibule: 'VEST.',
      exhibition: 'EXHIBITION',
      lobby: 'LOBBY',
      lecture: 'LECTURE / DEMO',
      restrooms: 'RR',
      kitchen: 'KITCHEN',
    };
    for (const r of ROOMS) {
      const [rx, rz] = toCanvas(r.cx, r.cz);
      ctx.fillText(shortLabels[r.id] || r.name, rx, rz + 3);
    }

    // North indicator
    ctx.fillStyle = '#9db3a6';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('N ↑', canvas.width - 18, 14);

    // Camera dot & view cone
    const [px, pz] = toCanvas(camPos.x, camPos.z);
    const angle = Math.atan2(camDir.z, camDir.x);

    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 18, -0.42, 0.42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 196, 86, 0.35)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#1b221e';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  };
}
