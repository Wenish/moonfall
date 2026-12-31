import { Container, Graphics } from "pixi.js";
import { CHARMS } from "../shared/charms.js";
import { PALETTE, mixColor as mix } from "./style.js";
import { COLORS } from "./theme.js";

/*
 * The charms of The Long Night as small signs, drawn in code. Each is one thing cut from flat planes, lit from the top left like the
 * creatures: `L` is a plane in the light, `M` one beside it and `D` one in the shade. Around (0, 0), about 28 wide.
 */

const WARM = [0xffe2b0, 0xffb45e, 0xb4643a], COLD = [0xc4fff6, 0x40e5d0, 0x1f7f8c], PINK = [0xffc2e4, 0xff4fad, 0x97276f], VIOLET = [0xe2ccff, 0xa66bff, 0x583098];
const BONE = [0xfff6e2, 0xd9cbb8, 0x8d7c84], STONE = [0xb9b0dc, 0x7d74a6, 0x463f68], GREEN = [0xd4ffb0, 0x7ed65f, 0x357a48], RED = [0xffb29a, 0xff5a3c, 0x99263a], BLUE = [0xbfe2ff, 0x4da3ff, 0x2a549c];
const INK = PALETTE.void;

type Paint = (g: Graphics) => void;
const p = (g: Graphics, color: number, ...points: number[]) => g.poly(points).fill(color);
const dot = (g: Graphics, color: number, x: number, y: number, r: number) => g.circle(x, y, r).fill(color);
/** A ball with a lit side. */
const ball = (g: Graphics, [L, M, D]: number[], x: number, y: number, r: number) => dot(dot(dot(g, D, x, y, r), M, x - r * 0.14, y - r * 0.14, r * 0.8), L, x - r * 0.34, y - r * 0.36, r * 0.3);
const line = (g: Graphics, color: number, width: number, ...points: number[]) => {
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) { g.lineTo(points[i], points[i + 1]); }
  return g.stroke({ width, color, cap: "round", join: "round" });
};
const flame = (g: Graphics, [L, M, D]: number[], x: number, y: number, s: number) => {
  p(g, D, x, y - 13 * s, x + 9 * s, y + 1 * s, x + 6 * s, y + 10 * s, x - 6 * s, y + 10 * s, x - 9 * s, y + 2 * s, x - 4 * s, y - 3 * s);
  p(g, M, x, y - 13 * s, x + 4 * s, y + 1 * s, x + 2 * s, y + 10 * s, x - 6 * s, y + 10 * s, x - 9 * s, y + 2 * s, x - 4 * s, y - 3 * s);
  p(g, L, x - 1 * s, y - 2 * s, x + 3 * s, y + 5 * s, x + 1 * s, y + 10 * s, x - 4 * s, y + 10 * s, x - 5 * s, y + 5 * s);
};
const skull = (g: Graphics, [L, M, D]: number[], x: number, y: number, s: number) => {
  p(g, M, x - 9 * s, y - 5 * s, x - 5 * s, y - 11 * s, x + 5 * s, y - 11 * s, x + 9 * s, y - 5 * s, x + 8 * s, y + 3 * s, x + 4 * s, y + 5 * s, x + 4 * s, y + 10 * s, x - 4 * s, y + 10 * s, x - 4 * s, y + 5 * s, x - 8 * s, y + 3 * s);
  p(g, L, x - 9 * s, y - 5 * s, x - 5 * s, y - 11 * s, x + 1 * s, y - 11 * s, x - 1 * s, y - 3 * s, x - 8 * s, y + 3 * s);
  p(g, D, x + 5 * s, y - 11 * s, x + 9 * s, y - 5 * s, x + 8 * s, y + 3 * s, x + 6 * s, y - 2 * s);
  p(g, INK, x - 6 * s, y - 3 * s, x - 1.5 * s, y - 2 * s, x - 2.5 * s, y + 2.5 * s, x - 6 * s, y + 1.5 * s);
  p(g, INK, x + 6 * s, y - 3 * s, x + 1.5 * s, y - 2 * s, x + 2.5 * s, y + 2.5 * s, x + 6 * s, y + 1.5 * s);
};
const leafy = (g: Graphics, [L, M]: number[], x: number, y: number, dx: number, dy: number, w: number) => {
  const nx = -dy * w, ny = dx * w, mx = x + dx * 0.5, my = y + dy * 0.5;
  p(g, L, x, y, mx + nx, my + ny, x + dx, y + dy);
  p(g, M, x, y, mx - nx, my - ny, x + dx, y + dy);
};
const lantern = (g: Graphics, [L, M, D]: number[]) => {
  g.arc(0, -9, 5, Math.PI, 0).stroke({ width: 2, color: STONE[0] });
  p(g, STONE[1], -7, -9, 7, -9, 9, -6, -9, -6);
  p(g, D, -8, -6, 8, -6, 7, 9, -7, 9);
  p(g, M, -8, -6, 3, -6, 2, 9, -7, 9);
  flame(g, [0xffffff, L, M], 0, 2, 0.55);
  p(g, STONE[2], -9, 9, 9, 9, 7, 13, -7, 13);
};

