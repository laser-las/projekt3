"use client";

import { useState } from "react";

const UP = "#2dbf88";
const DOWN = "#f5455c";

function path(values: number[], w: number, h: number, pad = 4) {
  const min = Math.min(...values), max = Math.max(...values);
  const span = Math.max(max - min, Math.abs(max) * 0.04, 1e-9); // minsta spann: små rörelser ska se små ut
  return values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
}

export function Sparkline({ values, up, width = 130, height = 34 }: { values: number[]; up?: boolean; width?: number; height?: number }) {
  const pts = path(values, width, height);
  const isUp = up ?? values[values.length - 1] >= values[0];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="max-w-full" aria-hidden>
      <polyline fill="none" stroke={isUp ? UP : DOWN} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
        points={pts.map((p) => p.join(",")).join(" ")} />
    </svg>
  );
}

export function AreaChart({ values, height = 260, up }: { values: number[]; height?: number; up?: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const w = 600, h = 200;
  if (!values.length) return null;
  const pts = path(values, w, h, 6);
  const line = pts.map((p) => p.join(",")).join(" ");
  const isUp = up ?? values[values.length - 1] >= values[0];
  const color = isUp ? UP : DOWN;
  const point = active === null ? null : pts[active];

  function selectPoint(clientX: number, bounds: DOMRect) {
    const fraction = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
    setActive(Math.round(fraction * (values.length - 1)));
  }

  return (
    <div className="relative select-none" onPointerLeave={() => setActive(null)}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ height }} className="w-full cursor-crosshair" role="img" aria-label="Prisutveckling. Håll muspekaren över grafen för att se värden."
        onPointerMove={(event) => selectPoint(event.clientX, event.currentTarget.getBoundingClientRect())}
        onPointerDown={(event) => selectPoint(event.clientX, event.currentTarget.getBoundingClientRect())}>
        <polygon points={`0,${h} ${line} ${w},${h}`} fill={color} opacity="0.14" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {point && <>
          <line x1={point[0]} x2={point[0]} y1="0" y2={h} stroke={color} strokeOpacity="0.45" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          <circle cx={point[0]} cy={point[1]} r="5" fill="#151a21" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </>}
      </svg>
      {point && <div className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-lg" style={{ left: `${(point[0] / w) * 100}%` }}>
        <p className="font-semibold text-ink">{new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 2 }).format(values[active!])}</p>
        <p className="mt-0.5 text-muted">Punkt {active! + 1} av {values.length}</p>
      </div>}
    </div>
  );
}

export function Donut({ parts, trackColor = "#232834" }: { parts: { label: string; value: number; color: string }[]; trackColor?: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const r = 40, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox="0 0 100 100" className="mx-auto h-44 w-44 -rotate-90" role="img" aria-label="Fördelning">
      <circle cx="50" cy="50" r={r} fill="none" stroke={trackColor} strokeWidth="14" />
      {total > 0 && parts.map((p) => {
        const len = (p.value / total) * c;
        const el = (
          <circle key={p.label} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="14"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}
