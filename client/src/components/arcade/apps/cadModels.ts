/**
 * Low-poly part geometry for the CAD viewer. Units are millimetres, Z is up.
 *
 * Every face carries an explicit outward normal, and each finished model is
 * stored as a BSP tree. Walking that tree from the camera position gives an
 * exact back-to-front order, which a plain depth sort cannot promise for
 * parts with holes, thin walls and overlapping pieces.
 */

export type Vec3 = readonly [number, number, number];
type Point = readonly [number, number];
type SketchPlane = "xy" | "xz" | "yz";
export type Tone = "body" | "accent";

export interface Plane {
  normal: Vec3;
  offset: number;
}

export interface Face {
  points: Vec3[];
  /** `feature[i]` is true when the edge from point i to point i + 1 is a real part edge. */
  feature: boolean[];
  plane: Plane;
  tone: Tone;
}

export interface WireEdge {
  a: Vec3;
  b: Vec3;
  tone: Tone;
  /** Set on edges inside a curved wall, which are only drawn where the wall turns away. */
  between: readonly [Plane, Plane] | null;
}

export interface BspNode {
  plane: Plane;
  faces: Face[];
  front: BspNode | null;
  back: BspNode | null;
}

export interface CadModel {
  tree: BspNode | null;
  edges: WireEdge[];
  centre: Vec3;
  /** Largest distance from the vertical axis through the centre. */
  reach: number;
  halfHeight: number;
  radius: number;
}

export type PresetId = "enclosure" | "bracket" | "rover";

export interface CadPreset {
  id: PresetId;
  name: string;
  summary: string;
  dimensions: readonly (readonly [label: string, value: string])[];
  yaw: number;
  pitch: number;
}

const PLANE_EPSILON = 1e-4;
const AREA_EPSILON = 1e-7;
/** Neighbouring walls that meet at less than 40 degrees read as one curved surface. */
const SMOOTH_COS = Math.cos((40 * Math.PI) / 180);

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---------- Sketch loops ---------- */

const rect = (u0: number, v0: number, u1: number, v1: number): Point[] => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1],
];

/** Offset by half a step so that some facets line up with the axes. */
const circle = (u: number, v: number, radius: number, segments = 12): Point[] =>
  Array.from({ length: segments }, (_, i): Point => {
    const angle = ((i + 0.5) / segments) * Math.PI * 2;
    return [u + Math.cos(angle) * radius, v + Math.sin(angle) * radius];
  });

/** Includes both end points. Angles are in degrees. */
const arc = (
  u: number,
  v: number,
  radius: number,
  from: number,
  to: number,
  segments: number,
): Point[] =>
  Array.from({ length: segments + 1 }, (_, i): Point => {
    const angle = ((from + ((to - from) * i) / segments) * Math.PI) / 180;
    return [u + Math.cos(angle) * radius, v + Math.sin(angle) * radius];
  });

const roundedRect = (u0: number, v0: number, u1: number, v1: number, r: number): Point[] => [
  ...arc(u1 - r, v0 + r, r, -90, 0, 4),
  ...arc(u1 - r, v1 - r, r, 0, 90, 4),
  ...arc(u0 + r, v1 - r, r, 90, 180, 4),
  ...arc(u0 + r, v0 + r, r, 180, 270, 4),
];

/** Twice the signed area of a, b, c. Positive when they turn anticlockwise. */
const turn = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

const distanceSquared = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Removes repeated points and returns the loop anticlockwise. */
function anticlockwise(loop: Point[]): Point[] {
  const clean = loop.filter(
    (point, i) => distanceSquared(point, loop[(i + 1) % loop.length]) > 1e-10,
  );
  const area = clean.reduce((sum, [u, v], i) => {
    const next = clean[(i + 1) % clean.length];
    return sum + u * next[1] - next[0] * v;
  }, 0);
  return area < 0 ? clean.reverse() : clean;
}

const isConvex = (loop: Point[]) =>
  loop.every(
    (point, i) =>
      turn(point, loop[(i + 1) % loop.length], loop[(i + 2) % loop.length]) >= -AREA_EPSILON,
  );