const SIGNS: Record<string, Paint> = {
  ember: (g) => { flame(g, WARM, 0, 1, 1); },
  cup: (g) => { g.ellipse(9, 2, 5, 5).stroke({ width: 3, color: COLD[2] }); p(g, COLD[2], -10, -5, 9, -5, 6, 10, -6, 10); p(g, COLD[1], -10, -5, 2, -5, 0, 10, -6, 10); g.ellipse(-0.5, -5, 9.5, 3).fill(COLD[0]).ellipse(-0.5, -4.7, 7, 1.9).fill(0x5a3426); line(g, BONE[0], 2, -4, -10, -3, -13); line(g, BONE[0], 2, 2, -10, 3, -13); },
  battery: (g) => { p(g, STONE[2], -8, -8, 8, -8, 8, 13, -8, 13); p(g, STONE[1], -8, -8, 1, -8, 1, 13, -8, 13); p(g, STONE[0], -4, -13, 4, -13, 4, -8, -4, -8); p(g, WARM[1], 2, -6, -5, 4, 0, 4, -2, 11, 5, 1, 0, 1); },
  needle: (g) => { g.circle(0, 0, 13).fill(BONE[2]).circle(0, 0, 10.5).fill(INK); p(g, RED[1], 0, 0, -3.4, -1.6, 6, -8, 1.8, 3); p(g, BONE[0], 0, 0, 3.4, 1.6, -6, 8, -1.8, -3); dot(g, WARM[0], 0, 0, 1.8); },
  thorn: (g) => { g.circle(0, 0, 8.5).stroke({ width: 4, color: GREEN[2] }).circle(-0.6, -0.6, 8.5).stroke({ width: 2, color: GREEN[1] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 - 1.2, c = Math.cos(a), s = Math.sin(a); p(g, i % 2 ? GREEN[0] : GREEN[1], c * 9 - s * 3, s * 9 + c * 3, c * 9 + s * 3, s * 9 - c * 3, c * 15, s * 15); } },
  seed: (g) => { p(g, WARM[2], 0, 13, 8, 5, 6, -2, -6, -2, -8, 5); p(g, WARM[1], 0, 13, -8, 5, -6, -2, 1, -2); leafy(g, GREEN, 0, -2, 9, -9, 0.45); leafy(g, GREEN, 0, -2, -7, -10, 0.45); },
  scarf: (g) => { p(g, RED[2], -12, -7, 12, -7, 9, 2, -9, 2); p(g, RED[1], -12, -7, 4, -7, 2, 2, -9, 2); p(g, RED[1], 0, 0, 7, 0, 9, 11, 1, 12); p(g, RED[2], 7, 0, 9, 11, 6, 11.4, 4, 0); for (let i = 0; i < 3; i++) { line(g, RED[0], 1.6, 2.4 + i * 2.8, 12, 2.6 + i * 2.8, 14.5); } line(g, RED[0], 1.6, -9, -4, -6, 0); line(g, RED[0], 1.6, -3, -5, -1, 0); },
  drum: (g) => { p(g, RED[2], -12, -4, 12, -4, 9, 11, -9, 11); p(g, RED[1], -12, -4, 0, -4, 0, 11, -9, 11); g.ellipse(0, -4, 12, 5).fill(BONE[0]).ellipse(0, -4, 7, 2.6).fill(BONE[1]); line(g, WARM[1], 1.6, -11, 0, -5, 10, 0, 1, 5, 10, 11, 0); },
  mitten: (g) => { p(g, BLUE[2], -8, 5, -8, -7, -3, -12, 3, -12, 7, -7, 7, -2, 11, -6, 14, -2, 8, 6, 8, 8, -8, 8); p(g, BLUE[1], -8, 5, -8, -7, -3, -12, 0, -12, -1, 8, -8, 8); p(g, BONE[0], -10, 7, 10, 7, 10, 13, -10, 13); p(g, BONE[1], 1, 7, 10, 7, 10, 13, 1, 13); p(g, BLUE[0], -4, -6, -1, -2, -4, 2, -7, -2); },
  moth: (g) => { p(g, VIOLET[1], 0, -2, -13, -10, -12, 1, -5, 5); p(g, VIOLET[2], 0, -2, 13, -10, 12, 1, 5, 5); p(g, VIOLET[0], 0, 0, -9, 4, -7, 11, -2, 8); p(g, VIOLET[1], 0, 0, 9, 4, 7, 11, 2, 8); dot(g, WARM[0], -8.5, -4, 2.2); dot(g, WARM[1], 8.5, -4, 2.2); g.ellipse(0, 1, 2.4, 8).fill(BONE[0]); line(g, BONE[1], 1.5, -1, -7, -4, -12); line(g, BONE[1], 1.5, 1, -7, 4, -12); },
  ribbon: (g) => { p(g, RED[1], 0, -2, -12, -10, -12, 5); p(g, RED[2], 0, -2, 12, -10, 12, 5); p(g, RED[0], 0, -2, -12, -10, -9, -3); p(g, RED[2], -2, 0, -8, 13, -4, 11, -1, 13, 1, 1); p(g, RED[1], 2, 0, 8, 13, 4, 11, 1, 13, -1, 1); p(g, RED[0], -3, -5, 3, -5, 3, 2, -3, 2); },
  feather: (g) => { p(g, BONE[1], -9, 13, -6, 0, 3, -11, 11, -14, 9, -4, 1, 6); p(g, BONE[0], -9, 13, -6, 0, 3, -11, 11, -14); p(g, INK, 11, -14, 9, -4, 5, -5, 6, -11); line(g, STONE[1], 1.5, -10, 14, 8, -10); },
  jar: (g) => { p(g, COLD[2], -8, -7, 8, -7, 10, -3, 9, 13, -9, 13, -10, -3); p(g, 0x2c5f74, -8, -7, 0, -7, -1, 13, -9, 13, -10, -3); p(g, STONE[0], -7, -12, 7, -12, 7, -7, -7, -7); for (const [x, y, r] of [[-3, 7, 3], [4, 1, 2.4], [-4, -1, 1.8], [5, 9, 1.6]]) { g.circle(x, y, r * 2).fill({ color: WARM[1], alpha: 0.35 }); dot(g, WARM[0], x, y, r * 0.8); } },
  purse: (g) => { p(g, VIOLET[2], -4, -6, 4, -6, 12, 6, 8, 13, -8, 13, -12, 6); p(g, VIOLET[1], -4, -6, 1, -6, 0, 13, -8, 13, -12, 6); p(g, VIOLET[0], -7, -12, 0, -9, 7, -12, 4, -6, -4, -6); line(g, WARM[1], 2.4, -5, -6, 5, -6); g.star(0, 4, 4, 5, 2).fill(WARM[0]); },
  plaster: (g) => { p(g, BONE[1], -13, 2, 2, -13, 13, -2, -2, 13); p(g, BONE[0], -13, 2, 2, -13, 7, -8, -8, 7); p(g, WARM[1], -5, 0, 0, -5, 5, 0, 0, 5); dot(g, BONE[2], -7.5, 3, 1); dot(g, BONE[2], 3, -7.5, 1); dot(g, BONE[2], 7.5, -3, 1); dot(g, BONE[2], -3, 7.5, 1); },
  loupe: (g) => { line(g, WARM[2], 5, 5, 5, 12, 12); g.circle(-3, -3, 9.5).fill(WARM[1]).circle(-3, -3, 7).fill(BLUE[2]); g.moveTo(-3, -3).arc(-3, -3, 7, 2.4, 4.6).lineTo(-3, -3).fill(BLUE[0]); },
  screws: (g) => { p(g, WARM[2], -12, 0, 12, 0, 10, 13, -10, 13); p(g, WARM[1], -12, 0, 2, 0, 1, 13, -10, 13); for (const [x, y, a] of [[-6, -6, -0.3], [2, -8, 0.1], [8, -5, 0.5]]) { const c = Math.cos(a), s = Math.sin(a); line(g, STONE[1], 3, x, y, x - s * 8, y + c * 8); line(g, STONE[0], 3.4, x - c * 4, y - s * 4, x + c * 4, y + s * 4); } },
  mask: (g) => { p(g, BONE[2], 0, -13, 11, -9, 10, 4, 0, 13, -10, 4, -11, -9); p(g, BONE[0], 0, -13, -11, -9, -10, 4, 0, 13); p(g, INK, -8, -4, -2, -2, -4, 2, -8, 1); p(g, INK, 8, -4, 2, -2, 4, 2, 8, 1); line(g, VIOLET[2], 2, 3, -13, 6, -8, 3, -4); line(g, VIOLET[2], 2, 0, 12, 2, 7, -1, 5); },
  photo: (g) => { p(g, BONE[1], -11, -10, 9, -13, 12, 10, -8, 13); p(g, BONE[0], -11, -10, 9, -13, 10, -4, -10, -1); p(g, BLUE[2], -8, -8, 7, -10.2, 8.8, 4, -6.4, 6.2); dot(g, WARM[0], 3.5, -5.5, 2.6); p(g, VIOLET[1], -6.4, 6.2, -3, -2, 1, 1, 4, -1, 8.8, 4); },
  fan: (g) => { for (const [a, c] of [[-0.75, VIOLET], [-0.25, BLUE], [0.25, PINK], [0.75, WARM]] as const) { const s = Math.sin(a), k = Math.cos(a), at = (x: number, y: number) => [x * k - y * s, 12 + x * s + y * k]; p(g, INK, ...at(-5.4, -25), ...at(5.4, -25), ...at(4, 0), ...at(-4, 0)); p(g, c[1], ...at(-4.4, -24), ...at(4.4, -24), ...at(3.2, -3), ...at(-3.2, -3)); p(g, c[0], ...at(-4.4, -24), ...at(-1.6, -24), ...at(-1.2, -3), ...at(-3.2, -3)); } },
  gloves: (g) => { p(g, GREEN[2], -8, 7, -9, -5, -5, -5, -5, -12, -2, -13, -1, -5, 0, -14, 3.4, -14, 3.4, -5, 5, -11, 8, -10, 7, 0, 11, -4, 13, -1, 7, 7); p(g, GREEN[1], -8, 7, -9, -5, -5, -5, -5, -12, -2, -13, -1, -5, -1, 7); p(g, WARM[1], -9, 7, 8, 7, 8, 13, -9, 13); p(g, WARM[0], -9, 7, -1, 7, -1, 13, -9, 13); },
  skates: (g) => { p(g, RED[2], -8, -13, 1, -13, 2, -4, 11, -1, 12, 5, -9, 5); p(g, RED[1], -8, -13, -3, -13, -3, 5, -9, 5); p(g, BONE[0], -9, -13, 2, -13, 2, -10, -9, -10); p(g, STONE[1], -10, 5, 13, 5, 13, 7, -10, 7); ball(g, WARM, -6, 10, 3.6); ball(g, WARM, 8, 10, 3.6); },

  whistle: (g) => { p(g, STONE[1], -13, -7, 5, -7, 5, -1, -13, -1); p(g, STONE[0], -13, -7, 5, -7, 5, -5, -13, -5); ball(g, STONE, 4, 3, 9); dot(g, INK, 4, 3, 3); p(g, INK, -6, -7, -2, -7, -4, -3); line(g, WARM[1], 2, 8, -10, 10, -13); line(g, WARM[1], 2, 13, -6, 15, -8); },
  bell: (g) => { p(g, WARM[2], -12, 7, -8, -4, -3, -9, 3, -9, 8, -4, 12, 7); p(g, WARM[1], -12, 7, -8, -4, -3, -9, 1, -9, 1, 7); p(g, WARM[0], -9, 3, -6, -4, -3, -6, -4, 3); p(g, STONE[1], -13, 7, 13, 7, 13, 11, -13, 11); dot(g, WARM[0], 0, -11, 2.6); },
  fang: (g) => { p(g, BONE[2], -8, -11, 9, -11, 6, 1, -2, 14, 0, 0); p(g, BONE[0], -8, -11, 3, -11, 1, 1, -2, 14, -3, 0); p(g, RED[1], -10, -14, 11, -14, 11, -9, -10, -9); p(g, RED[2], 2, -14, 11, -14, 11, -9, 2, -9); },
  umbrella: (g) => { line(g, WARM[2], 2.4, 0, -10, 0, 9, 3, 12, 6, 9); p(g, PINK[2], 0, -13, 14, 1, 7, -1, 0, 1); p(g, PINK[1], 0, -13, -14, 1, -7, -1, 0, 1); p(g, PINK[0], 0, -13, -7, -1, -14, 1); p(g, PINK[1], 0, -13, 7, -1, 0, 1); },
  anchor: (g) => { g.circle(0, -10, 3).stroke({ width: 2.4, color: STONE[0] }); line(g, STONE[0], 3.4, 0, -6, 0, 11); line(g, STONE[1], 3, -6, -3, 6, -3); g.moveTo(-11, 2).arc(0, 1, 11, Math.PI, 0, true).stroke({ width: 3.4, color: STONE[1] }); p(g, STONE[0], -14, 4, -11, -2, -7, 4); p(g, STONE[1], 14, 4, 11, -2, 7, 4); },
  ink: (g) => { p(g, BLUE[2], -10, 0, -5, -5, 5, -5, 10, 0, 10, 13, -10, 13); p(g, BLUE[1], -10, 0, -5, -5, 0, -5, -1, 13, -10, 13); p(g, INK, -8, 4, 8, 4, 8, 11, -8, 11); p(g, BONE[1], -4, -9, 4, -9, 4, -5, -4, -5); p(g, BONE[0], 2, -8, 12, -15, 6, -4); },
  kettle: (g) => { g.arc(0, -4, 8, Math.PI, 0).stroke({ width: 2.4, color: WARM[2] }); p(g, COLD[1], -9, 2, -15, -4, -13, -6, -7, -1); p(g, COLD[2], -8, -4, 8, -4, 12, 4, 9, 12, -9, 12, -12, 4); p(g, COLD[1], -8, -4, 0, -4, 0, 12, -9, 12, -12, 4); p(g, COLD[0], -8, -2, -4, -3, -6, 5, -10, 4); line(g, BONE[0], 2, -14, -9, -13, -12); },
  spring: (g) => { line(g, STONE[2], 3, -7, 12, 7, 9, -7, 5, 7, 2, -7, -2, 7, -5, -7, -9); line(g, WARM[1], 3, -7, 12, 7, 9); line(g, WARM[1], 3, -7, 5, 7, 2); line(g, WARM[1], 3, -7, -2, 7, -5); p(g, STONE[0], -9, -13, 9, -13, 9, -9, -9, -9); },
  shell: (g) => { ball(g, WARM, 0, -1, 12); g.moveTo(0, -1); for (let a = 0; a < 11; a += 0.4) { g.lineTo(Math.cos(a) * a * 0.95, -1 + Math.sin(a) * a * 0.95); } g.stroke({ width: 2, color: WARM[2] }); p(g, BONE[1], -12, 8, 13, 8, 10, 13, -10, 13); },
  belt: (g) => { p(g, WARM[2], -14, -4, 14, -4, 14, 4, -14, 4); p(g, WARM[1], -14, -4, 14, -4, 14, -1, -14, -1); p(g, STONE[0], -5, -7, 5, -7, 5, 7, -5, 7); p(g, INK, -2.4, -4, 2.4, -4, 2.4, 4, -2.4, 4); line(g, STONE[0], 2.6, -10, 2, -10, 12); p(g, STONE[1], -13, 9, -7, 9, -7, 13, -13, 13); line(g, RED[1], 3.4, 10, 2, 10, 7); line(g, STONE[0], 2, 10, 7, 10, 13); },
  poison: (g) => { p(g, GREEN[2], -4, -6, 4, -6, 11, 7, 7, 13, -7, 13, -11, 7); p(g, GREEN[1], -4, -6, 0, -6, -1, 13, -7, 13, -11, 7); p(g, BONE[1], -5, -10, 5, -10, 5, -6, -5, -6); p(g, WARM[2], -3, -14, 3, -14, 3, -10, -3, -10); skull(g, BONE, 0, 5, 0.52); },
  compost: (g) => { p(g, WARM[2], -14, 13, -9, 3, -2, 0, 6, 2, 14, 13); p(g, 0x7a4a3a, -14, 13, -9, 3, -2, 0, 0, 13); for (const [x, y] of [[-6, 7], [4, 6], [8, 10]]) { p(g, BONE[1], x, y, x + 3, y - 1, x + 2, y + 2); } leafy(g, GREEN, 0, 1, 9, -12, 0.4); leafy(g, GREEN, 0, 1, -8, -11, 0.4); },
  storm: (g) => { p(g, STONE[2], -10, 9, 10, 9, 12, 13, -12, 13); dot(g, BLUE[2], 0, -2, 11.5); g.circle(-2, -4, 8).fill({ color: BLUE[1], alpha: 0.7 }); p(g, STONE[0], -8, -5, -4, -9, 2, -8, 7, -6, 7, -3, -8, -3); p(g, WARM[0], 2, -3, -4, 3, 0, 3, -2, 9, 5, 1, 1, 1); },
  oak: (g) => { p(g, WARM[2], -3, 13, -2, 0, 3, 0, 5, 13); p(g, 0x7a4a3a, -3, 13, -2, 0, 0.5, 0, 0, 13); ball(g, GREEN, 6, -2, 7); ball(g, GREEN, -6, -2, 7.4); ball(g, GREEN, 0, -8, 7); },
  vane: (g) => { line(g, STONE[1], 2.6, 0, -4, 0, 13); line(g, STONE[2], 3, -6, 13, 6, 13); line(g, WARM[1], 2.8, -11, -5, 9, -5); p(g, WARM[0], 8, -10, 14, -5, 8, 0); p(g, WARM[1], -14, -10, -8, -10, -5, -5, -8, 0, -14, 0, -11, -5); line(g, STONE[0], 2, -6, 5, 6, 5); dot(g, STONE[0], 0, -5, 2.6); },

  crown: (g) => { p(g, WARM[2], -13, -7, -6, 1, 0, -11, 6, 1, 13, -7, 10, 11, -10, 11); p(g, WARM[1], -13, -7, -6, 1, 0, -11, 0, 11, -10, 11); p(g, WARM[0], -13, -7, -6, 1, -7, 11, -10, 11); g.circle(0, 4, 4).fill(INK).circle(0, 4, 4).stroke({ width: 1.4, color: WARM[0] }); },
  heart: (g) => { p(g, PINK[2], 0, 13, 13, -1, 11, -9, 5, -11, 0, -6); p(g, PINK[1], 0, 13, -13, -1, -11, -9, -5, -11, 0, -6); p(g, PINK[0], -11, -9, -5, -11, -4, -3, -9, 1, -13, -1); g.star(1, 0, 4, 6, 2).fill(0xffffff); },
  ledger: (g) => { p(g, VIOLET[2], -10, -12, 10, -12, 10, 13, -10, 13); p(g, VIOLET[1], -10, -12, 7, -12, 7, 11, -10, 11); p(g, BONE[0], 7, -11, 9, -11, 9, 11, 7, 11); p(g, WARM[1], -10, -12, -7, -12, -7, 11, -10, 11); dot(g, WARM[0], 0, -2, 5); dot(g, VIOLET[1], 2, -3, 4.2); },
  key: (g) => { g.circle(-5, -5, 8).fill(WARM[1]).circle(-2.6, -5.6, 5.8).fill(INK); line(g, WARM[1], 3.6, 1, 1, 12, 12); line(g, WARM[0], 3, 8, 8, 12, 4); line(g, WARM[0], 3, 4.5, 4.5, 7.5, 1.5); },
  hourglass: (g) => { p(g, COLD[2], -8, -10, 8, -10, 1, 0, 8, 10, -8, 10, -1, 0); p(g, COLD[0], -8, -10, 0, -10, -1, 0, 0, 10, -8, 10, -1, 0); p(g, WARM[1], -5, -6, 5, -6, 0, 0); p(g, WARM[1], -7, 10, 7, 10, 2, 5, -2, 5); p(g, STONE[0], -10, -14, 10, -14, 10, -10, -10, -10); p(g, STONE[1], -10, 10, 10, 10, 10, 14, -10, 14); line(g, INK, 1.6, 3, -8, 5, -5, 2, -3); },
  radio: (g) => { line(g, STONE[0], 2, 4, -6, 10, -14); p(g, PINK[2], -12, -6, 12, -6, 12, 11, -12, 11); p(g, PINK[1], -12, -6, 3, -6, 2, 11, -12, 11); dot(g, INK, -5, 3, 5); dot(g, PINK[0], -5, 3, 2); for (const y of [-2, 2, 6]) { line(g, BONE[0], 1.8, 4, y, 9, y); } },
  greenhouse: (g) => { p(g, COLD[2], -12, -2, 0, -13, 12, -2, 12, 12, -12, 12); p(g, 0x2f8f86, -12, -2, 0, -13, 0, 12, -12, 12); leafy(g, GREEN, 0, 11, 6, -10, 0.4); leafy(g, GREEN, 0, 11, -6, -9, 0.4); g.moveTo(-12, -2).lineTo(0, -13).lineTo(12, -2).lineTo(12, 12).lineTo(-12, 12).closePath().moveTo(0, -13).lineTo(0, 12).moveTo(-12, -2).lineTo(12, -2).stroke({ width: 1.8, color: BONE[0] }); },
  lantern: (g) => { lantern(g, WARM); },
  "lamp-cafe": (g) => { lantern(g, WARM); },
  "lamp-tinker": (g) => { lantern(g, COLD); line(g, STONE[2], 5, 3, 13, 12, 4); line(g, STONE[0], 3, 3, 13, 12, 4); g.circle(12.5, 3.5, 3.6).stroke({ width: 2.6, color: STONE[0] }); },
  "lamp-moth": (g) => { lantern(g, VIOLET); p(g, BONE[0], 8, -9, 2, -14, 3, -7, 6, -6); p(g, BONE[2], 8, -9, 14, -14, 13, -7, 10, -6); line(g, INK, 1.8, 8, -11, 8, -6); },
  "lamp-paper": (g) => { g.arc(0, -10, 3.4, Math.PI, 0).stroke({ width: 1.8, color: STONE[0] }); g.ellipse(0, 1, 11, 10.5).fill(RED[2]).ellipse(-1.4, 1, 9, 10).fill(RED[1]).ellipse(-3.4, -0.4, 4.4, 7).fill(WARM[0]); for (const y of [-5, 1, 7]) { line(g, RED[2], 1.2, -10.5 + Math.abs(y - 1) * 0.35, y, 10.5 - Math.abs(y - 1) * 0.35, y); } p(g, WARM[2], -4, -11, 4, -11, 4, -8.6, -4, -8.6); p(g, WARM[2], -4, 10.6, 4, 10.6, 4, 13, -4, 13); },
  "lamp-magpie": (g) => { lantern(g, BLUE); g.star(9, 7, 4, 6.5, 2.4).fill(BONE[0]).star(-9, -11, 4, 4.4, 1.6).fill(BONE[0]); },
  "lamp-hollow": (g) => { g.arc(0, -9, 5, Math.PI, 0).stroke({ width: 2, color: STONE[0] }); p(g, STONE[1], -7, -9, 7, -9, 9, -6, -9, -6); p(g, INK, -8, -6, 8, -6, 7, 9, -7, 9); g.poly([-8, -6, 8, -6, 7, 9, -7, 9]).stroke({ width: 1.8, color: STONE[1] }); p(g, STONE[2], -9, 9, 9, 9, 7, 13, -7, 13); dot(g, BONE[0], 0, 5, 1.6); },

  "spirit-tide": (g) => { ball(g, STONE, 3, -5, 8); g.moveTo(-14, 5).quadraticCurveTo(-9, -5, -3, 3).quadraticCurveTo(3, 10, 8, 2).quadraticCurveTo(11, -2, 14, 3).lineTo(14, 13).lineTo(-14, 13).closePath().fill(BLUE[1]); g.moveTo(-14, 9).quadraticCurveTo(-9, 1, -3, 8).quadraticCurveTo(3, 14, 9, 8).lineTo(14, 13).lineTo(-14, 13).closePath().fill(BLUE[2]); line(g, BLUE[0], 1.8, -13, 4, -9, 0, -5, 2); },
  "spirit-rise": (g) => { ball(g, BONE, -4, 1, 8.5); ball(g, BLUE, 7, -7, 5.5); line(g, STONE[1], 2.6, -13, 12, 13, 12); line(g, STONE[2], 2, -8, 8.6, 8, 8.6); },
  "spirit-pearls": (g) => { g.moveTo(-12, -10).quadraticCurveTo(0, 22, 12, -10).stroke({ width: 1.8, color: STONE[1] }); for (const [x, y, r] of [[-11, -7, 2.8], [-7.6, 0, 3.4], [0, 5.4, 4.6], [7.6, 0, 3.4], [11, -7, 2.8]]) { ball(g, BONE, x, y, r); } },
  "spirit-pack": (g) => { line(g, STONE[0], 3, -11, 13, 10, -12); p(g, RED[2], 0, -10, 13, -13, 14, -1, 6, 4, -1, 0); p(g, RED[1], 0, -10, 13, -13, 6, 4, -1, 0); p(g, RED[0], 0, -10, 6, -11.4, 3, 2, -1, 0); for (const [x, y] of [[4, -6], [8, -9], [8, -3]]) { dot(g, BONE[0], x, y, 1.3); } },
  "spirit-bargain": (g) => { p(g, BONE[2], -9, -11, 11, -11, 11, 12, -9, 12); p(g, BONE[0], -9, -11, 5, -11, 1, 12, -9, 12); p(g, BONE[1], -12, -14, 9, -14, 11, -10, -10, -10); for (const y of [-6, -2, 2]) { line(g, STONE[1], 1.6, -5, y, 5, y); } dot(g, RED[2], 4, 8, 4.4); dot(g, RED[1], 3.4, 7.4, 3.2); },
  "spirit-guest": (g) => { p(g, WARM[2], -9, -14, 9, -14, 9, 13, -9, 13); p(g, INK, -6, -11, 6, -11, 6, 13, -6, 13); p(g, WARM[1], -6, -11, 1, -8, 1, 14, -6, 13); dot(g, WARM[0], -0.8, 2, 1.3); p(g, WARM[0], 1, 13, 6, 13, 13, 15, 3, 15); dot(g, BLUE[0], 4, -2, 1.1); },
  "spirit-glass": (g) => { lantern(g, BLUE); line(g, BONE[0], 1.6, -5, -5, -1, 0, -4, 4, 1, 9); line(g, BONE[0], 1.4, -1, 0, 4, -2); },
  "spirit-sworn": (g) => { dot(g, WARM[1], 0, -2, 11); dot(g, INK, 4.6, -4.6, 9); line(g, BLUE[1], 3.4, -9, 13, -2, 6, 5, 13); line(g, BLUE[0], 3.4, -2, 13, -2, 6); ball(g, BONE, 6, -5, 3); },
  "spirit-quiet": (g) => { p(g, GREEN[2], -14, 13, 14, 13, 14, 2, 5, -2, -5, -2, -14, 2); p(g, BONE[1], -5, 13, 6, 13, 1.6, 5, 5, 1, 0.6, -2, -1.4, -2, 1, 1, -3, 5); p(g, BONE[0], -5, 13, 0, 13, -1, 5, -3, 5); dot(g, WARM[0], -8, -9, 3.4); dot(g, INK, -6.6, -10, 2.8); leafy(g, GREEN, 9, 2, 9, -12, 0.5); },
  "spirit-palm": (g) => { p(g, BONE[2], -7, 13, -8, 1, -12, -4, -9, -6, -5, -2, -6, -12, -3, -13, -1, -4, 0, -14, 3, -14, 3, -4, 5, -12, 8, -11, 7, -2, 10, -7, 12, -6, 9, 5, 6, 13); p(g, BONE[0], -7, 13, -8, 1, -12, -4, -9, -6, -5, -2, -6, -12, -3, -13, -1, -4, 0, -14, 1, -4, 0, 13); dot(g, BLUE[1], 0.6, 4, 3.4); dot(g, BLUE[0], -0.2, 3.2, 1.6); },

  "foe-furnace": (g) => { p(g, STONE[2], -11, -9, 11, -9, 13, 13, -13, 13); p(g, STONE[1], -11, -9, 0, -9, 0, 13, -13, 13); g.moveTo(-8, 11).lineTo(-8, 3).arc(0, 3, 8, Math.PI, 0).lineTo(8, 11).fill(INK); flame(g, RED, 0, 4, 0.7); },
  "foe-feathers": (g) => { for (const [a, c] of [[-0.6, 1], [0.6, 1], [0, 0]]) { const x = Math.sin(a), y = -Math.cos(a); leafy(g, c ? [BLUE[0], BLUE[1]] : [BONE[0], BLUE[0]], -x * 10, 10, x * 24, y * 24, 0.16); } },
  "foe-bloom": (g) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; g.ellipse(Math.cos(a) * 7, Math.sin(a) * 7, 5.6, 5.6).fill(i % 2 ? PINK[1] : PINK[0]); } dot(g, WARM[1], 0, 0, 4); },
  "foe-curse": (g) => { g.moveTo(-14, 0).quadraticCurveTo(0, -14, 14, 0).quadraticCurveTo(0, 14, -14, 0).fill(VIOLET[1]); dot(g, INK, 0, 0, 6); p(g, VIOLET[0], 0, -5, 2, 0, 0, 5, -2, 0); line(g, VIOLET[1], 2, -8, 9, -9, 13); line(g, VIOLET[1], 2, 0, 10, 0, 14); line(g, VIOLET[1], 2, 8, 9, 9, 13); },
  "foe-swarm": (g) => { skull(g, BONE, -5, -4, 0.75); skull(g, RED, 7, -2, 0.55); skull(g, BONE, 1, 8, 0.5); },
  "foe-refill": (g) => { SIGNS.cup(g); line(g, PINK[1], 3, 6, 4, 13, 4); line(g, PINK[1], 3, 9.5, 0.5, 9.5, 7.5); },
  "foe-bite": (g) => { ball(g, STONE, -1, 0, 12.5); for (const [x, y, r] of [[11, -6, 5.5], [13, 2, 5], [9, 9, 5]]) { dot(g, INK, x, y, r); } dot(g, STONE[2], -5, 5, 2); },
  "foe-ambush": (g) => { p(g, INK, -13, 0, 0, -9, 13, 0, 0, 9); p(g, RED[1], -12, -4, -2, 0, -4, 5, -10, 2); p(g, RED[1], 12, -4, 2, 0, 4, 5, 10, 2); p(g, WARM[0], -8, -1, -5, 0.5, -6, 3); p(g, WARM[0], 8, -1, 5, 0.5, 6, 3); },
  "foe-walls": (g) => { for (const [x, y, w, c] of [[-13, -10, 12, 0], [0, -10, 13, 1], [-13, -2, 7, 1], [-5, -2, 12, 0], [8, -2, 5, 2], [-13, 6, 12, 2], [0, 6, 13, 1]]) { g.rect(x, y, w, 7).fill(STONE[c]); } },
  "foe-spores": (g) => { p(g, BONE[1], -3, 0, 3, 0, 4, 13, -4, 13); g.moveTo(-12, 2).arc(0, 2, 12, Math.PI, 0).fill(RED[1]); g.moveTo(-12, 2).arc(0, 2, 12, Math.PI, 4.4).lineTo(-3, 2).fill(RED[0]); for (const [x, y] of [[-10, 8], [9, 9], [11, 5], [-7, 12]]) { dot(g, GREEN[0], x, y, 1.6); } },
  "foe-plates": (g) => { p(g, STONE[1], 0, -13, 11, -9, 10, 4, 0, 13, -10, 4, -11, -9); p(g, STONE[0], 0, -13, -11, -9, -10, 4, 0, 13); p(g, STONE[2], 0, -7, 6, -4, 5, 2, 0, 7, -5, 2, -6, -4); dot(g, BONE[0], 0, 0, 1.8); for (const [x, y] of [[-8, -7], [8, -7], [0, 10]]) { dot(g, BONE[0], x, y, 1.3); } },
  "foe-feast": (g) => { line(g, BONE[0], 2.6, -6, 13, -6, -3); for (const x of [-9, -6, -3]) { line(g, BONE[0], 1.6, x, -12, x, -5); } line(g, BONE[0], 1.8, -9, -4.4, -3, -4.4); line(g, BONE[1], 2.6, 6, 13, 6, 0); p(g, BONE[0], 5, 2, 5, -13, 10, -8, 10, 0); },
  "foe-battery": (g) => { SIGNS.battery(g); },
  "foe-far": (g) => { ball(g, STONE, 0, 0, 9); g.ellipse(0, 0, 15, 4).stroke({ width: 2, color: PINK[1] }); g.moveTo(-8.6, -2.5).arc(0, 0, 9, Math.PI + 0.3, -0.3).fill(STONE[1]); dot(g, STONE[0], -3, -4, 2.4); },
  "foe-strong": (g) => { p(g, STONE[2], -13, 10, -9, -6, 9, -6, 13, 10); p(g, STONE[1], -13, 10, -9, -6, 1, -6, 0, 10); p(g, STONE[0], -9, -6, -6, -9, 6, -9, 9, -6); g.circle(0, -9, 4.5).stroke({ width: 2.6, color: STONE[0] }); p(g, RED[1], 0, -3, 6, 4, 2.4, 4, 2.4, 9, -2.4, 9, -2.4, 4, -6, 4); },
  "foe-tide": (g) => { g.moveTo(-14, 6).quadraticCurveTo(-8, -12, 4, -10).quadraticCurveTo(12, -8, 9, 0).quadraticCurveTo(6, -6, 1, -3).quadraticCurveTo(-3, 0, 2, 8).lineTo(14, 8).lineTo(14, 13).lineTo(-14, 13).closePath().fill(BLUE[1]); g.moveTo(-14, 6).quadraticCurveTo(-8, -12, 4, -10).quadraticCurveTo(-6, -6, -9, 13).lineTo(-14, 13).closePath().fill(BLUE[0]); },
};

