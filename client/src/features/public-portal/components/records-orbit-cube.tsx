import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  FileText,
  Landmark,
  Pause,
  Play,
  Rotate3d,
  ScrollText
} from "lucide-react";
import { COMMON_DOCUMENT_TYPES, type PublicOrdinanceListItem } from "@repo/shared";
import { cn } from "@/lib/utils";
import "./records-orbit-cube.css";

export interface RecordsOrbitCubeProps {
  records: readonly PublicOrdinanceListItem[];
  isLoading?: boolean;
  onSelectDocumentType?: (docType: string) => void;
}

interface OrbitNodeState {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getShortTypeTag(docType: string | null | undefined): string {
  const normalized = (docType ?? "").trim().toLowerCase();
  if (normalized === "executive order") return "EO";
  if (normalized === "office order") return "OO";
  if (normalized === "contract of service") return "COS";
  if (normalized === "ordinance") return "ORD";
  if (normalized === "resolution") return "RES";
  if (normalized === "endorsement") return "END";
  if (normalized === "memo" || normalized === "memorandum") return "MEMO";
  return docType?.trim().slice(0, 6).toUpperCase() || "REC";
}

function computeOrbitNode(
  index: number,
  total: number,
  angleRad: number,
  rx: number,
  ry: number
): OrbitNodeState {
  const theta = angleRad + (index / Math.max(total, 1)) * Math.PI * 2;
  const rawX = Math.cos(theta) * rx;
  const rawZ = Math.sin(theta);
  // Subtle tilt so the elliptical path feels three-dimensional around the cube
  const tiltY = Math.sin(theta) * ry - rawX * 0.12;
  const depthFactor = (rawZ + 1) / 2; // 0 = far back, 1 = front

  return {
    x: rawX,
    y: tiltY,
    scale: 0.84 + depthFactor * 0.18,
    opacity: 0.66 + depthFactor * 0.34,
    zIndex: rawZ >= 0 ? 30 + Math.round(depthFactor * 10) : 5 + Math.round(depthFactor * 10)
  };
}

export function RecordsOrbitCube({
  records,
  isLoading = false,
  onSelectDocumentType
}: RecordsOrbitCubeProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [userPaused, setUserPaused] = useState<boolean>(() => getPrefersReducedMotion());
  const [hoverPaused, setHoverPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const orbitAngleRef = useRef(0.35);
  const cubeRotRef = useRef({ x: -20, y: 34 });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0 });
  const dimsRef = useRef({ rx: 175, ry: 82 });

  const orbitRecords = records.slice(0, 6);
  const fallbackTypes = COMMON_DOCUMENT_TYPES.slice(0, 6);
  const itemCount = orbitRecords.length > 0 ? orbitRecords.length : fallbackTypes.length;
  const isPaused = userPaused || hoverPaused;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateDimensions = () => {
      const width = stage.clientWidth || 360;
      const height = stage.clientHeight || 300;
      // Keep cards safely inside the stage with zero horizontal overflow
      const rx = Math.max(96, Math.min(205, width * 0.36));
      const ry = Math.max(66, Math.min(108, height * 0.31));
      dimsRef.current = { rx, ry };
    };

