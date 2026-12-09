// Shapes of the sign-in drawing, in its 900 x 900 box. The ball sits at (330, 420)
// and the rings around it follow two waves out of phase, which weaves them.

const CENTER = { x: 330, y: 420 } as const;
const RADIUS = 150;
const RING_COUNT = 16;
const POINTS = 140;

type Point = { x: number; y: number };

// The bolt of the client's logo, traced on logo-on-dark.png (720 x 150): top,
// notch, right tip, bottom tip, inner corner, left tip.
const LOGO_BOLT: readonly Point[] = [
  { x: 94.5, y: 31 },
  { x: 86, y: 66 },
  { x: 125, y: 67 },
  { x: 62, y: 146 },
  { x: 79, y: 86 },
  { x: 44, y: 83 },
];
// Its middle, in the logo image and in the drawing.
const LOGO_BOLT_CENTER = { x: 84.5, y: 88.5 } as const;
const LOGO_BOLT_HEIGHT = 115;
const BOLT_CENTER = { x: 330, y: 412.5 } as const;
const BOLT_HEIGHT = 195;

function fitBolt(height: number, center: Point) {
  const scale = height / LOGO_BOLT_HEIGHT;
  return LOGO_BOLT.map(({ x, y }) => ({
    x: center.x + (x - LOGO_BOLT_CENTER.x) * scale,
    y: center.y + (y - LOGO_BOLT_CENTER.y) * scale,
  }));
}

export const boltPoints = fitBolt(BOLT_HEIGHT, BOLT_CENTER)
  .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
  .join(" ");

function ringPoints(index: number, phase: number): Point[] {
  const radius = RADIUS + 16 + index * 17;
  return Array.from({ length: POINTS }, (_, step) => {
    const angle = (2 * Math.PI * step) / POINTS;
    const r =
      radius *
      (1 +
        0.035 * Math.sin(3 * angle + index * 0.32 + phase) +
        0.02 * Math.sin(5 * angle - index * 0.5 + phase));
    // A little wider than tall.
    return {
      x: CENTER.x + r * Math.cos(angle) * 1.18,
      y: CENTER.y + r * Math.sin(angle),
    };
  });
}

function pathOf(points: readonly Point[]) {
  return `M${points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} Z`;
}

export const restingRings = Array.from({ length: RING_COUNT }, (_, index) => ({
  d: pathOf(ringPoints(index, index % 2 ? 0 : Math.PI)),
  opacity: 0.42 - index * 0.018,
}));

export const accentPath = pathOf(ringPoints(1, 0));