/** The color of a charm's rim: lamp for common ones, silver, violet from bosses, pale blue from spirits, teal for lanterns (the first one is no charm), and pink for what enemies have. */
export const rimOf = (id: string) => ({ common: COLORS.lamp, uncommon: 0xc9c0ea, boss: COLORS.violet, spirit: 0x8fc8ff, lantern: COLORS.teal, foe: COLORS.pink })[CHARMS[id]?.rarity ?? "lantern"];

/** A charm on its small dark plate, `size` wide and around its middle. */
export function charmBadge(id: string, size: number): Container {
  const root = new Container({ scale: size / 44 }), rim = rimOf(id), back = new Graphics(), sign = new Graphics();
  back.poly([-13, -21, 13, -21, 21, -13, 21, 13, 13, 21, -13, 21, -21, 13, -21, -13]).fill(mix(rim, PALETTE.void, 0.82)).stroke({ width: 2, color: rim });
  back.poly([-12, -18, 12, -18, 18, -12, 18, 2, -18, 2, -18, -12]).fill({ color: rim, alpha: 0.08 });
  SIGNS[id]?.(sign);
  root.addChild(back, sign);
  return root;
}
export const hasSign = (id: string) => id in SIGNS;
export { lantern as drawLantern, flame as drawFlame, skull as drawSkull, line as drawLine, ball as drawBall, p as plane };
