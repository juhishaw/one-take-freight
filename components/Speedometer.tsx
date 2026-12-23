"use client";

import { useRef } from "react";
import { useFrame } from "@/lib/scroll-engine/react";
import { site } from "@/site.config";

const { max, unit } = site.speedometer;
const START = -120, SWEEP = 240, R = 84;
const at = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)].map((n) => n.toFixed(2));
};
const arc = `M${at(START, R)} A${R} ${R} 0 1 1 ${at(START + SWEEP, R)}`;
const ticks = Array.from({ length: 25 }, (_, i) => START + (SWEEP * i) / 24);

/** Needle and number come straight from scroll speed: stop scrolling and the truck coasts to a halt. */
export function Speedometer() {
  const needle = useRef<SVGGElement>(null);
  const sweep = useRef<SVGPathElement>(null);
  const number = useRef<SVGTextElement>(null);
  useFrame(({ speed }) => {
    const t = 1 - Math.exp(-speed / 0.9);
    needle.current?.setAttribute("transform", `rotate(${(START + SWEEP * t).toFixed(2)} 100 100)`);
    sweep.current?.setAttribute("stroke-dashoffset", (1 - t).toFixed(4));
    if (number.current) number.current.textContent = String(Math.round(max * t));
  });
  return (
    <svg aria-hidden viewBox="0 0 200 176" className="w-32 shrink-0 self-end md:w-[min(17rem,30svh)]">
      <circle cx="100" cy="100" r="97" fill="rgb(6 18 22 / .72)" />
      <path d={arc} fill="none" stroke="rgb(255 255 255 / .35)" strokeWidth="1.5" />
      <path ref={sweep} d={arc} pathLength={1} strokeDasharray="1" strokeDashoffset="1" fill="none" stroke="var(--accent)" strokeWidth="5" />
      {ticks.map((deg, i) => {
        const major = i % 4 === 0;
        const [x1, y1] = at(deg, R - 6), [x2, y2] = at(deg, major ? R - 17 : R - 11), [tx, ty] = at(deg, R - 27);
        return (
          <g key={deg}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="white" strokeWidth={major ? 1.6 : 0.8} />
            {major && <text x={tx} y={Number(ty) + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill="white">{(max * i) / 24}</text>}
          </g>
        );
      })}
      <g ref={needle} transform={`rotate(${START} 100 100)`}>
        <path d="M98.4 104 L99.4 30 L100.6 30 L101.6 104Z" fill="var(--accent)" />
      </g>
      <circle cx="100" cy="100" r="5" fill="white" />
      <text ref={number} x="100" y="143" textAnchor="middle" fontSize="34" className="figure" fill="white">0</text>
      <text x="100" y="159" textAnchor="middle" fontSize="12" fontWeight="600" fill="white">{unit}</text>
    </svg>
  );
}