/* ---------- Filling a sketch that may have holes ---------- */

interface Piece {
  points: Point[];
  feature: boolean[];
}

const segmentsTouch = (a: Point, b: Point, c: Point, d: Point) =>
  turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0;

const insideTriangle = (p: Point, a: Point, b: Point, c: Point) =>
  turn(a, b, p) >= -AREA_EPSILON &&
  turn(b, c, p) >= -AREA_EPSILON &&
  turn(c, a, p) >= -AREA_EPSILON;

/** Joins every hole to the outline with a bridge, then clips ears off the result. */
function fillRegion(outline: Point[], holes: Point[][]): Piece[] {
  const outer = anticlockwise(outline);
  if (holes.length === 0 && isConvex(outer)) {
    return [{ points: outer, feature: outer.map(() => true) }];
  }

  const points: Point[] = [];
  const following: number[] = [];
  const addLoop = (loop: Point[]) => {
    const start = points.length;
    points.push(...loop);
    loop.forEach((_, i) => following.push(start + ((i + 1) % loop.length)));
    return loop.map((_, i) => start + i);
  };

  let ring = addLoop(outer);
  const holeRings = holes.map((hole) => addLoop(anticlockwise(hole).reverse()));

  // A vertex takes at most one bridge, so each one appears once when it is chosen.
  const bridged = new Set<number>();
  const bridges: [number, number][] = [];
  const isClear = (from: number, to: number) => {
    const blocks = (c: number, d: number) =>
      c !== from &&
      c !== to &&
      d !== from &&
      d !== to &&
      segmentsTouch(points[from], points[to], points[c], points[d]);
    return (
      !following.some((next, i) => blocks(i, next)) && !bridges.some(([c, d]) => blocks(c, d))
    );
  };

  for (const hole of holeRings) {
    const options = ring
      .filter((from) => !bridged.has(from))
      .flatMap((from) =>
        hole.map((to) => ({ from, to, length: distanceSquared(points[from], points[to]) })),
      )
      .sort((a, b) => a.length - b.length);
    const bridge = options.find(({ from, to }) => isClear(from, to));
    if (!bridge) continue;

    const { from, to } = bridge;
    const at = ring.indexOf(from);
    const start = hole.indexOf(to);
    ring = [
      ...ring.slice(0, at + 1),
      ...hole.slice(start),
      ...hole.slice(0, start),
      to,
      from,
      ...ring.slice(at + 1),
    ];
    bridged.add(from).add(to);
    bridges.push([from, to]);
  }

  const pieces: Piece[] = [];
  const isBoundary = (a: number, b: number) => following[a] === b || following[b] === a;
  const addTriangle = (a: number, b: number, c: number) => {
    pieces.push({
      points: [points[a], points[b], points[c]],
      feature: [isBoundary(a, b), isBoundary(b, c), isBoundary(c, a)],
    });
  };

  while (ring.length >= 3) {
    const count = ring.length;
    let ear = -1;
    let flat = -1;
    let shortest = Infinity;
    for (let i = 0; i < count; i++) {
      const a = ring[(i + count - 1) % count];
      const b = ring[i];
      const c = ring[(i + 1) % count];
      const area = turn(points[a], points[b], points[c]);
      if (Math.abs(area) <= AREA_EPSILON) flat = i;
      if (area <= AREA_EPSILON) continue;
      const length = distanceSquared(points[a], points[c]);
      if (length >= shortest) continue;
      const blocked = ring.some(
        (k) =>
          k !== a &&
          k !== b &&
          k !== c &&
          insideTriangle(points[k], points[a], points[b], points[c]),
      );
      if (blocked) continue;
      ear = i;
      shortest = length;
    }

    if (ear >= 0) {
      addTriangle(ring[(ear + count - 1) % count], ring[ear], ring[(ear + 1) % count]);
      ring.splice(ear, 1);
    } else if (flat >= 0) {
      ring.splice(flat, 1);
    } else {
      break;
    }
  }
  return pieces;
}

/* ---------- Solids ---------- */

