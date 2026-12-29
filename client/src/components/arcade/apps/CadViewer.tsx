import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { PALETTE } from "../palette";
import { GameButton } from "../ui";
import { CAD_PRESETS, dot, getCadModel } from "./cadModels";
import type { BspNode, CadModel, CadPreset, Face, PresetId, Tone, Vec3 } from "./cadModels";

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.5;
const MAX_PITCH = 1.45;
const SPIN_PER_MS = 0.00035;
const DRAG_RADIANS_PER_PX = 0.01;
const KEY_RADIANS = 0.12;
const MAX_FRAME_MS = 64;
/** Camera distance in model radii. Larger values flatten the perspective. */
const CAMERA_DISTANCE = 5;
/** The view is framed as if seen from this pitch, so turning a part never rescales it. */
const FRAMING_PITCH = 0.5;
const RAMP_STEPS = 48;

const WORKFLOW = [
  ["Sketch", "Draw a constrained 2D profile."],
  ["Extrude", "Add thickness, then cut holes and pockets."],
  ["Assembly mates", "Align parts and check that they fit."],
  ["Export", "STL for printing, STEP for sharing."],
] as const;

interface Scene {
  model: CadModel;
  yaw: number;
  pitch: number;
  zoom: number;
  wireframe: boolean;
  autoRotate: boolean;
  drag: { pointerId: number; x: number; y: number } | null;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const clampZoom = (value: number) => clamp(value, MIN_ZOOM, MAX_ZOOM);
const clampPitch = (value: number) => clamp(value, -MAX_PITCH, MAX_PITCH);

/* ---------- Drawing ---------- */

function buildRamp(stops: string[]): string[] {
  const channels = stops.map((hex) =>
    [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)),
  );
  return Array.from({ length: RAMP_STEPS }, (_, step) => {
    const position = (step / (RAMP_STEPS - 1)) * (stops.length - 1);
    const index = Math.min(Math.floor(position), stops.length - 2);
    const mixed = channels[index].map((from, i) =>
      Math.round(from + (channels[index + 1][i] - from) * (position - index)),
    );
    return `rgb(${mixed.join(",")})`;
  });
}

const FILL: Record<Tone, string[]> = {
  body: buildRamp([PALETTE.terracottaDeep, PALETTE.terracotta, PALETTE.clay]),
  accent: buildRamp([PALETTE.charcoal, PALETTE.muted]),
};
const EDGE: Record<Tone, string> = { body: PALETTE.charcoal, accent: PALETTE.clay };
const WIRE: Record<Tone, string> = { body: PALETTE.charcoal, accent: PALETTE.terracotta };

/** Light direction as screen right, screen up and towards the viewer. Length 1. */
const LIGHT: Vec3 = [-0.42, 0.75, 0.51];