    updateDimensions();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateDimensions) : null;
    ro?.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isPausedRef.current) {
        orbitAngleRef.current += dt * 0.34;
        if (!dragRef.current.active) {
          cubeRotRef.current.y += dt * 16;
          cubeRotRef.current.x = -19 + Math.sin(now * 0.0007) * 5;
        }
      }

      if (cubeRef.current) {
        cubeRef.current.style.transform = `rotateX(${cubeRotRef.current.x.toFixed(2)}deg) rotateY(${cubeRotRef.current.y.toFixed(2)}deg)`;
      }

      const { rx, ry } = dimsRef.current;
      for (let i = 0; i < itemCount; i += 1) {
        const el = nodeRefs.current[i];
        if (!el) continue;
        const pos = computeOrbitNode(i, itemCount, orbitAngleRef.current, rx, ry);
        el.style.transform = `translate3d(calc(-50% + ${pos.x.toFixed(1)}px), calc(-50% + ${pos.y.toFixed(1)}px), 0) scale(${pos.scale.toFixed(3)})`;
        el.style.opacity = pos.opacity.toFixed(3);
        el.style.zIndex = String(pos.zIndex);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [itemCount]);

  function handleCubePointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  function handleCubePointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    if (!dragRef.current.active || dragRef.current.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
    cubeRotRef.current.y += dx * 0.65;
    cubeRotRef.current.x = Math.max(-55, Math.min(55, cubeRotRef.current.x - dy * 0.55));
  }

  function handleCubePointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    if (dragRef.current.pointerId === event.pointerId) {
      dragRef.current.active = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setIsDragging(false);
    }
  }

  return (
    <div
      ref={stageRef}
      className="cares-cube-stage relative flex h-[300px] w-full items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-gradient-to-br from-card via-card to-primary-subtle/55 sm:h-[350px]"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
    >
      {/* Subtle architectural orbital rings */}
      <div
        aria-hidden="true"
        className="cares-orbit-ring h-[168px] w-[280px] border border-dashed border-primary/25 sm:h-[214px] sm:w-[390px]"
      />
      <div
        aria-hidden="true"
        className="cares-orbit-ring h-[112px] w-[196px] border border-border-subtle/80 sm:h-[144px] sm:w-[270px]"
      />

      {/* Ground shadow beneath the 3D cube */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[67%] h-7 w-28 -translate-x-1/2 rounded-full bg-slate-900/12 blur-md dark:bg-black/45 sm:w-36"
      />

      {/* Central Interactive 3D CARES Product Cube (z-20 so orbiting nodes pass in front & behind) */}
      <div
        className={cn(
          "cares-cube-scene relative z-20 flex h-[156px] w-[156px] items-center justify-center touch-none sm:h-[180px] sm:w-[180px]",
          isDragging ? "cursor-grabbing" : "cursor-grab"
        )}
        onPointerDown={handleCubePointerDown}
        onPointerMove={handleCubePointerMove}
        onPointerUp={handleCubePointerUp}
        onPointerCancel={handleCubePointerUp}
        title="Drag to rotate the CARES Archive Cube"
      >
        <div ref={cubeRef} className="cares-cube">
          {/* Front Face */}
          <div className="cares-cube__face cares-cube__face--front border border-primary/70 bg-slate-900 text-white shadow-md">
            <span className="mb-1 inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-white sm:h-8 sm:w-8">
              <Landmark className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.85} />
            </span>
            <span className="text-sm font-bold tracking-tight sm:text-base">CARES</span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-orange-200 sm:text-[10px]">
              CAUAYAN
            </span>
          </div>

          {/* Right Face */}
          <div className="cares-cube__face cares-cube__face--right border border-orange-300/60 bg-gradient-to-br from-[#d95d00] to-[#b84600] text-white shadow-md">
            <ScrollText className="mb-1 h-5 w-5 text-white sm:h-6 sm:w-6" strokeWidth={1.85} />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">
              ARCHIVE
            </span>
            <span className="mt-0.5 text-[9px] font-medium text-white/95">CITY RECORDS</span>
          </div>

          {/* Left Face */}
          <div className="cares-cube__face cares-cube__face--left border border-border bg-card text-card-foreground shadow-sm">
            <FileText className="mb-1 h-5 w-5 text-primary sm:h-6 sm:w-6" strokeWidth={1.85} />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-card-foreground sm:text-[11px]">
              PUBLIC
            </span>
            <span className="mt-0.5 text-[9px] text-muted-foreground">OPEN ACCESS</span>
          </div>

          {/* Back Face */}
          <div className="cares-cube__face cares-cube__face--back border border-slate-700 bg-slate-900 text-white shadow-md">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-primary">
              ISABELA
            </span>
            <span className="mt-1 text-xs font-bold tracking-tight sm:text-sm">CARES v2</span>
          </div>

          {/* Top Face */}
          <div className="cares-cube__face cares-cube__face--top border border-primary-subtle-border bg-primary-subtle text-sidebar-accent-foreground">
            <div className="h-9 w-9 rounded-lg border-2 border-primary/40 sm:h-11 sm:w-11" />
          </div>

          {/* Bottom Face */}
          <div className="cares-cube__face cares-cube__face--bottom border border-slate-800 bg-slate-800" />
        </div>
      </div>

      {/* Orbiting Record Satellites */}
      {isLoading ? (
        Array.from({ length: 6 }, (_, index) => (
          <div
            key={`orbit-skeleton-${index}`}
            ref={(el) => {
              nodeRefs.current[index] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 w-[124px] rounded-lg border border-border-subtle bg-card/95 p-2 shadow-xs sm:w-[152px]"
          >
            <div className="h-3 w-16 rounded bg-muted" />
            <div className="mt-1.5 h-3 w-full rounded bg-muted" />
          </div>
        ))
      ) : orbitRecords.length > 0 ? (
        orbitRecords.map((item, index) => {
          const docket = item.number?.trim() || `#${item.id}`;
          const title = item.title?.trim() || "Untitled Record";
          const shortTag = getShortTypeTag(item.documentType);

          return (
            <div
              key={item.id}
              ref={(el) => {
                nodeRefs.current[index] = el;
              }}
              className="absolute left-1/2 top-1/2 will-change-transform"
            >
              <Link
                to={`/ordinances/${item.id}`}
                onFocus={() => setHoverPaused(true)}
                onBlur={() => setHoverPaused(false)}
                title={`${docket}: ${title}`}
                className="group block w-[132px] rounded-lg border border-border bg-card/95 px-2.5 py-2 shadow-sm transition-colors duration-150 hover:border-primary hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-[162px] sm:px-3 sm:py-2.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate font-mono text-[10px] font-semibold text-sidebar-accent-foreground sm:text-[11px]">
                    {docket}
                  </span>
                  <span className="shrink-0 rounded bg-primary-subtle px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sidebar-accent-foreground">
                    {shortTag}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] font-medium leading-snug text-foreground group-hover:text-sidebar-accent-foreground sm:text-xs">
                  {title}
                </p>
              </Link>
            </div>
          );
        })
      ) : (
        fallbackTypes.map((docType, index) => (
          <div
            key={docType}
            ref={(el) => {
              nodeRefs.current[index] = el;
            }}
            className="absolute left-1/2 top-1/2 will-change-transform"
          >
            <button
              type="button"
              onClick={() => onSelectDocumentType?.(docType)}
              onFocus={() => setHoverPaused(true)}
              onBlur={() => setHoverPaused(false)}
              className="block w-[124px] cursor-pointer rounded-lg border border-border bg-card/95 px-3 py-2 text-left shadow-sm transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-[144px]"
            >
              <span className="font-mono text-[10px] font-semibold uppercase text-sidebar-accent-foreground">
                {getShortTypeTag(docType)}
              </span>
              <p className="mt-0.5 truncate text-xs font-medium text-foreground">{docType}</p>
            </button>
          </div>
        ))
      )}

      {/* Stage Footer Controls: Drag hint + Orbit Play/Pause */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-40 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-card/90 px-2 py-1 text-[11px] font-medium text-muted-foreground">
          <Rotate3d className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
          <span>Drag cube or click a record</span>
        </span>

        <button
          type="button"
          onClick={() => setUserPaused((prev) => !prev)}
          aria-pressed={userPaused}
          aria-label={userPaused ? "Resume record orbit" : "Pause record orbit"}
          className="pointer-events-auto inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border bg-card/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs transition-colors hover:border-primary hover:text-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {userPaused ? (
            <>
              <Play className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