/** Places sketch coordinates in space. The sketch axes keep their own names, so xz means u = x, v = z. */
function place(plane: SketchPlane, u: number, v: number, level: number): Vec3 {
  if (plane === "xy") return [u, v, level];
  if (plane === "xz") return [u, level, v];
  return [level, u, v];
}

const pointKey = (p: Vec3) => p.map((value) => Math.round(value * 1000)).join(",");

class PartBuilder {
  readonly faces: Face[] = [];
  private readonly edgeMap = new Map<string, WireEdge>();

  get edges() {
    return [...this.edgeMap.values()];
  }

  private addEdge(a: Vec3, b: Vec3, tone: Tone, between: WireEdge["between"] = null) {
    const key = [pointKey(a), pointKey(b)].sort().join("|");
    if (!this.edgeMap.has(key)) this.edgeMap.set(key, { a, b, tone, between });
  }

  /** A flat, one-sided face looking along +axis or -axis. */
  planar(
    plane: SketchPlane,
    level: number,
    facing: 1 | -1,
    outline: Point[],
    holes: Point[][] = [],
    tone: Tone = "body",
  ) {
    const surface: Plane = { normal: place(plane, 0, 0, facing), offset: level * facing };
    for (const piece of fillRegion(outline, holes)) {
      this.faces.push({
        points: piece.points.map(([u, v]) => place(plane, u, v, level)),
        feature: piece.feature,
        plane: surface,
        tone,
      });
    }
  }

  /** Walls swept along a loop. Hole walls face the middle of the loop. */
  walls(
    plane: SketchPlane,
    from: number,
    to: number,
    loop: Point[],
    kind: "outer" | "hole",
    tone: Tone = "body",
  ) {
    const ring = anticlockwise(loop);
    const count = ring.length;
    const side = kind === "outer" ? 1 : -1;
    const surfaces = ring.map(([u, v], i): Plane => {
      const next = ring[(i + 1) % count];
      const du = next[0] - u;
      const dv = next[1] - v;
      const scale = side / Math.hypot(du, dv);
      const normal = place(plane, dv * scale, -du * scale, 0);
      return { normal, offset: dot(normal, place(plane, u, v, from)) };
    });
    const before = (i: number) => surfaces[(i + count - 1) % count];
    const sharp = surfaces.map((surface, i) => dot(surface.normal, before(i).normal) < SMOOTH_COS);

    ring.forEach(([u, v], i) => {
      const j = (i + 1) % count;
      const a = place(plane, u, v, from);
      const b = place(plane, ring[j][0], ring[j][1], from);
      const c = place(plane, ring[j][0], ring[j][1], to);
      const d = place(plane, u, v, to);
      this.faces.push({
        points: [a, b, c, d],
        feature: [true, sharp[j], true, sharp[i]],
        plane: surfaces[i],
        tone,
      });
      this.addEdge(a, b, tone);
      this.addEdge(d, c, tone);
      this.addEdge(a, d, tone, sharp[i] ? null : [before(i), surfaces[i]]);
    });
  }

  extrude(
    plane: SketchPlane,
    from: number,
    to: number,
    outline: Point[],
    holes: Point[][] = [],
    tone: Tone = "body",
  ) {
    this.planar(plane, to, 1, outline, holes, tone);
    this.planar(plane, from, -1, outline, holes, tone);
    this.walls(plane, from, to, outline, "outer", tone);
    for (const hole of holes) this.walls(plane, from, to, hole, "hole", tone);
  }

  outlineEdges(plane: SketchPlane, level: number, loop: Point[], tone: Tone = "body") {
    const ring = anticlockwise(loop);
    ring.forEach(([u, v], i) => {
      const next = ring[(i + 1) % ring.length];
      this.addEdge(place(plane, u, v, level), place(plane, next[0], next[1], level), tone);
    });
  }
}

/* ---------- BSP tree ---------- */

const distanceTo = (plane: Plane, point: Vec3) => {
  const distance = dot(plane.normal, point) - plane.offset;
  return Math.abs(distance) < PLANE_EPSILON ? 0 : distance;
};

