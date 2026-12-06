// Architectural specification for the Dodona Manor Welcome Center
// (George C. Marshall International Center, Leesburg, VA)
// Coordinate convention (1 unit = 1 foot):
//   X: West (0) -> East (37.75)   [37'-9" total building width]
//   Z: North (0) -> South (54.67) [54'-8" total building length, + 4.0' south apron]
//   Y: Grade (0) -> Up (+Y), First floor slab top = 0.5'

export const DIM = {
  totalWidth: 37.75, // 37'-9"
  totalLength: 54.67, // 54'-8"
  gradeY: 0,
  slabY: 0.5, // ELEV 1ST FL
  basementFloorY: -9.5, // Basement slab (-9'-6")

  // North-South Z bands
  porchEndZ: 8.0, // 8'-0" deep Porch & Vestibule band
  northWingEndZ: 24.38, // South wall of Exhibition Space / North Wing (16'-4.5" N-S span)
  lobbyEndZ: 33.9, // South wall of Lobby / North wall of Restrooms
  restroomEndZ: 42.17, // South wall of Restrooms / North wall of Catering Kitchen
  southWallZ: 54.67, // South wall of Lecture/Demo & Catering Kitchen
  southApronEndZ: 58.67, // 4'-0" Brick Apron overhang

  // East-West X bands
  northSplitX: 21.75, // Partition between Exhibition/Porch (21'-9") & Vestibule/Stair (16'-0")
  southSplitX: 23.75, // Partition between Lecture/Demo (23'-9") & Kitchen/Restrooms/Lobby (14'-0")
  recessedEastX: 33.75, // Recessed East wall of Lobby & Restrooms (4'-0" inset from 37.75)

  // Vertical heights (above grade Y=0)
  porchBeamY: 8.67, // 8'-8" per A201 West Elevation
  flatCeilingY: 10.0, // 9'-6" clear above 0.5' slab (Section B)
  flatFasciaBottomY: 9.85,
  flatFasciaTopY: 11.15,
  gableEaveY: 12.88, // 12'-10 1/2" per A202 East Elevation
  northWingRidgeY: 21.07, // 12'-10 1/2" + 8'-2 1/4" (12:12 pitch)
  eastWingRidgeY: 19.88, // 12'-10 1/2" + 7'-0" (14'-0" width @ 12:12 pitch)
};

// Floor zones (all in feet, relative to X/Z grid)
export const FLOOR_ZONES = [
  { id: 'porch', label: 'Porch', x0: 0, x1: 21.75, z0: 0, z1: 8.0, y: 0.42, material: 'brickPaver' },
  { id: 'vestibule', label: 'Vestibule', x0: 21.75, x1: 37.75, z0: 0, z1: 8.0, y: 0.5, material: 'brickInterior' },
  { id: 'exhibition', label: 'Orientation / Exhibition', x0: 0, x1: 21.75, z0: 8.0, z1: 24.38, y: 0.5, material: 'brickInterior' },
  { id: 'stairHall', label: 'Stair Hall', x0: 21.75, x1: 37.75, z0: 8.0, z1: 24.38, y: 0.5, material: 'brickInterior', stairCutout: { x0: 33.2, x1: 37.25, z0: 8.2, z1: 21.5 } },
  { id: 'lecture', label: 'Lecture / Demonstration', x0: 0, x1: 23.75, z0: 24.38, z1: 54.67, y: 0.5, material: 'brickInterior' },
  { id: 'lobby', label: 'Lobby', x0: 23.75, x1: 33.75, z0: 24.38, z1: 33.9, y: 0.5, material: 'brickInterior' },
  { id: 'eastWalk', label: 'Covered Walkway', x0: 33.75, x1: 37.75, z0: 24.38, z1: 42.17, y: 0.12, material: 'brickPaver' },
  { id: 'restrooms', label: 'Restrooms', x0: 23.75, x1: 33.75, z0: 33.9, z1: 42.17, y: 0.5, material: 'tileRestroom' },
  { id: 'kitchen', label: 'Catering Kitchen', x0: 23.75, x1: 37.75, z0: 42.17, z1: 54.67, y: 0.5, material: 'tileKitchen' },
  { id: 'westApron', label: 'West Brick Apron', x0: -4.0, x1: 0, z0: 24.38, z1: 54.67, y: 0.08, material: 'brickPaver' },
  { id: 'southApron', label: 'South Brick Apron', x0: -4.0, x1: 24.0, z0: 54.67, z1: 58.67, y: 0.08, material: 'brickPaver' },
];

