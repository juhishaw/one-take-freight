/**
 * Draws a stand-in film so the site works before the real clips exist.
 * It is ONE continuous scene cut into four files, so each clip's last frame
 * equals the next clip's first frame.
 *
 *   npm run clips:placeholder            all four clips (in parallel)
 *   npm run clips:placeholder -- 3       only clip 3
 */
import { createCanvas, type SKRSContext2D } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";

const W = 1280, H = 720, FPS = 24, SECONDS = 6, FRAMES = FPS * SECONDS;
type C = SKRSContext2D;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Eased 0..1 as u travels from a to b. */
const ease = (u: number, a: number, b: number) => {
  const t = clamp((u - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

const DARK = "#071b20", BODY = "#0f2f36", LIT = "#1d4a50", RIM = "#ff9a4d", BOX = "#e8590c", BOX_D = "#a83c05";
const CL = 300, CH = 66;          // container length / height in world units
const BED = 36;                   // trailer deck height
const TRUCK0 = 0, QUAY = 9000;    // container x at the terminal and at the ship

// ---------- the script: every position is a function of (clip, u) ----------
function world(clip: number, u: number) {
  const c1 = clip === 0 ? u : 1, c2 = clip < 1 ? 0 : clip === 1 ? u : 1;
  const c3 = clip < 2 ? 0 : clip === 2 ? u : 1, c4 = clip < 3 ? 0 : u;

  // 1: forklift takes the pallet into the open container
  const forkX = -760 + 330 * ease(c1, 0, 0.24) + 366 * ease(c1, 0.3, 0.68) - 330 * ease(c1, 0.76, 1);
  const forkY = 12 * ease(c1, 0.22, 0.32) - 8 * ease(c1, 0.68, 0.75);
  const palletX = c1 < 0.27 ? -372 : -372 + 366 * ease(c1, 0.3, 0.68);
  const doors = 1 - ease(c1, 0.84, 0.99);

  // 2: reach stacker lifts, truck backs under, container comes down
  const lift = 215 * ease(c2, 0.08, 0.42) - (215 - BED) * ease(c2, 0.66, 0.9);
  const grip = ease(c2, 0, 0.08) * (1 - ease(c2, 0.92, 1));
  const travel = c3 <= 0 ? 0 : QUAY * (0.35 * c3 * c3 * (3 - 2 * c3) + 0.65 * ease(c3, 0, 1));
  const truckX = TRUCK0 + 1000 * (1 - ease(c2, 0.3, 0.66)) + travel;

  // 4: quay crane puts it on the ship, ship leaves
  const hoist = 330 * ease(c4, 0.04, 0.22) - 330 * ease(c4, 0.26, 0.38);
  const onShip = c4 > 0.24;
  const sail = 3400 * Math.pow(clamp((c4 - 0.42) / 0.58), 1.9);
  const boxX = TRUCK0 + travel + (onShip ? sail : 0);
  const boxY = clip === 0 ? 0 : clip === 1 ? lift : BED + (onShip ? mix(hoist, hoist + 92, ease(c4, 0.24, 0.38)) : hoist);

  // camera
  let camX: number, camY: number, zoom: number;
  if (clip === 0) { camX = mix(-420, 120, ease(u, 0.12, 0.95)); camY = 118; zoom = 1.45; }
  else if (clip === 1) {
    const up = ease(u, 0.08, 0.42) - ease(u, 0.64, 0.92);
    camX = mix(120, 200, ease(u, 0.3, 1)); camY = 118 + 120 * up; zoom = mix(1.45, 1.3, ease(u, 0, 1)) - 0.12 * up;
  } else if (clip === 2) {
    camX = travel + 200 + 60 * Math.sin(Math.PI * u); camY = 118; zoom = 1.3 + 0.12 * Math.sin(Math.PI * u);
  } else {
    const back = ease(u, 0.04, 0.95);
    camX = QUAY + 200 + mix(0, 3000, ease(u, 0.4, 1)); camY = mix(118, 520, back); zoom = mix(1.3, 0.36, back);
  }
  return { clip, u, c1, c2, c3, c4, forkX, forkY, palletX, doors, grip, truckX, boxX, boxY, hoist, onShip, sail, camX, camY, zoom, travel };
}
type S = ReturnType<typeof world>;

// ---------- drawing helpers (world space: y points up) ----------
const rect = (g: C, x: number, y: number, w: number, h: number, fill: string) => { g.fillStyle = fill; g.fillRect(x, -y - h, w, h); };
const poly = (g: C, pts: number[], fill: string) => {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], -pts[i + 1]);
  g.closePath(); g.fill();
};
const line = (g: C, x1: number, y1: number, x2: number, y2: number, w: number, stroke: string) => {
  g.strokeStyle = stroke; g.lineWidth = w; g.beginPath(); g.moveTo(x1, -y1); g.lineTo(x2, -y2); g.stroke();
};
function wheel(g: C, x: number, r: number, spin: number) {
  g.save(); g.translate(x, -r);
  g.fillStyle = "#03090b"; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.rotate(spin);
  g.fillStyle = "#5c7d80"; g.beginPath(); g.arc(0, 0, r * 0.6, 0, 7); g.fill();
  g.fillStyle = "#0b2227";
  for (let i = 0; i < 5; i++) { g.rotate((Math.PI * 2) / 5); g.beginPath(); g.arc(r * 0.36, 0, r * 0.13, 0, 7); g.fill(); }
  g.fillStyle = RIM; g.fillRect(-r * 0.08, -r * 0.58, r * 0.16, r * 0.2);
  g.restore();
}
function container(g: C, x: number, y: number, body = BOX, dark = BOX_D, open = 0) {
  rect(g, x, y, CL, CH, body);
  g.fillStyle = dark;
  for (let i = 8; i < CL - 6; i += 12) g.fillRect(x + i, -y - CH + 6, 5, CH - 12);
  rect(g, x, y, CL, 5, dark); rect(g, x, y + CH - 4, CL, 4, "#ffb27a");
  rect(g, x, y, 6, CH, dark); rect(g, x + CL - 6, y, 6, CH, dark);
  if (open > 0.02) { // doors at the left end, swung toward camera
    rect(g, x, y + 5, 5, CH - 9, "#120803");
    poly(g, [x, y + 2, x - 46 * open, y - 6 * open, x - 46 * open, y + CH + 4 * open, x, y + CH - 2], body);
    line(g, x - 30 * open, y + 2, x - 30 * open, y + CH - 2, 3, dark);
  }
}
function craneShape(g: C, x: number, s: number, color: string) {
  g.save(); g.translate(x, 0); g.scale(s, s);
  for (const lx of [0, 90]) line(g, lx, 0, lx, 300, 9, color);
  line(g, 0, 120, 90, 120, 7, color); line(g, 0, 120, 90, 300, 4, color);
  line(g, -190, 300, 250, 300, 11, color);
  line(g, 45, 300, 45, 400, 7, color); line(g, 45, 400, -170, 302, 3, color); line(g, 45, 400, 230, 302, 3, color);
  rect(g, -80, 280, 26, 18, color);
  g.restore();
}

// ---------- scene ----------
function sky(g: C, s: S, horizon: number) {
  const a = g.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  a.addColorStop(0, "#0b3640"); a.addColorStop(0.45, "#2f6a6c"); a.addColorStop(0.78, "#d98d52"); a.addColorStop(1, "#ffc27a");
  g.fillStyle = a; g.fillRect(0, 0, W, H);
  const all = (s.clip + s.u) / 4;
  const sx = mix(930, 760, all), sy = horizon - mix(120, 26, all);
  const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 560);
  glow.addColorStop(0, "rgba(255,226,170,.95)"); glow.addColorStop(0.09, "rgba(255,196,120,.6)"); glow.addColorStop(1, "rgba(255,150,70,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff0cf"; g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill();
  g.fillStyle = "rgba(255,205,150,.16)"; // thin cloud bands
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 397 - s.camX * 0.012) % 1800 + 1800) % 1800 - 250, cy = horizon * (0.16 + ((i * 37) % 50) / 100);
    g.beginPath(); g.ellipse(cx, cy, 170 + (i % 4) * 60, 5 + (i % 3) * 4, 0, 0, 7); g.fill();
  }
  return { sx, sy };
}
function sea(g: C, s: S, horizon: number, sx: number) {
  const a = g.createLinearGradient(0, horizon, 0, H);
  a.addColorStop(0, "#e09a5c"); a.addColorStop(0.1, "#5f7f78"); a.addColorStop(0.5, "#154048"); a.addColorStop(1, "#082127");
  g.fillStyle = a; g.fillRect(0, horizon, W, H - horizon);
  for (let i = 0; i < 260; i++) { // glints under the sun
    const d = ((i * 0.6180339) % 1) ** 1.7, y = horizon + 2 + d * (H - horizon);
    const spread = 26 + d * 420, x = sx + (((i * 0.7548776) % 1) - 0.5) * 2 * spread + Math.sin(i + s.u * 9 + s.clip * 9) * 9;
    g.fillStyle = `rgba(255,206,140,${0.5 * (1 - d * 0.75)})`; g.fillRect(x, y, 10 + d * 46, 1 + d * 2.6);
  }
}
function backdrop(g: C, s: S, horizon: number) {
  const layer = (par: number, scale: number, color: string, draw: (g: C, c: string) => void) => {
    g.save(); g.translate(W / 2 - s.camX * par * s.zoom, horizon); g.scale(scale, scale); draw(g, color); g.restore();
  };
  const z = mix(0.65, 1, clamp(s.zoom));
  layer(0.03, z, "rgba(70,104,104,.75)", (g, c) => { // headland
    poly(g, [-1500, 0, -1200, 60, -900, 38, -620, 96, -300, 52, 40, 78, 260, 20, 420, 0], c);
  });
  layer(0.1, z, "rgba(28,66,72,.9)", (g, c) => { for (let i = 0; i < 7; i++) craneShape(g, -760 + i * 210, 0.5 + (i % 3) * 0.07, c); rect(g, -1200, 0, 1900, 16, c); });
  layer(0.2, z, "#123c43", (g, c) => {
    for (let i = 0; i < 4; i++) craneShape(g, -620 + i * 330, 0.86, c);
    for (let i = 0; i < 26; i++) rect(g, -900 + i * 64, 0, 60, 16 * (1 + ((i * 7) % 4)), i % 5 === 1 ? "#5b3a24" : c);
  });
}
function ground(g: C, s: S) {
  const end = QUAY + 760; // quay edge
  const a = g.createLinearGradient(0, 0, 0, 190);
  a.addColorStop(0, "#5a4a3c"); a.addColorStop(0.08, "#28393b"); a.addColorStop(1, "#08191d");
  g.fillStyle = a; g.fillRect(-4000, 0, end + 4000, s.c4 > 0 ? 190 : 900);
  if (s.c4 > 0) rect(g, -4000, -196, end + 4000, 10, "#04100f");
  g.fillStyle = "rgba(255,196,130,.55)";
  for (let x = -3960; x < end - 60; x += 160) g.fillRect(x, 74, 84, 5);
  if (s.clip >= 2) { // highway barrier
    for (let x = 900; x < QUAY - 900; x += 90) rect(g, x, 0, 6, 26, "#16363b");
    rect(g, 900, 17, QUAY - 1800, 9, "#7a675a");
    for (let x = 1100; x < QUAY - 1000; x += 520) { line(g, x, 0, x, 270, 6, "#0f2c32"); line(g, x, 270, x + 60, 282, 5, "#0f2c32"); rect(g, x + 52, 276, 26, 5, "#ffd9a0"); }
  }
}
function yard(g: C) {
  const tones = [["#17505a", "#0e3a42"], ["#7d3a18", "#5a270d"], ["#23464a", "#163236"], ["#8a6a45", "#654b2e"]];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 1 + ((i * 5 + 2) % 3); j++) {
    const [b, d] = tones[(i * 3 + j) % 4]; container(g, -1500 + i * 312 + (i > 3 ? 520 : 0), j * CH, b, d);
  }
}
function forklift(g: C, s: S) {
  const x = s.forkX, spin = x / 15;
  line(g, x + 6, 0, x + 6, 118, 6, LIT); line(g, x + 14, 4, x + 14, 118, 4, DARK);
  rect(g, x + 14, 4 + s.forkY, 74, 5, "#8aa3a1"); rect(g, x + 12, 4 + s.forkY, 6, 40, "#5e7a79");
  poly(g, [x - 92, 14, x, 14, x, 44, x - 36, 50, x - 40, 62, x - 92, 60], BOX);
  poly(g, [x - 92, 14, x, 14, x, 22, x - 92, 22], BOX_D);
  line(g, x - 80, 60, x - 72, 112, 5, DARK); line(g, x - 4, 44, x - 20, 112, 5, DARK); line(g, x - 76, 112, x - 14, 112, 6, DARK);
  rect(g, x - 70, 60, 26, 8, DARK); rect(g, x - 72, 68, 8, 24, DARK);
  wheel(g, x - 12, 16, spin); wheel(g, x - 74, 13, spin);
}
function pallet(g: C, x: number, y: number) {
  rect(g, x, y, 66, 7, "#8c6239");
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { rect(g, x + 2 + i * 21, y + 8 + j * 21, 20, 20, (i + j) % 2 ? "#c99a66" : "#b98753"); rect(g, x + 10 + i * 21, y + 8 + j * 21, 3, 20, "#e3c194"); }
}
function stacker(g: C, s: S) { // seen head-on, standing behind the container
  if (s.clip > 2) return;
  const cx = 150, top = (s.clip === 1 ? s.boxY : s.clip === 2 ? BED : 0) + CH, y = s.grip > 0 || s.clip === 1 ? top : CH;
  const headY = s.clip === 0 ? CH + 90 : s.clip === 1 ? mix(CH + 90, y, ease(s.c2, 0, 0.08)) + 110 * ease(s.c2, 0.92, 1) : BED + CH + 110;
  rect(g, cx - 74, 24, 148, 74, BODY); rect(g, cx - 74, 92, 148, 5, RIM);
  for (const wx of [-92, 58]) { g.fillStyle = "#03090b"; g.beginPath(); g.roundRect(cx + wx, -72, 34, 72, 9); g.fill(); }
  rect(g, cx - 58, 98, 50, 56, LIT); rect(g, cx - 52, 108, 38, 38, "#e7b27a");
  poly(g, [cx + 2, 70, cx + 34, 70, cx + 26, headY + 34, cx + 10, headY + 34], "#b8480a");
  poly(g, [cx + 8, 90, cx + 14, 90, cx + 14, headY + 30, cx + 11, headY + 30], "#ffa564");
  rect(g, cx - 34, headY + 12, 90, 22, DARK); rect(g, 6, headY + 4, CL - 12, 10, "#d9a01c"); rect(g, 6, headY - 2, 10, 10, DARK); rect(g, CL - 16, headY - 2, 10, 10, DARK);
}
function truck(g: C, s: S) {
  const x = s.truckX, spin = x / 17;
  rect(g, x - 8, BED - 10, CL + 26, 9, DARK); rect(g, x - 8, BED - 3, CL + 16, 3, "#6d8785");
  rect(g, x + CL - 20, 18, 160, 12, DARK);
  poly(g, [x + CL + 24, 22, x + CL + 140, 22, x + CL + 140, 56, x + CL + 128, 66, x + CL + 116, 112, x + CL + 34, 118, x + CL + 24, 110], "#d8dcd4");
  poly(g, [x + CL + 24, 22, x + CL + 140, 22, x + CL + 140, 36, x + CL + 24, 36], "#29474a");
  poly(g, [x + CL + 78, 68, x + CL + 122, 68, x + CL + 111, 104, x + CL + 78, 105], "#123039");
  poly(g, [x + CL + 92, 68, x + CL + 104, 68, x + CL + 96, 104, x + CL + 86, 104], "#e9a869");
  line(g, x + CL + 70, 30, x + CL + 70, 110, 2, "#8f9a94"); rect(g, x + CL + 34, 118, 60, 8, "#d8dcd4");
  rect(g, x + CL + 134, 42, 7, 9, "#fff2c4");
  if (s.c3 > 0 || s.c2 > 0.95) { const b = g.createLinearGradient(x + CL + 140, 0, x + CL + 420, 0); b.addColorStop(0, "rgba(255,236,180,.35)"); b.addColorStop(1, "rgba(255,236,180,0)"); poly(g, [x + CL + 140, 50, x + CL + 420, 70, x + CL + 420, 0, x + CL + 140, 42], b as unknown as string); }
  for (const wx of [24, 62, 100, CL + 14, CL + 114]) wheel(g, x + wx, 17, spin);
}
function ship(g: C, s: S) {
  if (s.clip < 2) return;
  const x = QUAY - 900 + s.sail, bob = Math.sin(s.c4 * 9) * 3 * clamp(s.sail / 200), y = bob - 150;
  poly(g, [x - 60, y + 278, x - 10, y, x + 2250, y, x + 2400, y + 292, x + 2230, y + 278], "#0c2b33");
  poly(g, [x - 21, y + 60, x - 10, y, x + 2250, y, x + 2281, y + 60], "#7c2f0c");
  poly(g, [x - 60, y + 278, x - 58, y + 268, x + 2393, y + 280, x + 2400, y + 292, x + 2230, y + 278], RIM);
  const tones = [["#17505a", "#0e3a42"], ["#8c4218", "#64290c"], ["#2b5a5c", "#1a4042"], ["#a57c4c", "#7a5932"], ["#38484a", "#263436"]];
  const deck = y + 278;
  for (let i = 0; i < 6; i++) {
    if (i === 1) continue; // accommodation block
    const bx = x + 60 + i * 340;
    const n = i === 2 || i === 3 ? 0 : 3 + (i % 2);
    for (let j = 0; j < n; j++) { const [b, d] = tones[(i * 2 + j * 3) % 5]; container(g, bx, deck + j * CH, b, d); }
  }
  const [b, d] = tones[2]; container(g, x + 60 + 3 * 340, deck, b, d);
  rect(g, x + 420, deck, 210, 330, "#c9cdc4"); rect(g, x + 400, deck + 330, 250, 34, "#dfe2d8"); rect(g, x + 408, deck + 340, 234, 14, "#17363c");
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) rect(g, x + 440 + i * 30, deck + 30 + j * 48, 16, 14, (i * j) % 4 === 1 ? "#ffd08a" : "#27474c");
  line(g, x + 520, deck + 364, x + 520, deck + 440, 8, "#c9cdc4"); rect(g, x + 352, deck, 52, 220, BOX); rect(g, x + 352, deck + 190, 52, 14, DARK);
  if (s.sail > 5) { // wake
    const k = clamp(s.sail / 1200); g.fillStyle = `rgba(255,226,190,${0.4 * k})`;
    for (let i = 0; i < 26; i++) g.fillRect(x - 40 - i * 46 * k, -y - 4 + (i % 4) * 7, 64, 4);
    poly(g, [x + 2250, y - 2, x + 2330, y - 2, x + 2284, y + 32 * k], "rgba(255,236,210,.7)");
  }
}
function quayCrane(g: C, s: S) {
  if (s.clip < 2) return;
  const x = QUAY - 330, c = "#0e333a";
  for (const lx of [0, 960]) { line(g, x + lx, 0, x + lx, 860, 26, c); line(g, x + lx + 9, 0, x + lx + 9, 860, 4, "#c96a2c"); }
  line(g, x - 60, 860, x + 1020, 860, 34, c); line(g, x - 60, 876, x + 1020, 876, 4, RIM); line(g, x, 520, x + 960, 520, 12, c);
  if (s.c4 > 0 && s.c4 < 0.5) {
    const y = s.c4 < 0.38 ? mix(700, s.boxY + CH, ease(s.c4, 0, 0.04)) : mix(s.boxY + CH, 700, ease(s.c4, 0.39, 0.5));
    for (const dx of [40, CL - 40]) line(g, QUAY + dx, y + 8, QUAY + dx, 850, 3, "#06181c");
    rect(g, QUAY + 4, y, CL - 8, 12, "#d9a01c");
  } else { for (const dx of [40, CL - 40]) line(g, QUAY + dx, 708, QUAY + dx, 850, 3, "#06181c"); rect(g, QUAY + 4, 700, CL - 8, 12, "#d9a01c"); }
}

