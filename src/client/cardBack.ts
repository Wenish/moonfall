import { Container, FillGradient, Graphics, Sprite, Texture } from "pixi.js";
import { CARD_HEIGHT, CARD_WIDTH } from "./cardArt.js";
import { drawMoon } from "./theme.js";

type Paper = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const W = CARD_WIDTH / 2, H = CARD_HEIGHT / 2;
const turn = Math.PI * 2;

function shades(gradient: CanvasGradient, colors: string[]) {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}
function wash(g: Paper, x: number, y: number, radius: number, ...colors: string[]) {
  return shades(g.createRadialGradient(x, y, 0, x, y, radius), colors);
}
function fill(g: Paper, path: string, ink: Ink) {
  g.fillStyle = ink;
  g.fill(new Path2D(path));
}
function line(g: Paper, path: string, ink: Ink, width = 1) {
  g.lineWidth = width;
  g.strokeStyle = ink;
  g.stroke(new Path2D(path));
}
function circle(g: Paper, x: number, y: number, r: number, ink: Ink, width = 0) {
  g.beginPath();
  g.arc(x, y, r, 0, turn);
  if (width) { g.lineWidth = width; g.strokeStyle = ink; g.stroke(); }
  else { g.fillStyle = ink; g.fill(); }
}
function star(g: Paper, x: number, y: number, size: number, color: Ink) {
  g.save();
  g.translate(x, y);
  g.scale(size * 0.72, size);
  fill(g, "M0 -1 Q.06 -.08 1 0 Q.06 .08 0 1 Q-.06 .08 -1 0 Q-.06 -.08 0 -1", color);
  g.restore();
}
function mirrored(g: Paper, draw: () => void) {
  g.save();
  draw();
  g.scale(-1, 1);
  draw();
  g.restore();
}
function ends(g: Paper, draw: () => void) {
  g.save();
  draw();
  g.rotate(Math.PI);
  draw();
  g.restore();
}

/** A brass compass rose pressed into indigo. The needles grow out of the bezel. */
function meridian(g: Paper) {
  const brass = shades(g.createLinearGradient(-90, -175, 90, 175),
    ["#b67448", "#fff1bf", "#b57644", "#ffe4a1", "#965334", "#ffda92", "#ad663b"]);
  g.fillStyle = wash(g, -20, -28, 228, "#483368", "#29214d", "#15142e", "#100e20");
  g.fillRect(-W, -H, W * 2, H * 2);
  ends(g, () => {
    mirrored(g, () => {
      // Stepped corners, with a little fan cut into each one.
      line(g, "M0 -196 H112 L138 -170 V0", brass, 1.5);
      line(g, "M0 -191 H94 L133 -152 V0", "#bb8b62a6", 0.85);
      fill(g, "M119 -196 H138 V-177 Z M113 -191 L133 -171 L116 -179 Z", brass);
      line(g, "M102 -191 Q132 -161 133 -115 M133 -160 Q103 -190 58 -191", brass, 0.8);
      fill(g, "M116 -174 Q105 -157 95 -155 Q100 -167 116 -174", brass);
      star(g, 84, -138, 6, brass);
      circle(g, 75, -126, 1.1, "#ffda92");
    });
  });
  // A fine fluted edge between the two gold rings.
  circle(g, 0, 0, 102, "#100e23");
  for (let i = 0; i < 144; i++) {
    g.rotate(turn / 144);
    line(g, i % 6 ? "M0 -93 L1 -99" : "M0 -93 V-104", i % 6 ? "#eab57880" : brass, 1);
  }
  circle(g, 0, 0, 102, brass, 1.6);
  circle(g, 0, 0, 91, brass, 0.85);
  circle(g, 0, 0, 87, wash(g, -15, -28, 121, "#44305b", "#2a2044", "#17132a"));
  circle(g, 0, 0, 87, brass, 2.4);
  ends(g, () => {
    line(g, "M0 -194 V-108 M-130 0 H-103", brass);
    fill(g, "M0 -188 L4 -181 L0 -174 L-4 -181 Z", brass);
    mirrored(g, () => line(g, "M0 -161 C5 -120 21 -111 54 -87 M0 -142 Q9 -103 33 -97", brass, 0.85));
    fill(g, "M0 -162 L8 -109 L0 -93 L-8 -109 Z M128 0 L101 -5 L94 0 L101 5 Z", brass);
    fill(g, "M0 -145 L5 -109 L0 -99 L-5 -109 Z", "#39213e");
    star(g, 0, -110, 6.5, "#fff2c8");
    star(g, 70, -70, 8, "#ffdda4");
  });
}