// Room labels for floating 3D HUD & 2D Minimap
export const ROOMS = [
  { id: 'porch', name: 'North Porch', dim: "21'-0\" × 8'-0\"", cx: 10.8, cz: 4.0, cy: 5.5 },
  { id: 'vestibule', name: 'Vestibule', dim: "12'-0\" × 8'-0\"", cx: 27.5, cz: 4.0, cy: 5.5 },
  { id: 'exhibition', name: 'Orientation / Exhibition', dim: "21'-8\" × 16'-10\"", cx: 10.8, cz: 16.2, cy: 7.0 },
  { id: 'lobby', name: 'Lobby', dim: "12'-6\" × 9'-8\"", cx: 28.5, cz: 29.1, cy: 5.5 },
  { id: 'lecture', name: 'Lecture / Demonstration', dim: "23'-2\" × 30'-3\"", cx: 11.8, cz: 39.5, cy: 6.2 },
  { id: 'restrooms', name: 'ADA Restrooms (2)', dim: "6'-6\" × 7'-10\" ea.", cx: 28.7, cz: 38.0, cy: 5.5 },
  { id: 'kitchen', name: 'Catering Kitchen & Lift', dim: "13'-2\" × 10'-10\"", cx: 30.7, cz: 48.4, cy: 5.5 },
];

// Guided tour camera waypoints (position & lookAt target in feet)
export const TOUR_STOPS = [
  {
    id: 'sw-exterior',
    title: 'South-West Exterior',
    desc: 'Glass bi-fold lecture pavilion, flat copper canopy, & heritage board-and-batten gables',
    pos: [-27, 8.2, 72],
    target: [14, 7.5, 34],
  },
  {
    id: 'ne-exterior',
    title: 'East Approach & Walkway',
    desc: 'Brick entry walk, Lobby glass doors, & North covered porch',
    pos: [64, 8.2, 16],
    target: [28, 7.2, 24],
  },
  {
    id: 'north-porch',
    title: 'North Porch & Vestibule',
    desc: 'Covered 3:12 shed porch leading into the main entrance vestibule',
    pos: [10, 5.8, -11],
    target: [21.5, 5.2, 5.5],
  },
  {
    id: 'exhibition',
    title: 'Orientation & Exhibition Hall',
    desc: 'Vaulted 12:12 cathedral ceiling with exposed timber trusses & museum displays',
    pos: [4.5, 6.2, 14.5],
    target: [17.5, 6.2, 17.5],
  },
  {
    id: 'lobby',
    title: 'Welcome Lobby',
    desc: 'Central circulation hub linking Exhibition, Lecture Hall, Restrooms & East Walkway',
    pos: [30.8, 5.6, 26.2],
    target: [21.5, 5.0, 28.5],
  },
  {
    id: 'lecture',
    title: 'Lecture / Demonstration Area',
    desc: '23\'-2" × 30\'-3" assembly hall framed by four 10\'×8\' bi-folding glass walls',
    pos: [17.8, 5.8, 28.5],
    target: [8.0, 4.5, 45.5],
  },
  {
    id: 'kitchen',
    title: 'Catering Kitchen & Material Lift',
    desc: 'Stainless prep counters, service sinks, and basement material lift',
    pos: [25.5, 5.6, 45.0],
    target: [34.5, 4.2, 50.5],
  },
  {
    id: 'basement',
    title: 'Basement Level (A102)',
    desc: '36\'-0" × 44\'-11" full basement with steel columns, stair, & material lift enclosure',
    pos: [4.5, -2.8, 34.5],
    target: [26.0, -5.2, 20.0],
  },
  {
    id: 'aerial-overview',
    title: 'Aerial Site Overview',
    desc: 'Full site massing, standing-seam metal roofs, brick walks, and surrounding grove',
    pos: [-36, 42, 74],
    target: [19, 6, 28],
  },
];