export function drawFrame(g: C, clip: number, u: number) {
  const s = world(clip, u);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const groundY = H * 0.66 + s.camY * s.zoom - 118 * 1.0;
  const horizon = mix(groundY - 46 * s.zoom, H * 0.36, ease(s.c4, 0.05, 0.95));
  const { sx } = sky(g, s, horizon);
  sea(g, s, horizon, sx);
  backdrop(g, s, horizon + 2);
  g.save();
  g.translate(W / 2 - s.camX * s.zoom, groundY); g.scale(s.zoom, s.zoom);
  if (s.clip < 3) yard(g);
  ship(g, s);
  if (s.onShip) container(g, s.boxX, s.boxY + Math.sin(s.c4 * 9) * 3 * clamp(s.sail / 200));
  ground(g, s);
  quayCrane(g, s);
  if (s.clip < 3) stacker(g, s);
  if (s.clip === 0 && s.c1 < 0.76) pallet(g, s.palletX, s.forkY);
  if (s.clip >= 1) truck(g, s);
  if (!s.onShip) container(g, s.boxX, s.boxY, BOX, BOX_D, s.clip === 0 ? s.doors : 0);
  if (s.clip < 3) forklift(g, s);
  g.restore();
  // warm haze + vignette
  const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.4, W / 2, H / 2, W * 0.72);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,12,15,.62)");
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function render(clip: number) {
  const cv = createCanvas(W, H), g = cv.getContext("2d");
  const out = `media/raw/clip-${clip + 1}.mp4`;
  const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", `${FPS}`, "-i", "-", "-threads", "2", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
  return new Promise<void>(async (done, fail) => {
    ff.on("close", (code) => (code ? fail(new Error(`ffmpeg exited ${code}`)) : (console.log("wrote", out), done())));
    for (let f = 0; f < FRAMES; f++) {
      drawFrame(g, clip, f / (FRAMES - 1));
      if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
  });
}

const arg = process.argv[2];
if (arg === "sheet") { // contact sheet for checking the drawing quickly
  const cols = 5, w = 384, h = 216, sheet = createCanvas(cols * w, 4 * h), sg = sheet.getContext("2d");
  const cv = createCanvas(W, H), g = cv.getContext("2d");
  for (let c = 0; c < 4; c++) for (let i = 0; i < cols; i++) { drawFrame(g, c, i / (cols - 1)); sg.drawImage(cv, i * w, c * h, w, h); }
  writeFileSync(process.argv[3] ?? "media/sheet.png", sheet.toBuffer("image/png"));
} else {
  mkdirSync("media/raw", { recursive: true });
  if (arg) render(Number(arg) - 1);
  else for (const n of [1, 2, 3, 4]) spawn(process.execPath, [...process.execArgv, process.argv[1], String(n)], { stdio: "inherit" });
}
