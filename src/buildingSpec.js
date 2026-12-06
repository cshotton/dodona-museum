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
  northWingEndZ: 23.9, // South face of Orientation Space wall (14'-10" interior N-S)
  lobbyEndZ: 34.6, // South wall of Lobby / North wall of Restrooms (10'-8 1/2" Lobby)
  restroomEndZ: 42.6, // South wall of Restrooms / North wall of Catering Kitchen
  southWallZ: 54.67, // South wall of Lecture/Demo & Catering Kitchen
  southApronEndZ: 58.67, // 4'-0" Brick Apron overhang

  // East-West X bands
  porchEndX: 24.5, // East end of 24'-0" Porch / West wall of Vestibule
  stairWallX: 32.75, // Full-height wall separating 31'-8" Orientation Space from 4'-5" Stairway
  southSplitX: 23.75, // Partition between Lecture/Demo (23'-9") & Kitchen/Restrooms/Lobby (14'-0")
  recessedEastX: 37.5, // East wall of Lobby & Restrooms is FLUSH with Stairway & Catering Kitchen (37'-9" overall)

  // Vertical heights (above grade Y=0)
  porchBeamY: 8.67, // 8'-8" per A201 West Elevation
  flatCeilingY: 10.0, // 9'-6" clear above 0.5' slab (Section B)
  flatFasciaBottomY: 9.85,
  flatFasciaTopY: 11.15,
  gableEaveY: 12.88, // 12'-10 1/2" per A202 East Elevation
  northWingRidgeY: 20.83, // 12'-10 1/2" + 7'-11 1/2" (15'-11" span @ 12:12 pitch)
  eastWingRidgeY: 19.88, // 12'-10 1/2" + 7'-0" (14'-0" width @ 12:12 pitch)
};

// Floor zones (all in feet, relative to X/Z grid)
export const FLOOR_ZONES = [
  { id: 'porch', label: 'Porch', x0: 0, x1: 24.26, z0: 0, z1: 7.75, y: 0.42, material: 'brickPaver' },
  { id: 'vestibule', label: 'Vestibule', x0: 24.5, x1: 37.35, z0: 0.4, z1: 8.0, y: 0.5, material: 'tileTerracotta' },
  { id: 'exhibition', label: 'Orientation / Exhibition', x0: 0.4, x1: 32.75, z0: 8.15, z1: 23.65, y: 0.5, material: 'pineFloor' },
  { id: 'stairHall', label: 'Stairway', x0: 32.75, x1: 37.35, z0: 8.0, z1: 23.65, y: 0.5, material: 'tileTerracotta', stairCutout: { x0: 32.95, x1: 37.25, z0: 8.2, z1: 22.4 } },
  { id: 'lecture', label: 'Lecture / Demonstration', x0: 0.4, x1: 23.75, z0: 23.65, z1: 54.28, y: 0.5, material: 'pineFloor' },
  { id: 'lobby', label: 'Lobby', x0: 23.75, x1: 37.35, z0: 23.65, z1: 34.6, y: 0.5, material: 'tileTerracotta' },
  { id: 'restrooms', label: 'Restrooms', x0: 23.75, x1: 37.35, z0: 34.6, z1: 42.6, y: 0.5, material: 'tileRestroom' },
  { id: 'kitchen', label: 'Catering Kitchen', x0: 23.75, x1: 37.35, z0: 42.6, z1: 54.28, y: 0.5, material: 'tileTerracotta' },
  { id: 'westApron', label: 'West Brick Apron', x0: -4.0, x1: 0, z0: 23.9, z1: 54.67, y: 0.08, material: 'brickPaver' },
  { id: 'southApron', label: 'South Brick Apron', x0: -4.0, x1: 24.0, z0: 54.67, z1: 58.67, y: 0.08, material: 'brickPaver' },
];

// Room labels for floating 3D HUD & 2D Minimap
export const ROOMS = [
  { id: 'porch', name: 'North Porch', dim: "24'-0\" × 8'-0\"", cx: 12.2, cz: 4.0, cy: 5.5 },
  { id: 'vestibule', name: 'Vestibule', dim: "12'-6\" × 8'-0\"", cx: 30.8, cz: 4.0, cy: 5.5 },
  { id: 'exhibition', name: 'Orientation / Exhibition', dim: "31'-8\" × 14'-10\"", cx: 16.2, cz: 15.9, cy: 7.0 },
  { id: 'lobby', name: 'Lobby', dim: "12'-4\" × 10'-8\"", cx: 30.7, cz: 29.2, cy: 5.5 },
  { id: 'lecture', name: 'Lecture / Demonstration', dim: "23'-2\" × 30'-3\"", cx: 11.8, cz: 39.5, cy: 6.2 },
  { id: 'restrooms', name: 'ADA Restrooms (2)', dim: "6'-6\" × 7'-10\" ea.", cx: 30.7, cz: 38.6, cy: 5.5 },
  { id: 'kitchen', name: 'Catering Kitchen & Lift', dim: "13'-2\" × 10'-10\"", cx: 30.7, cz: 48.6, cy: 5.5 },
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
    desc: 'Covered 3:12 shed porch leading into the main entrance vestibule & stairway',
    pos: [12, 5.8, -11],
    target: [26.0, 5.2, 5.5],
  },
  {
    id: 'exhibition',
    title: 'Orientation & Exhibition Hall',
    desc: '31\'-8" × 14\'-10" gallery with exposed timber trusses, NE vestibule door & SE glass lobby entry',
    pos: [5.0, 6.2, 15.8],
    target: [29.0, 5.8, 16.5],
  },
  {
    id: 'lobby',
    title: 'Welcome Lobby',
    desc: 'From the East entry looking across the Lobby toward both Restroom doors & Classroom glass entry',
    pos: [36.4, 5.6, 25.4],
    target: [29.5, 4.7, 33.8],
  },
  {
    id: 'lecture',
    title: 'Lecture / Demonstration Area',
    desc: '23\'-2" × 30\'-3" assembly hall framed by four 10\'×8\' bi-folding glass walls',
    pos: [17.8, 5.8, 28.5],
    target: [8.0, 4.5, 45.5],
  },
  {
    id: 'toth-hall-sw',
    title: 'Toth Financial Hall (SW View)',
    desc: 'From the SW classroom corner looking across seating toward Toth Financial Hall & the Lobby glass door',
    pos: [3.2, 5.8, 52.0],
    target: [14.5, 5.4, 27.5],
  },
  {
    id: 'kitchen',
    title: 'Catering Kitchen & Loft',
    desc: 'Vaulted exposed-truss ceiling, North sink counter, material lift, & open loft over restrooms',
    pos: [25.2, 6.4, 52.8],
    target: [32.0, 9.2, 41.0],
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
