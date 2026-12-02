import React, { useRef, useEffect } from "react";
import "./CursorGrid.css";

export type FalloffType = "linear" | "smooth" | "sharp";

export interface CursorGridProps {
  cellSize?: number;
  color?: string;
  radius?: number;
  falloff?: FalloffType;
  holdTime?: number;
  fadeDuration?: number;
  lineWidth?: number;
  maxOpacity?: number;
  fillOpacity?: number;
  gridOpacity?: number;
  cellRadius?: number;
  clickPulse?: boolean;
  pulseSpeed?: number;
  className?: string;
  globalPointer?: boolean;
}

interface Pulse {
  x: number;
  y: number;
  t0: number;
}

const FALLOFF_CURVES: Record<FalloffType, (t: number) => number> = {
  linear: (t: number) => t,
  smooth: (t: number) => t * t * (3 - 2 * t),
  sharp: (t: number) => t * t * t,
};

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const num = parseInt(v.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

const oklchToRgb = (
  lStr: string,
  cStr: string,
  hStr: string
): [number, number, number] => {
  let L = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
  let C = parseFloat(cStr);
  let H = parseFloat(hStr);
  if (hStr.endsWith("rad")) H = H * (180 / Math.PI);
  else if (hStr.endsWith("turn")) H = H * 360;

  if (isNaN(L)) L = 0;
  if (isNaN(C)) C = 0;
  if (isNaN(H)) H = 0;

  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767434036 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  const toSrgb = (c: number) => {
    const clamped = Math.max(0, Math.min(1, c));
    const gamma =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(gamma * 255);
  };

  return [toSrgb(rLin), toSrgb(gLin), toSrgb(bLin)];
};

let rasterCanvas: HTMLCanvasElement | null = null;
let rasterCtx: CanvasRenderingContext2D | null = null;

const rasterizeColor = (cssColor: string): [number, number, number] | null => {
  try {
    if (!rasterCanvas) {
      rasterCanvas = document.createElement("canvas");
      rasterCanvas.width = 1;
      rasterCanvas.height = 1;
      rasterCtx = rasterCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (!rasterCtx) return null;

    rasterCtx.clearRect(0, 0, 1, 1);
    rasterCtx.fillStyle = "#000000";
    rasterCtx.fillStyle = cssColor;
    rasterCtx.fillRect(0, 0, 1, 1);
    const data = rasterCtx.getImageData(0, 0, 1, 1).data;
    const r = data[0] ?? 0;
    const g = data[1] ?? 0;
    const b = data[2] ?? 0;
    const a = data[3] ?? 0;
    if (a > 0 || cssColor.includes("0, 0, 0") || cssColor.includes("black")) {
      return [r, g, b];
    }
  } catch {
    // fallback
  }
  return null;
};

const resolveColor = (
  color: string,
  targetElement?: HTMLElement | null
): [number, number, number] => {
  if (!color) return [217, 70, 239];

  if (color.startsWith("#")) {
    return hexToRgb(color);
  }

  if (typeof document === "undefined") {
    return [217, 70, 239];
  }

  let computed = color.trim();
  const target = targetElement || document.body || document.documentElement;

  if (color.includes("var(") || (!color.startsWith("rgb") && !color.startsWith("oklch"))) {
    const el = document.createElement("span");
    el.style.color = color;
    el.style.display = "none";
    target.appendChild(el);
    computed = getComputedStyle(el).color;
    el.remove();
  }

  // 1. Direct rgb/rgba pattern (comma or space separated)
  const rgbMatch = computed.match(
    /rgba?\(\s*(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/
  );
  if (rgbMatch) {
    return [
      Math.round(Number(rgbMatch[1])),
      Math.round(Number(rgbMatch[2])),
      Math.round(Number(rgbMatch[3])),
    ];
  }

  // 2. Browser Canvas 2D rasterizer (handles CSS Color 4, oklch, lab, hsl, etc.)
  const raster = rasterizeColor(computed);
  if (raster) {
    return raster;
  }

  // 3. Mathematical OKLCH fallback (e.g. Tailwind v4 oklch variables)
  const oklchMatch = computed.match(
    /oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+(?:deg|rad|turn)?)/
  );
  if (oklchMatch && oklchMatch[1] && oklchMatch[2] && oklchMatch[3]) {
    return oklchToRgb(oklchMatch[1], oklchMatch[2], oklchMatch[3]);
  }

  return [217, 70, 239];
};

export const CursorGrid: React.FC<CursorGridProps> = ({
  cellSize = 70,
  color = "#D946EF",
  radius = 140,
  falloff = "smooth",
  holdTime = 400,
  fadeDuration = 800,
  lineWidth = 1.2,
  maxOpacity = 1,
  fillOpacity = 0,
  gridOpacity = 0,
  cellRadius = 0,
  clickPulse = true,
  pulseSpeed = 600,
  className = "",
  globalPointer = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef<CursorGridProps>({});
  const wakeRef = useRef<(() => void) | null>(null);
  const resolvedColorRef = useRef<[number, number, number]>(resolveColor(color));

  propsRef.current = {
    cellSize,
    color,
    radius,
    falloff,
    holdTime,
    fadeDuration,
    lineWidth,
    maxOpacity,
    fillOpacity,
    gridOpacity,
    cellRadius,
    clickPulse,
    pulseSpeed,
    globalPointer,
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Grid state: one alpha + timestamp pair per cell, indexed row-major.
    let cols = 0;
    let rows = 0;
    let offX = 0;
    let offY = 0;
    let alphas = new Float32Array(0);
    let touched = new Float64Array(0);
    let w = 0;
    let h = 0;
    const pulses: Pulse[] = [];
    let raf = 0;
    let running = false;
    let lastFrame = 0;

    const rebuild = () => {
      const p = propsRef.current;
      const currentCellSize = p.cellSize ?? 70;
      w = container.offsetWidth;
      h = container.offsetHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / currentCellSize) + 1;
      rows = Math.ceil(h / currentCellSize) + 1;
      // Center the lattice so edge cells crop evenly on both sides
      offX = (w - cols * currentCellSize) / 2;
      offY = (h - rows * currentCellSize) / 2;
      alphas = new Float32Array(cols * rows);
      touched = new Float64Array(cols * rows);
    };

    const cellCenter = (i: number): [number, number] => {
      const p = propsRef.current;
      const currentCellSize = p.cellSize ?? 70;
      const cx = offX + (i % cols) * currentCellSize + currentCellSize / 2;
      const cy = offY + Math.floor(i / cols) * currentCellSize + currentCellSize / 2;
      return [cx, cy];
    };

    // Light up every cell whose center falls inside the radius, with the
    // configured falloff curve mapping distance to brightness.
    const energize = (x: number, y: number, boost?: number) => {
      const p = propsRef.current;
      const currentCellSize = p.cellSize ?? 70;
      const r = Math.max(p.radius ?? 140, 1);
      const ease = FALLOFF_CURVES[p.falloff ?? "smooth"] ?? FALLOFF_CURVES.linear;
      const now = performance.now();
      const minCol = Math.max(0, Math.floor((x - r - offX) / currentCellSize));
      const maxCol = Math.min(cols - 1, Math.floor((x + r - offX) / currentCellSize));
      const minRow = Math.max(0, Math.floor((y - r - offY) / currentCellSize));
      const maxRow = Math.min(rows - 1, Math.floor((y + r - offY) / currentCellSize));
      if (minCol > maxCol || minRow > maxRow) return;
      for (let cRow = minRow; cRow <= maxRow; cRow++) {
        for (let cCol = minCol; cCol <= maxCol; cCol++) {
          const i = cRow * cols + cCol;
          const [cx, cy] = cellCenter(i);
          const dist = Math.hypot(cx - x, cy - y);
          if (dist > r) continue;
          const level = ease(1 - dist / r) * (p.maxOpacity ?? 1) * (boost ?? 1);
          const currentAlpha = alphas[i] ?? 0;
          if (level > currentAlpha) {
            alphas[i] = level;
            touched[i] = now;
          } else if (level > 0) {
            touched[i] = now;
          }
        }
      }
    };

    const draw = (now: number) => {
      const p = propsRef.current;
      const currentCellSize = p.cellSize ?? 70;
      const dt = Math.min(now - lastFrame, 50);
      lastFrame = now;
      ctx.clearRect(0, 0, w, h);
      const [cr, cg, cb] = resolvedColorRef.current;

      // Optional faint static lattice
      if ((p.gridOpacity ?? 0) > 0) {
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${p.gridOpacity})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let cCol = 0; cCol <= cols; cCol++) {
          const x = Math.round(offX + cCol * currentCellSize) + 0.5;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let cRow = 0; cRow <= rows; cRow++) {
          const y = Math.round(offY + cRow * currentCellSize) + 0.5;
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      }

      // Expanding click pulses hand their energy to cells as they pass
      for (let pi = pulses.length - 1; pi >= 0; pi--) {
        const pulse = pulses[pi];
        if (!pulse) continue;
        const age = (now - pulse.t0) / 1000;
        const ringR = age * (p.pulseSpeed ?? 600);
        if (ringR > Math.hypot(w, h)) {
          pulses.splice(pi, 1);
          continue;
        }
        const band = currentCellSize;
        const minCol = Math.max(0, Math.floor((pulse.x - ringR - band - offX) / currentCellSize));
        const maxCol = Math.min(cols - 1, Math.floor((pulse.x + ringR + band - offX) / currentCellSize));
        const minRow = Math.max(0, Math.floor((pulse.y - ringR - band - offY) / currentCellSize));
        const maxRow = Math.min(rows - 1, Math.floor((pulse.y + ringR + band - offY) / currentCellSize));
        for (let cRow = minRow; cRow <= maxRow; cRow++) {
          for (let cCol = minCol; cCol <= maxCol; cCol++) {
            const i = cRow * cols + cCol;
            const [cx, cy] = cellCenter(i);
            const dist = Math.hypot(cx - pulse.x, cy - pulse.y);
            if (Math.abs(dist - ringR) < band / 2 && (p.maxOpacity ?? 1) > (alphas[i] ?? 0)) {
              alphas[i] = p.maxOpacity ?? 1;
              touched[i] = now;
            }
          }
        }
      }

      let anyVisible = pulses.length > 0;
      const fadeStep = dt / Math.max(p.fadeDuration ?? 800, 16);
      const half = currentCellSize / 2;

      for (let i = 0; i < alphas.length; i++) {
        let a = alphas[i] ?? 0;
        if (a <= 0) continue;
        if (now - (touched[i] ?? 0) > (p.holdTime ?? 400)) {
          a = Math.max(0, a - fadeStep);
          alphas[i] = a;
          if (a <= 0) continue;
        }
        anyVisible = true;

        const [cx, cy] = cellCenter(i);
        const gradient = ctx.createRadialGradient(cx, cy, half * 0.1, cx, cy, currentCellSize);
        gradient.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a})`);
        gradient.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

        const x = cx - half + 0.5;
        const y = cy - half + 0.5;
        const s = currentCellSize - 1;

        ctx.beginPath();
        if ((p.cellRadius ?? 0) > 0) {
          ctx.roundRect(x, y, s, s, p.cellRadius ?? 0);
        } else {
          ctx.rect(x, y, s, s);
        }
        if ((p.fillOpacity ?? 0) > 0) {
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${a * (p.fillOpacity ?? 0)})`;
          ctx.fill();
        }
        ctx.strokeStyle = gradient;
        ctx.lineWidth = p.lineWidth ?? 1.2;
        ctx.stroke();
      }

      if (anyVisible) {
        raf = requestAnimationFrame(draw);
      } else {
        running = false;
        if ((propsRef.current.gridOpacity ?? 0) <= 0) ctx.clearRect(0, 0, w, h);
      }
    };

    const wake = () => {
      if (running) return;
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(draw);
    };
    wakeRef.current = wake;

    const toLocal = (e: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const onPointerMove = (e: PointerEvent) => {
      const [x, y] = toLocal(e);
      energize(x, y);
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.clickPulse) return;
      const [x, y] = toLocal(e);
      pulses.push({ x, y, t0: performance.now() });
      wake();
    };

    const handleResize = () => {
      rebuild();
      wake();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener("resize", handleResize);
    rebuild();
    wake();

    if (globalPointer) {
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerdown", onPointerDown);
    } else {
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerdown", onPointerDown);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", handleResize);
      if (globalPointer) {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerdown", onPointerDown);
      } else {
        container.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerdown", onPointerDown);
      }
    };
  }, [cellSize, globalPointer]);

  // Update resolved color on color change or DOM theme changes
  useEffect(() => {
    const update = () => {
      resolvedColorRef.current = resolveColor(color, containerRef.current);
      wakeRef.current?.();
    };

    update();

    if (color && color.includes("var(")) {
      const observer = new MutationObserver(() => {
        update();
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "style"],
      });
      return () => observer.disconnect();
    }
  }, [color]);

  // Repaint static layers when visual props change while idle
  useEffect(() => {
    wakeRef.current?.();
  }, [gridOpacity, color, lineWidth, maxOpacity, fillOpacity, cellRadius]);

  return (
    <div ref={containerRef} className={`cursor-grid${className ? ` ${className}` : ""}`}>
      <canvas ref={canvasRef} className="cursor-grid__canvas" />
    </div>
  );
};

export default CursorGrid;