/** Fine silver currents curling round a deep, unprinted pool. */
function tide(g: Paper) {
  g.fillStyle = wash(g, 12, 10, 236, "#193d51", "#0e2239", "#111328", "#242042");
  g.fillRect(-W, -H, W * 2, H * 2);
  ends(g, () => {
    const sea = shades(g.createLinearGradient(-110, -173, 108, -55),
      ["#19203e", "#215578", "#248892", "#25436a", "#171d3a"]);
    const pearl = shades(g.createLinearGradient(-123, -146, 120, -24),
      ["#528bae", "#c1fff5", "#5fc3cb", "#90bde1", "#597697"]);
    fill(g, "M-150 -46 C-68 -186 98 -24 150 -196 V-208 H-150 Z", sea);
    fill(g, "M-150 -12 C-76 -200 74 -4 150 -166 V-220 H-150 Z", "#0c193771");
    fill(g, "M-150 -37 C-113 -168 49 -89 106 -208 H-150 Z", "#101832");
    fill(g, "M-150 -95 C-110 -166 4 -120 85 -210 H-150 Z", sea);
    fill(g, "M-150 -127 C-88 -181 -13 -132 45 -210 H-150 Z", "#11152e");
    // Engraved strands converge into a single ribbon, then spread apart.
    for (let i = 0; i <= 20; i++) {
      line(g, `M-150 ${-22 - i * 4} C-55 ${-233 + i * 4} 75 ${6 - i * 5} 150 ${-182 + i * 7}`, i % 5 ? "#7ee5e34a" : "#bafff793", i % 5 ? 0.7 : 1.05);
    }
    line(g, "M-150 -37 C-113 -168 49 -89 106 -208 M-150 -127 C-88 -181 -13 -132 45 -210", pearl, 1.6);
    line(g, "M-150 -17 C-72 -247 92 75 150 -155 M-150 -119 C-88 -173 1 -123 59 -208", pearl, 0.8);
    star(g, -93, -151, 12, "#e0fff8");
    star(g, 107, -53, 6, "#d7f8ff");
    for (const [x, y, r] of [[-82, -158, 1.5], [-98, -130, 2], [-66, -179, 1], [96, -46, 1.25], [91, -27, 0.8]]) {
      circle(g, x, y, r, "#afefe9");
    }
  });
  const silver = shades(g.createLinearGradient(-138, -190, 138, 190), ["#528bae", "#c1fff5", "#528bae", "#c1fff5", "#528bae"]);
  line(g, "M-138 -160 Q-138 -196 -102 -196 H102 Q138 -196 138 -160 V160 Q138 196 102 196 H-102 Q-138 196 -138 160 Z", silver, 1.15);
  circle(g, 0, 0, 95, wash(g, 0, 0, 95, "#4998975c", "#357b913c", "#28638400"));
}