/** Keeps the part of a convex face on one side of a plane, along with its edge flags. */
function clipFace(face: Face, distances: number[], side: 1 | -1): Face {
  const points: Vec3[] = [];
  const feature: boolean[] = [];
  face.points.forEach((a, i) => {
    const j = (i + 1) % face.points.length;
    const b = face.points[j];
    const da = distances[i] * side;
    const db = distances[j] * side;
    if (da >= 0) {
      points.push(a);
      feature.push(da === 0 && db < 0 ? false : face.feature[i]);
    }
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db);
      points.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ]);
      feature.push(db > 0 && face.feature[i]);
    }
  });
  return { ...face, points, feature };
}

/** Prefers planes that cut few faces, then planes that balance the tree. */
function pickSplitter(faces: Face[]): Plane {
  let best = faces[0].plane;
  let bestCost = Infinity;
  for (const plane of new Set(faces.map((face) => face.plane))) {
    let front = 0;
    let back = 0;
    let cuts = 0;
    for (const face of faces) {
      if (face.plane === plane) continue;
      let above = false;
      let below = false;
      for (const point of face.points) {
        const distance = distanceTo(plane, point);
        if (distance > 0) above = true;
        else if (distance < 0) below = true;
      }
      if (above && below) cuts++;
      else if (above) front++;
      else if (below) back++;
    }
    const cost = cuts * 8 + Math.abs(front - back);
    if (cost < bestCost) {
      best = plane;
      bestCost = cost;
    }
  }
  return best;
}

function buildTree(faces: Face[]): BspNode | null {
  if (faces.length === 0) return null;
  const plane = pickSplitter(faces);
  const level: Face[] = [];
  const front: Face[] = [];
  const back: Face[] = [];
  for (const face of faces) {
    if (face.plane === plane) {
      level.push(face);
      continue;
    }
    const distances = face.points.map((point) => distanceTo(plane, point));
    const above = distances.some((distance) => distance > 0);
    const below = distances.some((distance) => distance < 0);
    if (above && below) {
      front.push(clipFace(face, distances, 1));
      back.push(clipFace(face, distances, -1));
    } else if (above) {
      front.push(face);
    } else if (below) {
      back.push(face);
    } else {
      level.push(face);
    }
  }
  return { plane, faces: level, front: buildTree(front), back: buildTree(back) };
}

function finish(part: PartBuilder): CadModel {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const { points } of part.faces) {
    for (const point of points) {
      for (let axis = 0; axis < 3; axis++) {
        low[axis] = Math.min(low[axis], point[axis]);
        high[axis] = Math.max(high[axis], point[axis]);
      }
    }
  }
  const centre: Vec3 = [
    (low[0] + high[0]) / 2,
    (low[1] + high[1]) / 2,
    (low[2] + high[2]) / 2,
  ];
  let reach = 0;
  for (const { points } of part.faces) {
    for (const point of points) {
      reach = Math.max(reach, Math.hypot(point[0] - centre[0], point[1] - centre[1]));
    }
  }
  const halfHeight = (high[2] - low[2]) / 2;
  return {
    tree: buildTree(part.faces),
    edges: part.edges,
    centre,
    reach,
    halfHeight,
    radius: Math.hypot(reach, halfHeight),
  };
}

/* ---------- Parts ---------- */

