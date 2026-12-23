"use client";

import { useRef } from "react";
import { useActiveClip, useFrame } from "@/lib/scroll-engine/react";
import { site } from "@/site.config";

/** Warehouse → Port → Road → Sea. Vertical on wide screens, a slim bar under the header on phones. */
export function Rail() {
  const fill = useRef<HTMLSpanElement>(null);
  const active = useActiveClip();
  useFrame(({ progress }) => fill.current?.style.setProperty("--p", String(progress)));

  return (
    <nav aria-label="Journey" className="rail fixed inset-x-5 top-[4.5rem] z-20 md:inset-x-auto md:right-10 md:top-1/2 md:-translate-y-1/2">
      <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/45 md:inset-x-auto md:inset-y-3 md:right-0 md:h-auto md:w-px" />
      <span ref={fill} aria-hidden className="absolute inset-x-0 top-0 h-[3px] origin-left bg-accent [transform:scaleX(var(--p,0))] md:inset-x-auto md:inset-y-3 md:-right-px md:h-auto md:w-[3px] md:origin-top md:[transform:scaleY(var(--p,0))]" />
      <ol className="flex justify-between md:h-64 md:flex-col md:items-end">
        {site.chapters.map((c, i) => (
          <li key={c.id}>
            <a
              href={`#${c.id}`}
              aria-current={i === active ? "step" : undefined}
              className={`label inline-flex min-h-7 items-center pt-1 [text-shadow:0_0_10px_rgb(6_18_22/.95),0_0_3px_rgb(6_18_22/.9)] hover:text-accent md:pr-5 md:pt-0 ${i === active ? "font-bold text-paper underline decoration-accent decoration-2 underline-offset-[6px]" : "text-white/90"}`}
            >
              {c.rail}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
