"use client";

import { useRef } from "react";
import { useFrame } from "@/lib/scroll-engine/react";
import { localOf } from "@/lib/scroll-engine/timeline";
import { site } from "@/site.config";

const PATH = "M10 62 C120 62 150 26 260 26 S400 66 520 60 S690 20 790 24 S930 50 990 44";
/** Wheel turns over the whole road clip. */
const TURNS = 26;

/** A slice of map. The line draws itself, and the little truck's wheels turn with the distance you scroll. */
export function RouteStrip({ reduced }: { reduced: boolean }) {
  const path = useRef<SVGPathElement>(null);
  const truck = useRef<SVGGElement>(null);
  const wheels = useRef<(SVGGElement | null)[]>([]);
  useFrame(({ progress }) => {
    const line = path.current;
    if (!line || !truck.current) return;
    const t = reduced ? 1 : localOf(progress, site.chapters.length, 2);
    line.style.strokeDashoffset = String(1 - t);
    const length = line.getTotalLength();
    const a = line.getPointAtLength(t * length), b = line.getPointAtLength(Math.min(length, t * length + 4)), z = line.getPointAtLength(Math.max(0, t * length - 4));
    truck.current.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${(Math.atan2(b.y - z.y, b.x - z.x) * 180) / Math.PI})`);
    wheels.current.forEach((w) => w?.setAttribute("transform", `rotate(${t * TURNS * 360})`));
  });
  return (
    <div aria-hidden className="min-w-0 grow">
      <svg viewBox="0 0 1000 86" className="w-full overflow-visible">
        <path d={PATH} fill="none" stroke="rgb(255 255 255 / .6)" strokeWidth="1.5" strokeDasharray="3 8" vectorEffect="non-scaling-stroke" />
        <path ref={path} d={PATH} pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: 1 }} fill="none" stroke="var(--accent)" strokeWidth="5" />
        <g ref={truck}>
          <g className="scale-[2.4] md:scale-[1.4]">
            <path d="M-38 -21h29v14h-29z" fill="var(--accent)" />
            <path d="M-7 -19h8l5 7v6h-45v-2h32z" fill="white" />
            {[-32, -24, 0].map((x, i) => (
              <g key={x} transform={`translate(${x} -4)`}>
                <g ref={(el) => { wheels.current[i] = el; }}>
                  <circle r="3.8" fill="var(--ink)" stroke="white" strokeWidth="1" />
                  <path d="M-3 0h6M0 -3v6" stroke="white" strokeWidth=".9" />
                </g>
              </g>
            ))}
          </g>
        </g>
      </svg>
      <div className="label flex justify-between">{site.route.map((stop) => <span key={stop}>{stop}</span>)}</div>
    </div>
  );
}