/** An open-topped shell, with the camera looking out along -Y. */
function buildEnclosure(): CadModel {
  const part = new PartBuilder();
  const x = 18;
  const y = 11;
  const top = 46;
  const wall = 2;
  const innerX = x - wall;
  const innerY = y - wall;

  const lens = circle(0, 32, 5.5, 24);
  const flash = circle(9, 15, 2);
  const usb = rect(-5, 7, 5, 12);
  const vents = [14, 19, 24].map((z) => rect(-9, z, 9, z + 2));

  part.planar("xz", -y, -1, rect(-x, 0, x, top), [lens, flash]);
  part.planar("xz", -innerY, 1, rect(-innerX, wall, innerX, top), [lens, flash]);
  for (const hole of [lens, flash]) part.walls("xz", -y, -innerY, hole, "hole");

  part.planar("xz", y, 1, rect(-x, 0, x, top), vents);
  part.planar("xz", innerY, -1, rect(-innerX, wall, innerX, top), vents);
  for (const vent of vents) part.walls("xz", innerY, y, vent, "hole");

  part.planar("yz", x, 1, rect(-y, 0, y, top), [usb]);
  part.planar("yz", innerX, -1, rect(-innerY, wall, innerY, top), [usb]);
  part.walls("yz", innerX, x, usb, "hole");

  part.planar("yz", -x, -1, rect(-y, 0, y, top));
  part.planar("yz", -innerX, 1, rect(-innerY, wall, innerY, top));

  const outside = rect(-x, -y, x, y);
  const inside = rect(-innerX, -innerY, innerX, innerY);
  part.planar("xy", 0, -1, outside);
  part.planar("xy", wall, 1, inside);
  part.planar("xy", top, 1, outside, [inside]);

  // The shell is made of single faces, so its wireframe is listed here.
  part.outlineEdges("xy", 0, outside);
  part.outlineEdges("xy", top, outside);
  part.outlineEdges("xy", wall, inside);
  part.outlineEdges("xy", top, inside);
  for (const level of [-y, y]) part.outlineEdges("xz", level, rect(-x, 0, x, top));
  for (const level of [-innerY, innerY]) {
    part.outlineEdges("xz", level, rect(-innerX, wall, innerX, top));
  }

  part.extrude("xz", -y - 3, -y, circle(0, 32, 8, 24), [circle(0, 32, 6.2, 24)]);

  for (const side of [1, -1]) {
    const outline: Point[] = [[x, -6], ...arc(24, 0, 6, -90, 90, 10), [x, 6]];
    part.extrude("xy", 0, 3, outline.map(([u, v]): Point => [u * side, v]), [
      circle(24 * side, 0, 2.2),
    ]);
  }

  // Reference board and camera module.
  part.extrude("xz", -5, -3.6, rect(-13.5, 4, 13.5, 44.5), [], "accent");
  part.extrude("xz", -12.5, -5, circle(0, 32, 4.2, 20), [], "accent");
  part.extrude("xz", -13.3, -12.5, circle(0, 32, 2.6, 16), [], "accent");

  return finish(part);
}

function buildBracket(): CadModel {
  const part = new PartBuilder();
  const baseHoles = [
    circle(-24.5, -15, 2.2),
    circle(24.5, -15, 2.2),
    roundedRect(-7, -6, 7, 0, 3),
  ];
  const wallHoles = [circle(-14, 30, 2.6), circle(14, 30, 2.6), roundedRect(-7, 13, 7, 21, 2)];
  const profile: Point[] = [
    [-22, 0],
    [22, 0],
    [22, 40],
    [18, 40],
    [18, 4],
    [-22, 4],
  ];

  part.planar("xy", 0, -1, rect(-30, -22, 30, 22), baseHoles);
  part.planar("xy", 4, 1, rect(-30, -22, 30, 18), baseHoles);
  part.planar("xz", 22, 1, rect(-30, 0, 30, 40), wallHoles);
  part.planar("xz", 18, -1, rect(-30, 4, 30, 40), wallHoles);
  part.planar("xy", 40, 1, rect(-30, 18, 30, 22));
  part.planar("xz", -22, -1, rect(-30, 0, 30, 4));
  part.planar("yz", 30, 1, profile);
  part.planar("yz", -30, -1, profile);
  for (const hole of baseHoles) part.walls("xy", 0, 4, hole, "hole");
  for (const hole of wallHoles) part.walls("xz", 18, 22, hole, "hole");

  part.outlineEdges("xy", 0, rect(-30, -22, 30, 22));
  part.outlineEdges("xy", 4, rect(-30, -22, 30, 18));
  part.outlineEdges("xy", 40, rect(-30, 18, 30, 22));
  for (const level of [-30, 30]) part.outlineEdges("yz", level, profile);

  const gusset: Point[] = [
    [-4, 4],
    [18, 4],
    [18, 28],
  ];
  part.extrude("yz", -26, -23, gusset);
  part.extrude("yz", 23, 26, gusset);

  for (const x of [-15, 15]) {
    for (const y of [-14, 8]) {
      part.extrude("xy", 4, 10, circle(x, y, 3, 16), [circle(x, y, 1.4)]);
    }
  }

  return finish(part);
}