/** A copper sunset between two ranges of Nocthra stone. */
function vesper(g: Paper) {
  g.fillStyle = wash(g, 0, 0, 237, "#301833", "#682751", "#321333", "#160f27");
  g.fillRect(-W, -H, W * 2, H * 2);
  const copper = shades(g.createLinearGradient(-72, -163, 75, 170),
    ["#b96b75", "#ffcb96", "#b45a68", "#ffd0a6", "#d2807e"]);
  // The light of the horizon falls off before it reaches the frame.
  ends(g, () => {
    circle(g, 0, -117, 142, wash(g, 0, -117, 141, "#ffbe72", "#e25261a8", "#91215100"));
    for (const [x, y, r] of [[-61, -93, 1.1], [74, -90, 0.7], [102, -48, 1.2], [-98, -65, 0.7], [93, -76, 1.1], [-115, -21, 1.1]]) {
      circle(g, x, y, r, "#ffe7bcbe");
    }
    // Facets on the far ridge just catch the last light.
    fill(g, "M-150 -62 L-111 -90 L-95 -95 L-71 -118 L-50 -107 L-20 -126 L-8 -124 L11 -127 L42 -110 L78 -125 L150 -80 V-210 H-150 Z", "#ab4159");
    fill(g, "M-72 -118 L-50 -107 L-33 -119 L-30 -133 Z M11 -127 L42 -110 L54 -126 L24 -137 Z", "#d95758");
    fill(g, "M-150 -77 L-125 -86 L-83 -113 L-67 -111 L-39 -132 L-23 -137 L0 -143 L32 -130 L48 -133 L77 -108 L89 -114 L150 -68 V-210 H-150 Z", "#6f2147");
    fill(g, "M-150 -77 L-83 -113 L-104 -110 L-54 -142 L-88 -136 Z M48 -133 L77 -108 L65 -127 L105 -104 L78 -134 Z", "#903055");
    fill(g, "M-150 -85 L-114 -123 L-91 -129 L-55 -153 L-32 -147 L0 -161 L42 -147 L74 -134 L97 -137 L150 -99 V-210 H-150 Z", "#371735");
    fill(g, "M-150 -85 L-114 -123 L-91 -129 L-75 -143 L-116 -133 Z M42 -147 L74 -134 L97 -137 L150 -99 L108 -145 L80 -150 L72 -145 Z", "#51183c");
    mirrored(g, () => {
      fill(g, "M-1 -177 L46 -171 L64 -176 L104 -153 L150 -123 V-210 H-1 Z", "#170f27");
      line(g, "M-1 -196 H121 Q121 -179 138 -179 V0", copper, 1.3);
      line(g, "M-1 -188 H80 Q132 -166 132 -98 V0", "#ffab9f93", 0.9);
      star(g, 111, -166, 7, copper);
    });
    star(g, 0, -162, 14, "#ffcb90");
    circle(g, 0, -181, 1.7, "#ffa080");
  });
  for (let i = 0; i < 96; i++) {
    g.rotate(turn / 96);
    fill(g, i % 3 ? "M-1 -84 L0 -99 L1 -84 Z" : "M-1.5 -84 L0 -113 L1.5 -84 Z", "#ffb4769c");
  }
  circle(g, 0, 0, 85, wash(g, 0, 23, 108, "#201029", "#311230", "#632043"));
  circle(g, 0, 0, 85, "#ffd09a", 1.6);
}

const prints = {
  meridian: { paint: meridian, radius: 61, metal: [0xffde94, 0xfff5cb, 0xe69a4d, 0xffdb89, 0xc57539] },
  tide: { paint: tide, radius: 69, metal: [0x9cceee, 0xf1fffa, 0x78e4da, 0xc7fff5, 0x72aada] },
  vesper: { paint: vesper, radius: 59, metal: [0xffbe9c, 0xffeed1, 0xff996f, 0xffcf9d, 0xe76954] },
};
export type Back = keyof typeof prints;
export const BACKS = Object.keys(prints) as Back[];

function print(back: Back) {
  const { paint, metal } = prints[back];
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH * 3;
  canvas.height = CARD_HEIGHT * 3;
  const g = canvas.getContext("2d");
  g.scale(3, 3);
  g.translate(W, H);
  g.beginPath();
  g.roundRect(-W, -H, CARD_WIDTH, CARD_HEIGHT, 24);
  g.clip();
  g.save();
  paint(g);
  g.restore();
  // The paper catches light along its grain. Use the same strokes on every copy.
  let seed = 37;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.rotate(-0.48);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = random() < 0.5 ? "#ffddba08" : "#0906240e";
    g.fillRect(random() * 480 - 240, random() * 520 - 260, random() * 9 + 1, random() * 0.8 + 0.3);
  }
  const foil = new FillGradient({
    type: "linear", textureSpace: "global", start: { x: -30, y: -57 }, end: { x: 30, y: 57 },
    colorStops: metal.map((color, i) => ({ offset: i / (metal.length - 1), color })),
  });
  const texture = Texture.from(canvas);
  texture.source.autoGenerateMipmaps = true;
  return { texture, foil };
}

const printed = new Map<Back, ReturnType<typeof print>>();

/** Only the trim changes with the side or pack. The print is shared even when a booster is discarded. */
export function printedBack(back: Back, color: number) {
  if (!printed.has(back)) { printed.set(back, print(back)); }
  const { texture, foil } = printed.get(back);
  const root = new Container();
  const g = new Graphics().roundRect(-W + 2.5, -H + 2.5, CARD_WIDTH - 5, CARD_HEIGHT - 5, 21.5).stroke({ width: 5, color, alpha: 0.85 });
  const r = prints[back].radius, x = r * 0.105;
  drawMoon(g, x, 2, r, 0x100d20);
  drawMoon(g, x, -1, r, 0xffefd2);
  drawMoon(g, x, 0, r, foil);
  root.addChild(new Sprite({ texture, anchor: 0.5, scale: 1 / 3 }), g);
  return root;
}