function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, width: number, height: number) {
  const { model, yaw, pitch, zoom, wireframe } = scene;
  const { centre, reach, halfHeight } = model;
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);

  // Camera axes in model space.
  const right: Vec3 = [cosYaw, -sinYaw, 0];
  const up: Vec3 = [sinYaw * sinPitch, cosYaw * sinPitch, cosPitch];
  const toward: Vec3 = [-sinYaw * cosPitch, -cosYaw * cosPitch, sinPitch];

  const distance = model.radius * CAMERA_DISTANCE;
  const combine = (a: number, b: number, c: number): Vec3 => [
    right[0] * a + up[0] * b + toward[0] * c,
    right[1] * a + up[1] * b + toward[1] * c,
    right[2] * a + up[2] * b + toward[2] * c,
  ];
  const offset = combine(0, 0, distance);
  const eye: Vec3 = [centre[0] + offset[0], centre[1] + offset[1], centre[2] + offset[2]];
  const light = combine(LIGHT[0], LIGHT[1], LIGHT[2]);

  const framedHeight = reach * Math.sin(FRAMING_PITCH) + halfHeight * Math.cos(FRAMING_PITCH);
  const fit = Math.min(width / 2 / reach, height / 2 / framedHeight) * 0.9;
  const focal = fit * zoom * distance;

  const project = (point: Vec3): [x: number, y: number, depth: number] => {
    const local: Vec3 = [point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]];
    const depth = distance - dot(toward, local);
    const scale = focal / depth;
    return [width / 2 + dot(right, local) * scale, height / 2 - dot(up, local) * scale, depth];
  };

  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (wireframe) {
    ctx.lineWidth = 1.1;
    for (const { a, b, tone, between } of model.edges) {
      if (between) {
        const [first, second] = between;
        const firstVisible = dot(first.normal, eye) > first.offset;
        const secondVisible = dot(second.normal, eye) > second.offset;
        if (firstVisible === secondVisible) continue;
      }
      const from = project(a);
      const to = project(b);
      // Lines further away are fainter, which helps the eye read the depth.
      const nearness = (distance - (from[2] + to[2]) / 2) / model.radius;
      ctx.globalAlpha = clamp(0.62 + nearness * 0.38, 0.25, 1);
      ctx.strokeStyle = WIRE[tone];
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(to[0], to[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }

  const drawFace = ({ points, feature, plane, tone }: Face) => {
    if (dot(plane.normal, eye) <= plane.offset) return;
    const corners = points.map(project);
    const brightness = clamp((dot(plane.normal, light) + 0.35) / 1.3, 0, 1);
    const fill = FILL[tone][Math.round(brightness * (RAMP_STEPS - 1))];

    ctx.fillStyle = fill;
    ctx.beginPath();
    corners.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    const strokeEdges = (wanted: boolean, colour: string, lineWidth: number) => {
      if (!feature.includes(wanted)) return;
      ctx.strokeStyle = colour;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      corners.forEach(([x, y], i) => {
        if (feature[i] !== wanted) return;
        const next = corners[(i + 1) % corners.length];
        ctx.moveTo(x, y);
        ctx.lineTo(next[0], next[1]);
      });
      ctx.stroke();
    };
    // Inner cuts are stroked in the fill colour to close anti-aliasing seams.
    strokeEdges(false, fill, 1.5);
    strokeEdges(true, EDGE[tone], 0.75);
  };

  const drawBackToFront = (node: BspNode | null) => {
    if (!node) return;
    const inFront = dot(node.plane.normal, eye) > node.plane.offset;
    drawBackToFront(inFront ? node.back : node.front);
    node.faces.forEach(drawFace);
    drawBackToFront(inFront ? node.front : node.back);
  };
  drawBackToFront(model.tree);
}

/* ---------- Component ---------- */

function PressButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-10 cursor-pointer rounded-xl px-3 text-[13px] font-medium leading-tight transition-colors duration-200 ${
        pressed
          ? "bg-primary text-primary-foreground"
          : "bg-surface text-foreground hover:bg-surface-raised"
      }`}
    >
      {children}
    </button>
  );
}

export default function CadViewer() {
  const reduced = useReducedMotion() ?? false;
  const [presetId, setPresetId] = useState<PresetId>(CAD_PRESETS[0].id);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(!reduced);
  const [zoom, setZoom] = useState(1);
  const preset = CAD_PRESETS.find(({ id }) => id === presetId) ?? CAD_PRESETS[0];

  const [initialScene] = useState<Scene>(() => ({
    model: getCadModel(preset.id),
    yaw: preset.yaw,
    pitch: preset.pitch,
    zoom,
    wireframe,
    autoRotate,
    drag: null,
  }));
  const sceneRef = useRef(initialScene);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Asks for one repaint. Replaced by the drawing effect while mounted. */
  const invalidateRef = useRef<() => void>(() => {});
  const hintId = useId();
  const zoomId = useId();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let raf = 0;
    let last: number | null = null;
    let width = 0;
    let height = 0;

    const paint = () => {
      if (width > 0 && height > 0) drawScene(ctx, sceneRef.current, width, height);
    };

    const schedule = () => {
      if (raf === 0 && !document.hidden) raf = requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      raf = 0;
      const scene = sceneRef.current;
      const spinning = scene.autoRotate && scene.drag === null;
      if (spinning && last !== null) {
        const elapsed = Math.min(now - last, MAX_FRAME_MS);
        scene.yaw = (scene.yaw + elapsed * SPIN_PER_MS) % (Math.PI * 2);
      }
      last = spinning ? now : null;
      paint();
      if (spinning) schedule();
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        schedule();
        return;
      }
      cancelAnimationFrame(raf);
      raf = 0;
      last = null;
    };

    // React attaches wheel listeners as passive, so this one is added by hand.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * 16;
      setZoom((current) => clampZoom(current * Math.exp(-pixels * 0.0015)));
    };

    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Resizing clears the canvas, so repaint before the browser shows it.
      paint();
    });

    invalidateRef.current = schedule;
    observer.observe(canvas);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("visibilitychange", onVisibilityChange);
    schedule();

    return () => {
      invalidateRef.current = () => {};
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    Object.assign(sceneRef.current, { zoom, wireframe, autoRotate });
    invalidateRef.current();
  }, [zoom, wireframe, autoRotate]);

  const rotate = useCallback((yaw: number, pitch: number) => {
    const scene = sceneRef.current;
    scene.yaw += yaw;
    scene.pitch = clampPitch(scene.pitch + pitch);
    invalidateRef.current();
  }, []);

  const showDefaultView = (target: CadPreset) => {
    const scene = sceneRef.current;
    scene.model = getCadModel(target.id);
    scene.yaw = target.yaw;
    scene.pitch = target.pitch;
    setZoom(1);
    invalidateRef.current();
  };

  const selectPreset = (next: CadPreset) => {
    if (next.id === presetId) return;
    setPresetId(next.id);
    showDefaultView(next);
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    if (event.button !== 0 || scene.drag) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    scene.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const { drag } = sceneRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    rotate(dx * DRAG_RADIANS_PER_PX, dy * DRAG_RADIANS_PER_PX);
  };

  // Losing capture follows pointerup and pointercancel, so it covers every way a drag can end.
  const handleDragEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    if (scene.drag?.pointerId !== event.pointerId) return;
    scene.drag = null;
    invalidateRef.current();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft":
        rotate(-KEY_RADIANS, 0);
        break;
      case "ArrowRight":
        rotate(KEY_RADIANS, 0);
        break;
      case "ArrowUp":
        rotate(0, -KEY_RADIANS);
        break;
      case "ArrowDown":
        rotate(0, KEY_RADIANS);
        break;
      case "+":
      case "=":
        setZoom((current) => clampZoom(current * 1.1));
        break;
      case "-":
      case "_":
        setZoom((current) => clampZoom(current / 1.1));
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div role="group" aria-label="Part" className="grid gap-1.5 sm:grid-cols-3">
        {CAD_PRESETS.map((item) => (
          <PressButton
            key={item.id}
            pressed={item.id === presetId}
            onClick={() => selectPreset(item)}
          >
            {item.name}
          </PressButton>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div className="min-w-0">
          <div className="relative h-[240px] overflow-hidden rounded-2xl bg-surface sm:h-[296px]">
            <canvas
              ref={canvasRef}
              role="img"
              tabIndex={0}
              aria-label={`${preset.name}, rotatable 3D preview, ${wireframe ? "wireframe" : "solid"}`}
              aria-describedby={hintId}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onLostPointerCapture={handleDragEnd}
              onKeyDown={handleKeyDown}
              className="absolute inset-0 h-full w-full cursor-grab touch-none select-none rounded-2xl active:cursor-grabbing focus-visible:-outline-offset-2"
            />
          </div>
          <p
            id={hintId}
            className="mt-2 text-center font-mono text-[11px] leading-relaxed text-muted-foreground"
          >
            Drag or use arrow keys to rotate. Scroll or +/- to zoom.
          </p>
        </div>

        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold leading-tight text-foreground">
            {preset.name}
          </h3>
          <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{preset.summary}</p>
          <p className="mt-3 text-[12px] font-medium text-accent-foreground">
            Illustrative dimensions
          </p>
          <dl className="mt-1 text-[12px]">
            {preset.dimensions.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-3 border-b border-border py-1"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="m-0 text-right font-mono text-[11px] text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
            Simplified web previews, not manufacturing files.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="group" aria-label="Display mode" className="flex gap-1.5">
          <PressButton pressed={!wireframe} onClick={() => setWireframe(false)}>
            Solid
          </PressButton>
          <PressButton pressed={wireframe} onClick={() => setWireframe(true)}>
            Wireframe
          </PressButton>
        </div>
        <div className="flex min-w-[180px] flex-1 items-center gap-2">
          <label htmlFor={zoomId} className="text-[13px] text-foreground">
            Zoom
          </label>
          <input
            id={zoomId}
            type="range"
            min={MIN_ZOOM * 100}
            max={MAX_ZOOM * 100}
            step={1}
            value={zoomPercent}
            aria-valuetext={`${zoomPercent}%`}
            onChange={(event) => setZoom(clampZoom(Number(event.target.value) / 100))}
            className="h-10 min-w-0 flex-1 cursor-pointer accent-primary"
          />
          <span className="w-10 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
            {zoomPercent}%
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoRotate}
          onClick={() => setAutoRotate((current) => !current)}
          className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[13px] font-medium text-foreground"
        >
          <span
            aria-hidden="true"
            className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-200 ${
              autoRotate ? "bg-primary" : "bg-muted-foreground"
            }`}
          >
            <span
              className={`h-4 w-4 rounded-full bg-background transition-transform duration-200 ${
                autoRotate ? "translate-x-4" : ""
              }`}
            />
          </span>
          Auto-rotate
        </button>
        <GameButton variant="quiet" onClick={() => showDefaultView(preset)}>
          Reset view
        </GameButton>
      </div>

      <section aria-label="CAD workflow" className="border-t border-border pt-3">
        <h3 className="text-[13px] font-semibold text-foreground">SolidWorks & Onshape workflow</h3>
        <ol className="m-0 mt-1.5 grid list-none grid-cols-2 gap-x-4 gap-y-2 p-0 sm:grid-cols-4">
          {WORKFLOW.map(([title, detail]) => (
            <li key={title}>
              <p className="text-[12px] font-medium text-accent-foreground">{title}</p>
              <p className="text-[12px] leading-snug text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