/** Drives along +X. */
function buildRover(): CadModel {
  const part = new PartBuilder();

  const deckHoles = [
    ...[-52, 0, 52].flatMap((x) => [circle(x, -27, 2), circle(x, 27, 2)]),
    roundedRect(-16, -5, -4, 5, 3),
  ];
  part.extrude("xy", 28, 32, roundedRect(-60, -35, 60, 35, 6), deckHoles);

  const railSlots = [roundedRect(-23, 15, -4, 22, 3), roundedRect(4, 15, 23, 22, 3)];
  for (const side of [1, -1]) {
    const across = (plane: SketchPlane, near: number, far: number) =>
      (outline: Point[], holes: Point[][] = [], tone: Tone = "body") =>
        part.extrude(
          plane,
          side > 0 ? near : -far,
          side > 0 ? far : -near,
          outline,
          holes,
          tone,
        );
    across("xz", 25, 30)(rect(-56, 10, 56, 28), railSlots);
    for (const x of [-38, 38]) {
      across("xz", 30, 37)(circle(x, 16, 3));
      across("xz", 37, 49)(circle(x, 16, 16, 24), [], "accent");
      across("xz", 49, 51)(circle(x, 16, 7.5, 16), [circle(x, 16, 2)]);
    }
  }

  for (const x of [-50, 44]) part.extrude("xy", 14, 22, rect(x, -25, x + 6, 25));

  part.extrude("xy", 32, 40, rect(-38, -20, 16, 20), [rect(-35.5, -17.5, 13.5, 17.5)]);

  part.extrude("xy", 32, 35, rect(32, -8, 48, 8));
  part.extrude("xy", 35, 62, rect(37, -3, 43, 3));
  part.extrude("xy", 62, 75, rect(35, -15, 45, 15));
  for (const y of [-7.5, 7.5]) {
    part.extrude("yz", 45, 50, circle(y, 68.5, 5.5, 20), [], "accent");
  }

  return finish(part);
}

/* ---------- Presets ---------- */

export const CAD_PRESETS: readonly CadPreset[] = [
  {
    id: "enclosure",
    name: "ESP32-CAM Enclosure",
    summary:
      "Open shell with a lens ring, flash window, USB cutout, rear vents and two mounting tabs. The dark board is for reference.",
    dimensions: [
      ["Body", "36 × 22 × 46 mm"],
      ["Wall", "2 mm"],
      ["Lens hole", "Ø 11 mm"],
      ["USB cutout", "10 × 5 mm"],
    ],
    yaw: -0.62,
    pitch: 0.5,
  },
  {
    id: "bracket",
    name: "Custom PCB Bracket",
    summary:
      "L-shaped bracket with two gussets, four board standoffs, mounting holes and a cable slot.",
    dimensions: [
      ["Overall", "60 × 44 × 40 mm"],
      ["Plate", "4 mm"],
      ["Standoffs", "Ø 6 × 6 mm"],
      ["Base holes", "Ø 4.4 mm"],
    ],
    yaw: -0.6,
    pitch: 0.55,
  },
  {
    id: "rover",
    name: "Robotic Rover Chassis",
    summary:
      "Deck plate on two slotted side rails, with four wheels, an electronics tray and a sensor mast.",
    dimensions: [
      ["Deck", "120 × 70 × 4 mm"],
      ["Wheels", "Ø 32 × 12 mm"],
      ["Wheelbase", "76 mm"],
      ["Mast", "43 mm"],
    ],
    yaw: -0.85,
    pitch: 0.48,
  },
];

const BUILDERS: Record<PresetId, () => CadModel> = {
  enclosure: buildEnclosure,
  bracket: buildBracket,
  rover: buildRover,
};

const built = new Map<PresetId, CadModel>();

/** Builds each part the first time it is shown. */
export function getCadModel(id: PresetId): CadModel {
  const existing = built.get(id);
  if (existing) return existing;
  const model = BUILDERS[id]();
  built.set(id, model);
  return model;
}
