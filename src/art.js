// Hand-made SVG illustrations, one recipe per item. Shapes get a soft radial
// gradient and a highlight, which gives them a slightly 3D, glossy look.
// Every illustration is built once and handed out as a data URL for an
// <img>, which is much cheaper for the browser than inline SVG in long grids.

function hex(color) {
  const value = parseInt(color.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(color, target, amount) {
  const [r, g, b] = hex(color);
  const [tr, tg, tb] = hex(target);
  const channel = (from, to) => Math.round(from + (to - from) * amount);
  return `rgb(${channel(r, tr)},${channel(g, tg)},${channel(b, tb)})`;
}

const lighten = (color, amount) => mix(color, "#ffffff", amount);
const darken = (color, amount) => mix(color, "#000000", amount);

// Collects gradients while an illustration is drawn.
function canvas() {
  const defs = [];
  const ids = new Map();
  return {
    defs,
    // A shaded fill: light upper left, the colour itself, darker edge
    fill(color, light = 0.45) {
      const key = `${color}/${light}`;
      if (!ids.has(key)) {
        const id = `g${ids.size}`;
        ids.set(key, id);
        defs.push(
          `<radialGradient id="${id}" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="${lighten(color, light)}"/><stop offset="0.55" stop-color="${color}"/><stop offset="1" stop-color="${darken(color, 0.28)}"/></radialGradient>`,
        );
      }
      return `url(#${ids.get(key)})`;
    },
  };
}

function render(draw, { shadow = true } = {}) {
  const c = canvas();
  const body = draw(c);
  const ground = shadow
    ? `<ellipse cx="50" cy="90" rx="32" ry="4.5" fill="#000" opacity="0.13"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${c.defs.join("")}</defs>${ground}${body}</svg>`;
}

// ---- Building blocks ----

const shine = (cx, cy, rx, ry, rotate = -30, opacity = 0.45) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rotate} ${cx} ${cy})" fill="#fff" opacity="${opacity}"/>`;

function ball(c, cx, cy, r, color, { gloss = true, light } = {}) {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c.fill(color, light)}"/>` +
    (gloss && r > 3 ? shine(cx - r * 0.35, cy - r * 0.4, r * 0.28, r * 0.16) : "")
  );
}

function oval(c, cx, cy, rx, ry, color, rotate = 0, { gloss = true } = {}) {
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rotate} ${cx} ${cy})" fill="${c.fill(color)}"/>` +
    (gloss
      ? `<g transform="rotate(${rotate} ${cx} ${cy})">${shine(cx - rx * 0.35, cy - ry * 0.45, rx * 0.3, ry * 0.15, 0)}</g>`
      : "")
  );
}

function shape(c, d, color, extra = "") {
  return `<path d="${d}" fill="${c.fill(color)}" ${extra}/>`;
}

function line(d, color, width = 1.5, extra = "") {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}

// A leaf from its base, pointing in a direction (degrees, 0 = right, -90 = up)
function leaf(c, x, y, length, width, angle, color = "#4caf50", { vein = true } = {}) {
  const d = `M0 0 C${length * 0.25} ${-width} ${length * 0.75} ${-width} ${length} 0 C${length * 0.75} ${width} ${length * 0.25} ${width} 0 0Z`;
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="${d}" fill="${c.fill(color, 0.3)}"/>${
    vein
      ? line(`M${length * 0.05} 0 L${length * 0.85} 0`, darken(color, 0.25), 0.8, 'opacity="0.6"')
      : ""
  }</g>`;
}

const stem = (d, color = "#6d4c2f", width = 2.5) => line(d, color, width);

function dots(points, color, r = 0.8, opacity = 0.7) {
  return points
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${opacity}"/>`)
    .join("");
}

// Points spread over an ellipse, stable for a given seed
function scatter(count, cx, cy, rx, ry, seed = 1) {
  const points = [];
  let s = seed * 9301 + 49297;
  const random = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random());
    points.push([cx + Math.cos(angle) * rx * radius, cy + Math.sin(angle) * ry * radius]);
  }
  return points;
}

function star(c, cx, cy, r, color, points = 5, inner = 0.35, rotate = -90) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? r : r * inner;
    const angle = ((rotate + (i * 180) / points) * Math.PI) / 180;
    d += `${i === 0 ? "M" : "L"}${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius).toFixed(1)}`;
  }
  return shape(c, `${d}Z`, color);
}

// ---- Families of shapes ----

function apple(c, color, { leafColor = "#5aa64a" } = {}) {
  return (
    shape(
      c,
      "M50 30 C36 20 16 28 18 52 C20 74 36 88 50 84 C64 88 80 74 82 52 C84 28 64 20 50 30Z",
      color,
    ) +
    shine(34, 44, 7, 4, -40) +
    stem("M50 32 C50 26 52 20 55 16", "#6d4c2f", 2.5) +
    leaf(c, 54, 22, 18, 6, -25, leafColor)
  );
}

function citrus(
  c,
  color,
  { rx = 30, ry = 29, cy = 55, leafy = false, navel = true, pores = 0 } = {},
) {
  return (
    oval(c, 50, cy, rx, ry, color) +
    (pores
      ? dots(scatter(pores, 50, cy, rx * 0.8, ry * 0.8, rx), darken(color, 0.2), 0.6, 0.35)
      : "") +
    (navel ? `<circle cx="50" cy="${cy - ry + 3}" r="1.6" fill="${darken(color, 0.3)}"/>` : "") +
    (leafy
      ? stem(`M50 ${cy - ry + 2} L50 ${cy - ry - 4}`, "#5b7a2e", 2) +
        leaf(c, 50, cy - ry - 3, 18, 6, -20, "#3f8f3a")
      : "")
  );
}

function tomato(c, color, cx = 50, cy = 56, r = 30) {
  return (
    shape(
      c,
      `M${cx} ${cy - r * 0.85} C${cx - r * 1.3} ${cy - r * 0.95} ${cx - r * 1.1} ${cy + r * 1.05} ${cx} ${cy + r * 0.95} C${cx + r * 1.1} ${cy + r * 1.05} ${cx + r * 1.3} ${cy - r * 0.95} ${cx} ${cy - r * 0.85}Z`,
      color,
    ) +
    shine(cx - r * 0.4, cy - r * 0.35, r * 0.25, r * 0.13, -35) +
    star(c, cx, cy - r * 0.8, r * 0.42, "#3e8e3a", 5, 0.3) +
    stem(`M${cx} ${cy - r * 0.8} L${cx + 1} ${cy - r * 1.05}`, "#3e7a2a", 2)
  );
}

function stoneFruit(c, color, { blush, r = 28, crease = true, leafy = true } = {}) {
  return (
    ball(c, 50, 56, r, color) +
    (blush ? `<circle cx="60" cy="62" r="${r * 0.7}" fill="${blush}" opacity="0.45"/>` : "") +
    (crease
      ? line(
          `M50 ${56 - r + 2} C40 50 42 70 50 ${56 + r - 4}`,
          darken(color, 0.25),
          1.2,
          'opacity="0.6"',
        )
      : "") +
    stem(`M50 ${56 - r + 2} L52 ${56 - r - 5}`, "#6d4c2f", 2) +
    (leafy ? leaf(c, 52, 56 - r - 3, 18, 6, -15, "#4f9a3c") : "")
  );
}

function berryCluster(
  c,
  color,
  positions,
  r,
  { leaves = [], stems = "", crown = false, light } = {},
) {
  return (
    stems +
    leaves
      .map(([x, y, length, angle, leafColor]) =>
        leaf(c, x, y, length, length * 0.32, angle, leafColor ?? "#3f8f3a"),
      )
      .join("") +
    positions
      .map(
        ([x, y]) =>
          ball(c, x, y, r, color, { light }) +
          (crown
            ? `<circle cx="${x + r * 0.1}" cy="${y - r * 0.15}" r="${r * 0.22}" fill="${darken(color, 0.35)}"/>`
            : ""),
      )
      .join("")
  );
}

const pile = [
  [36, 70],
  [50, 72],
  [64, 70],
  [43, 58],
  [57, 58],
  [50, 46],
  [30, 60],
  [70, 60],
];

function drupes(
  c,
  color,
  { cx = 50, cy = 56, rx = 22, ry = 26, r = 5.5, sepals = "#4c8c3a" } = {},
) {
  const points = [];
  for (let row = 0; row < 6; row++) {
    const y = cy - ry + 6 + row * ((ry * 2 - 10) / 5);
    const width = rx * Math.sin(Math.PI * (0.18 + (row / 5) * 0.7));
    const count = Math.max(2, Math.round(width / (r * 0.9)));
    for (let i = 0; i < count; i++)
      points.push([cx - width + (i + 0.5) * ((width * 2) / count), y]);
  }
  return (
    oval(c, cx, cy, rx, ry, darken(color, 0.2), 0, { gloss: false }) +
    points.map(([x, y]) => ball(c, x, y, r, color, { light: 0.55 })).join("") +
    (sepals ? star(c, cx, cy - ry + 1, 11, sepals, 5, 0.3) : "")
  );
}

function longVeg(c, d, color, extra = "") {
  return shape(c, d, color) + extra;
}

function pod(c, color, { angle = -20, peas = 0, peaColor = "#7cc55a", length = 70 } = {}) {
  const half = length / 2;
  const body = `M${-half} 0 C${-half * 0.6} -14 ${half * 0.6} -14 ${half} -2 C${half * 0.6} 8 ${-half * 0.6} 8 ${-half} 0Z`;
  let inner = "";
  for (let i = 0; i < peas; i++) {
    const x = -half * 0.65 + (i * half * 1.3) / Math.max(1, peas - 1);
    inner += ball(c, x, -3, 6, peaColor);
  }
  return `<g transform="translate(50 55) rotate(${angle})"><path d="${body}" fill="${c.fill(color, 0.35)}"/>${inner}${line(`M${-half} 0 C${-half * 0.6} 6 ${half * 0.6} 6 ${half} -2`, darken(color, 0.25), 1, 'opacity="0.5"')}</g>`;
}

function bell(c, color) {
  return (
    shape(
      c,
      "M50 28 C30 22 18 34 20 54 C22 74 30 86 40 84 C45 88 55 88 60 84 C70 86 78 74 80 54 C82 34 70 22 50 28Z",
      color,
    ) +
    line("M42 32 C38 50 39 70 41 84", darken(color, 0.2), 1.4, 'opacity="0.45"') +
    line("M58 32 C62 50 61 70 59 84", darken(color, 0.2), 1.4, 'opacity="0.45"') +
    shine(32, 46, 6, 12, 10) +
    shape(c, "M42 28 C44 22 56 22 58 28 C54 30 46 30 42 28Z", "#3d7a2e") +
    stem("M50 25 C50 19 53 15 57 13", "#3d7a2e", 4)
  );
}

function leafy(
  c,
  color,
  { count = 5, spread = 70, length = 46, width = 16, stemColor, cy = 84 } = {},
) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const angle = -90 - spread / 2 + (i * spread) / Math.max(1, count - 1);
    const shade = i % 2 === 0 ? color : darken(color, 0.12);
    out += leaf(
      c,
      50,
      cy,
      length * (i === Math.floor(count / 2) ? 1.05 : 0.92),
      width,
      angle,
      shade,
    );
    if (stemColor) {
      const rad = (angle * Math.PI) / 180;
      out += line(
        `M50 ${cy} L${50 + Math.cos(rad) * length * 0.7} ${cy + Math.sin(rad) * length * 0.7}`,
        stemColor,
        3,
      );
    }
  }
  return out;
}

function curlyLeaf(c, x, y, length, angle, color) {
  // a leaf with a frilled edge, for kale
  let d = `M0 0`;
  const steps = 8;
  for (let i = 1; i <= steps; i++)
    d += ` Q${(length * (i - 0.5)) / steps} ${-14 - (i % 2) * 4} ${(length * i) / steps} ${-9 + Math.sin(i) * 2}`;
  d += ` L${length} 0`;
  for (let i = steps; i >= 1; i--)
    d += ` Q${(length * (i - 0.5)) / steps} ${14 + (i % 2) * 4} ${(length * (i - 1)) / steps} ${9 - Math.sin(i) * 2}`;
  d += "Z";
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="${d}" fill="${c.fill(color, 0.3)}"/>${line(`M0 0 L${length * 0.9} 0`, lighten(color, 0.3), 1.5)}</g>`;
}

function floret(c, color, stalk, { bump = 9 } = {}) {
  const head = [
    [32, 46],
    [44, 38],
    [58, 38],
    [69, 47],
    [40, 52],
    [52, 48],
    [63, 54],
    [28, 56],
    [50, 30],
  ];
  return (
    shape(c, "M42 58 C42 70 38 80 34 86 L66 86 C62 80 58 70 58 58Z", stalk) +
    head.map(([x, y]) => ball(c, x, y, bump + 3, color, { gloss: false, light: 0.35 })).join("") +
    dots(scatter(40, 50, 44, 26, 14, 3), darken(color, 0.25), 1.1, 0.35)
  );
}

function mushroom(c, cap, stalk, { flat = false, gills = false } = {}) {
  return (
    shape(c, "M42 52 C40 64 38 78 40 86 L60 86 C62 78 60 64 58 52Z", stalk) +
    shape(
      c,
      flat
        ? "M14 54 C16 30 84 30 86 54 C70 60 30 60 14 54Z"
        : "M16 56 C14 22 86 22 84 56 C70 62 30 62 16 56Z",
      cap,
    ) +
    (gills ? line("M26 56 L40 52 M74 56 L60 52", darken(cap, 0.3), 1) : "")
  );
}

function nutPile(c, draw, positions = pile.slice(0, 6)) {
  return `<g transform="translate(50 62) scale(1.3) translate(-50 -62)">${positions.map(([x, y], i) => draw(x, y, i)).join("")}</g>`;
}

function seeds(c, color, { count = 26, rx = 3.2, ry = 1.8, seed = 2, outline } = {}) {
  return scatter(count, 50, 66, 32, 20, seed)
    .map(
      ([x, y], i) =>
        `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx * 1.35}" ry="${ry * 1.35}" transform="rotate(${(i * 47) % 180} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c.fill(color, 0.4)}" ${outline ? `stroke="${outline}" stroke-width="0.4"` : ""}/>`,
    )
    .join("");
}

function root(c, color, { leaves = "#4f9a3c", length = 62, width = 13, angle = 20, tip } = {}) {
  const d = `M${-width} 0 C${-width} ${length * 0.35} ${-2} ${length * 0.8} 0 ${length} C2 ${length * 0.8} ${width} ${length * 0.35} ${width} 0 C${width} -6 ${-width} -6 ${-width} 0Z`;
  let rings = "";
  for (let i = 1; i < 6; i++) {
    const y = (length * i) / 7;
    const w = width * (1 - i / 7) * 0.9;
    rings += line(`M${-w} ${y} L${-w + 4} ${y + 1}`, darken(color, 0.25), 0.9, 'opacity="0.6"');
  }
  return `<g transform="translate(46 24) rotate(${angle})">${leaves ? leaf(c, -2, -2, 22, 4, -110, leaves) + leaf(c, 0, -2, 24, 4, -80, leaves) + leaf(c, 2, -2, 20, 4, -55, leaves) : ""}<path d="${d}" fill="${c.fill(color)}"/>${rings}${tip ?? ""}</g>`;
}

function bulbRoot(
  c,
  color,
  { top = "#4f9a3c", bottom, cy = 58, r = 26, tail = true, leaves = true } = {},
) {
  return (
    (leaves
      ? leaf(c, 50, cy - r + 4, 26, 7, -115, top) +
        leaf(c, 50, cy - r + 4, 28, 7, -70, top) +
        leaf(c, 50, cy - r + 4, 24, 6, -92, darken(top, 0.1))
      : "") +
    (tail
      ? line(
          `M50 ${cy + r - 2} C51 ${cy + r + 6} 49 ${cy + r + 10} 52 ${cy + r + 14}`,
          darken(color, 0.2),
          1.6,
        )
      : "") +
    ball(c, 50, cy, r, color) +
    (bottom
      ? `<path d="M${50 - r} ${cy} A${r} ${r} 0 0 1 ${50 + r} ${cy}Z" fill="${bottom}" opacity="0.5"/>`
      : "")
  );
}

function cabbage(c, color, { veins = "#ffffff", cx = 50, cy = 56, r = 30 } = {}) {
  return (
    ball(c, cx, cy, r, color, { light: 0.35 }) +
    `<path d="M${cx - r * 0.98} ${cy + r * 0.2} C${cx - r * 0.9} ${cy + r * 0.9} ${cx + r * 0.9} ${cy + r * 0.9} ${cx + r * 0.98} ${cy + r * 0.2} C${cx + r * 0.5} ${cy + r * 0.45} ${cx - r * 0.5} ${cy + r * 0.45} ${cx - r * 0.98} ${cy + r * 0.2}Z" fill="${darken(color, 0.12)}" opacity="0.55"/>` +
    line(
      `M${cx - r * 0.2} ${cy + r * 0.9} C${cx - r * 0.25} ${cy} ${cx} ${cy - r * 0.6} ${cx + r * 0.5} ${cy - r * 0.8}`,
      veins,
      1.4,
      'opacity="0.55"',
    ) +
    line(
      `M${cx - r * 0.2} ${cy + r * 0.3} C${cx - r * 0.5} ${cy + r * 0.1} ${cx - r * 0.7} ${cy - r * 0.1} ${cx - r * 0.85} ${cy - r * 0.2}`,
      veins,
      1.1,
      'opacity="0.5"',
    ) +
    line(
      `M${cx - r * 0.1} ${cy - r * 0.1} C${cx + r * 0.3} ${cy - r * 0.05} ${cx + r * 0.6} ${cy + r * 0.2} ${cx + r * 0.85} ${cy + r * 0.2}`,
      veins,
      1.1,
      'opacity="0.5"',
    )
  );
}

function shell(c, x, y, color, rotate, rx = 9, ry = 6, inner) {
  return `<g transform="rotate(${rotate} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c.fill(color)}"/>${inner ?? ""}${shine(x - rx * 0.4, y - ry * 0.45, rx * 0.3, ry * 0.15, 0, 0.35)}</g>`;
}

function slice(c, rind, flesh, { seedsColor, inner } = {}) {
  return (
    shape(c, "M12 46 A38 38 0 0 0 88 46Z", rind) +
    shape(c, "M17 46 A33 33 0 0 0 83 46Z", inner ?? lighten(rind, 0.6)) +
    shape(c, "M20 46 A30 30 0 0 0 80 46Z", flesh) +
    (seedsColor ? dots(scatter(14, 50, 58, 18, 8, 5), seedsColor, 1.4, 0.85) : "")
  );
}

function halfCut(c, skin, flesh, center, { cx = 50, cy = 56, r = 30, ry = 30, seedRing } = {}) {
  return (
    oval(c, cx, cy, r, ry, skin, 0, { gloss: false }) +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r - 3}" ry="${ry - 3}" fill="${c.fill(flesh, 0.25)}"/>` +
    (seedRing
      ? dots(
          Array.from({ length: 18 }, (_, i) => [
            cx + Math.cos((i / 18) * 6.283) * (r * 0.42),
            cy + Math.sin((i / 18) * 6.283) * (ry * 0.42),
          ]),
          seedRing,
          1.2,
          0.9,
        )
      : "") +
    center
  );
}

// ---- One recipe per item ----

const recipes = {
  // Vegetables
  carrot: (c) => root(c, "#f08a24", { angle: 22 }),
  parsnip: (c) => root(c, "#eadbb0", { angle: 22, leaves: "#6aa84f" }),
  broccoli: (c) => floret(c, "#3e8e41", "#8bc34a"),
  cauliflower: (c) =>
    leaf(c, 50, 70, 34, 12, -160, "#5f9f4f") +
    leaf(c, 50, 70, 34, 12, -20, "#5f9f4f") +
    floret(c, "#f3ead2", "#c5d9a5", { bump: 9 }),
  "white-cabbage": (c) => cabbage(c, "#a8d08d"),
  "red-cabbage": (c) => cabbage(c, "#7b3f8c", { veins: "#e6c8f0" }),
  kale: (c) =>
    curlyLeaf(c, 50, 88, 62, -112, "#2f6b3a") +
    curlyLeaf(c, 50, 88, 66, -78, "#3b7d43") +
    curlyLeaf(c, 50, 88, 58, -95, "#2a5e34"),
  "brussels-sprouts": (c) =>
    cabbage(c, "#8fbf5a", { cx: 34, cy: 68, r: 15 }) +
    cabbage(c, "#7fb24a", { cx: 66, cy: 68, r: 15 }) +
    cabbage(c, "#93c45e", { cx: 50, cy: 46, r: 16 }),
  "chinese-cabbage": (c) =>
    shape(c, "M50 14 C28 18 26 60 34 84 C42 90 58 90 66 84 C74 60 72 18 50 14Z", "#d8ec9c") +
    line("M50 20 L50 86 M42 30 L40 82 M58 30 L60 82", "#f6fbe6", 2, 'opacity="0.8"') +
    shape(
      c,
      "M50 14 C34 16 30 36 32 48 C40 36 46 30 50 30 C54 30 60 36 68 48 C70 36 66 16 50 14Z",
      "#8cc65a",
    ),
  "pak-choi": (c) =>
    shape(c, "M40 86 C34 70 36 52 40 44 L60 44 C64 52 66 70 60 86Z", "#eef6dc") +
    leaf(c, 46, 48, 38, 13, -110, "#2f8a3e") +
    leaf(c, 54, 48, 38, 13, -70, "#2f8a3e") +
    leaf(c, 50, 48, 36, 12, -90, "#3b9a4a") +
    line("M46 86 L44 46 M54 86 L56 46", "#ffffff", 1.6, 'opacity="0.8"'),
  spinach: (c) =>
    leafy(c, "#2e7d32", { count: 5, spread: 90, length: 46, width: 15, stemColor: "#7cb342" }),
  chard: (c) =>
    leafy(c, "#2f7d3a", { count: 3, spread: 50, length: 56, width: 18, stemColor: "#d8344a" }),
  "iceberg-lettuce": (c) => cabbage(c, "#cfe8a0", { veins: "#f4fbe6" }),
  romaine: (c) =>
    leafy(c, "#6dbb4a", { count: 5, spread: 40, length: 66, width: 12, stemColor: "#e3f2c8" }),
  rocket: (c) =>
    [-125, -105, -90, -75, -55]
      .map((a, i) => curlyLeaf(c, 50, 86, 44 + (i % 2) * 8, a, i % 2 ? "#3c8d3f" : "#4a9b46"))
      .join(""),
  watercress: (c) =>
    stem(
      "M50 88 C44 70 34 54 28 40 M50 88 C52 66 54 48 52 30 M50 88 C58 70 68 56 74 44",
      "#7cb342",
      2,
    ) +
    [
      [28, 40],
      [52, 30],
      [74, 44],
      [36, 54],
      [62, 56],
      [44, 42],
      [64, 36],
    ]
      .map(([x, y]) => ball(c, x, y, 7, "#3f9b46", { light: 0.35 }))
      .join(""),
  cucumber: (c) =>
    longVeg(
      c,
      "M18 70 C14 58 24 50 36 44 L72 26 C84 20 92 30 86 40 C80 48 70 52 60 58 L30 76 C24 80 20 76 18 70Z",
      "#3d7d34",
      dots(scatter(20, 52, 50, 30, 12, 7), "#cde8b0", 0.9, 0.7) + shine(48, 40, 18, 3, -27),
    ),
  tomato: (c) => tomato(c, "#e53935"),
  "cherry-tomato": (c) =>
    stem("M30 30 C40 22 60 22 70 30", "#4a7d2a", 2.5) +
    tomato(c, "#ef3b2c", 30, 60, 16) +
    tomato(c, "#e53935", 66, 58, 17) +
    tomato(c, "#f44336", 48, 70, 16),
  "red-pepper": (c) => bell(c, "#e0302b"),
  "green-pepper": (c) => bell(c, "#3f9a35"),
  "yellow-pepper": (c) => bell(c, "#f7c21c"),
  chili: (c) =>
    shape(
      c,
      "M30 26 C40 30 46 44 52 58 C58 72 68 82 80 86 C64 90 50 82 42 70 C34 58 28 44 26 32Z",
      "#d32f2f",
    ) +
    shine(38, 42, 3, 9, -30) +
    shape(c, "M24 26 C28 20 34 22 34 28 C31 31 26 31 24 26Z", "#3d7a2e") +
    stem("M28 23 C26 18 22 16 18 16", "#3d7a2e", 3),
  onion: (c) =>
    shape(
      c,
      "M50 22 C46 34 20 40 22 62 C24 80 40 86 50 86 C60 86 76 80 78 62 C80 40 54 34 50 22Z",
      "#c8813e",
    ) +
    line("M50 28 C38 44 36 70 46 84 M50 28 C62 44 64 70 54 84", "#8d5524", 1.2, 'opacity="0.5"') +
    shine(34, 54, 5, 10, 15) +
    line("M50 22 L50 14", "#a0703a", 2) +
    line("M47 86 L45 90 M50 86 L50 91 M53 86 L55 90", "#d6b98c", 1),
  leek: (c) =>
    `<g transform="rotate(35 50 50)">${shape(c, "M44 50 L44 90 C44 94 56 94 56 90 L56 50Z", "#f4f1df")}${shape(c, "M44 52 L56 52 L56 40 L44 40Z", "#c5e1a5")}${leaf(c, 46, 42, 38, 6, -100, "#2e7d32")}${leaf(c, 54, 42, 38, 6, -80, "#388e3c")}${leaf(c, 50, 42, 36, 6, -90, "#43a047")}${line("M47 92 L45 96 M50 93 L50 97 M53 92 L55 96", "#c9b38a", 1)}</g>`,
  garlic: (c) =>
    shape(
      c,
      "M50 22 C48 36 22 44 24 64 C26 82 42 86 50 86 C58 86 74 82 76 64 C78 44 52 36 50 22Z",
      "#f3ede0",
    ) +
    line("M50 26 C40 44 38 70 44 85 M50 26 C60 44 62 70 56 85 M50 26 L50 86", "#cfc2a8", 1.2) +
    shine(34, 56, 4, 9, 15),
  "spring-onion": (c) =>
    `<g transform="rotate(30 50 50)">${[44, 50, 56].map((x) => shape(c, `M${x - 3} 60 C${x - 4} 74 ${x - 4} 84 ${x} 88 C${x + 4} 84 ${x + 4} 74 ${x + 3} 60Z`, "#f6f8ee") + line(`M${x} 62 L${x + (x - 50) * 0.3} 12`, "#43a047", 5)).join("")}</g>`,
  shallot: (c) =>
    shape(
      c,
      "M50 20 C44 34 26 46 30 66 C34 82 44 86 50 86 C56 86 66 82 70 66 C74 46 56 34 50 20Z",
      "#b5534a",
    ) + shine(38, 56, 4, 9, 15),
  beetroot: (c) => bulbRoot(c, "#8e1b3a", { top: "#4f8a3c" }),
  swede: (c) =>
    bulbRoot(c, "#e8c873", { top: "#5a8f3c", bottom: undefined }) +
    `<path d="M24 50 A26 26 0 0 1 76 50 C66 44 34 44 24 50Z" fill="#8d4a8c" opacity="0.75"/>`,
  turnip: (c) =>
    bulbRoot(c, "#f7f3ea") +
    `<path d="M24 52 A26 26 0 0 1 76 52 C66 46 34 46 24 52Z" fill="#9c3f9b" opacity="0.8"/>`,
  celeriac: (c) =>
    line("M36 80 L30 90 M44 82 L42 92 M56 82 L58 92 M64 80 L70 90", "#a68a64", 1.4) +
    ball(c, 50, 58, 28, "#d9c9a3") +
    dots(scatter(24, 50, 60, 22, 20, 9), "#8f7652", 1.2, 0.45) +
    leaf(c, 50, 32, 20, 6, -110, "#5a8f3c") +
    leaf(c, 50, 32, 22, 6, -75, "#5a8f3c"),
  celery: (c) =>
    [36, 46, 56, 64]
      .map((x, i) =>
        shape(
          c,
          `M${x - 4} 88 C${x - 5} 60 ${x - 3} 40 ${x - 2} 28 L${x + 3} 28 C${x + 4} 40 ${x + 5} 60 ${x + 4} 88Z`,
          i % 2 ? "#a5d17a" : "#b8db8e",
        ),
      )
      .join("") +
    [30, 44, 58, 70]
      .map((x, i) => leaf(c, x - 6 + i * 2, 30, 16, 6, -90 - 30 + i * 20, "#5a9f3c"))
      .join(""),
  radish: (c) => bulbRoot(c, "#e0335a", { r: 22, cy: 60, bottom: "#ffffff" }),
  zucchini: (c) =>
    longVeg(
      c,
      "M16 72 C14 62 22 56 34 50 L74 30 C84 25 90 34 85 42 C80 50 70 54 60 60 L28 80 C22 82 18 78 16 72Z",
      "#2f6b2f",
      line("M22 70 L80 34", "#7cb25f", 1.2, 'opacity="0.5"') +
        shine(48, 44, 18, 3, -27) +
        shape(c, "M80 28 C86 22 92 24 92 30 C90 34 86 34 82 33Z", "#6b8f3a"),
    ),
  aubergine: (c) =>
    shape(
      c,
      "M64 22 C80 30 84 48 78 62 C72 80 54 90 38 86 C22 82 16 68 24 58 C32 48 46 48 52 38 C56 30 58 24 64 22Z",
      "#4a2163",
    ) +
    shine(66, 44, 4, 12, 20) +
    shape(c, "M56 20 C62 14 74 16 76 26 C70 30 62 30 56 26Z", "#5c7f2e") +
    stem("M66 18 C68 12 72 10 76 10", "#5c7f2e", 4),
  butternut: (c) =>
    shape(
      c,
      "M44 18 C36 20 36 36 38 46 C30 54 26 64 30 76 C34 86 46 90 54 88 C66 86 74 76 70 62 C68 52 62 48 60 44 C62 34 62 20 54 18Z",
      "#e8b86a",
    ) +
    shape(c, "M44 18 L54 18 L52 10 L46 10Z", "#7a6a3a") +
    shine(42, 34, 3, 8, 5),
  pumpkin: (c) =>
    [
      [-18, 0.86],
      [18, 0.86],
      [-8, 1],
      [8, 1],
    ]
      .map(([dx, s]) => oval(c, 50 + dx, 58, 20 * s, 26 * s, "#f08c1e", 0, { gloss: false }))
      .join("") +
    oval(c, 50, 58, 14, 27, "#f6a13a") +
    shape(c, "M47 34 C46 26 48 22 52 18 L56 20 C53 24 52 28 53 34Z", "#6d7a2e"),
  "sweet-corn": (c) =>
    `<g transform="rotate(30 50 50)">${shape(c, "M50 12 C38 16 36 40 38 66 C40 82 46 88 50 88 C54 88 60 82 62 66 C64 40 62 16 50 12Z", "#f8cf3a")}${Array.from({ length: 9 }, (_, row) => [44, 50, 56].map((x) => `<ellipse cx="${x}" cy="${20 + row * 7.5}" rx="2.6" ry="3.2" fill="#ffe37a" opacity="0.85"/>`).join("")).join("")}${leaf(c, 46, 92, 64, 10, -100, "#7cb342")}${leaf(c, 54, 92, 62, 10, -78, "#8bc34a")}</g>`,
  asparagus: (c) =>
    [34, 42, 50, 58, 66]
      .map(
        (x, i) =>
          shape(
            c,
            `M${x - 3} 90 L${x - 2} 24 C${x - 2} 16 ${x + 2} 16 ${x + 2} 24 L${x + 3} 90Z`,
            i % 2 ? "#6e9f3a" : "#7fb04a",
          ) +
          `<path d="M${x - 2} 22 C${x - 2} 14 ${x + 2} 14 ${x + 2} 22Z" fill="#7a5a8c"/>` +
          line(`M${x - 2} 40 L${x + 1} 37 M${x - 2} 58 L${x + 1} 55`, "#4e7a2a", 1),
      )
      .join("") + `<rect x="28" y="64" width="44" height="6" rx="2" fill="#c62828"/>`,
  "green-beans": (c) =>
    [-30, -22, -14, -6]
      .map(
        (a, i) =>
          `<g transform="rotate(${a} 50 50)">${shape(c, `M14 ${48 + i * 5} C30 ${42 + i * 5} 70 ${42 + i * 5} 86 ${50 + i * 5} C70 ${48 + i * 5} 30 ${50 + i * 5} 14 ${48 + i * 5}Z`, i % 2 ? "#4c9a3a" : "#5aac44")}</g>`,
      )
      .join(""),
  "sugar-snap-peas": (c) =>
    pod(c, "#7cc04a", { angle: -25, peas: 0 }) +
    `<g transform="translate(0 16)">${pod(c, "#6db53c", { angle: -10, peas: 0, length: 60 })}</g>`,
  peas: (c) =>
    pod(c, "#5aa63c", { angle: -15, peas: 5, length: 74 }) +
    ball(c, 30, 80, 6, "#7cc55a") +
    ball(c, 44, 82, 6, "#7cc55a"),
  fennel: (c) =>
    line("M44 40 L36 12 M50 40 L50 10 M56 40 L64 12", "#8bc34a", 3) +
    dots(scatter(30, 50, 16, 18, 6, 4), "#7cb342", 1.6, 0.9) +
    shape(c, "M50 34 C30 40 22 62 30 80 C36 88 64 88 70 80 C78 62 70 40 50 34Z", "#eef3d2") +
    line("M42 40 C36 56 38 72 44 84 M58 40 C64 56 62 72 56 84", "#c5d29a", 1.5),
  artichoke: (c) =>
    [0, 1, 2, 3, 4]
      .map((row) =>
        [-1, 0, 1]
          .map((col) =>
            shape(
              c,
              `M${50 + col * (14 - row * 2)} ${78 - row * 11} C${44 + col * (14 - row * 2)} ${70 - row * 11} ${44 + col * (14 - row * 2)} ${62 - row * 11} ${50 + col * (14 - row * 2)} ${58 - row * 11} C${56 + col * (14 - row * 2)} ${62 - row * 11} ${56 + col * (14 - row * 2)} ${70 - row * 11} ${50 + col * (14 - row * 2)} ${78 - row * 11}Z`,
              row % 2 ? "#6f9a4a" : "#5f8a3c",
              'stroke="#3e5f2a" stroke-width="0.6"',
            ),
          )
          .join(""),
      )
      .join("") + shape(c, "M46 80 L54 80 L53 92 L47 92Z", "#6f8a3c"),
  kohlrabi: (c) =>
    stem("M40 40 C34 26 28 20 22 16 M50 36 L50 12 M60 40 C66 26 72 20 78 16", "#9ccc65", 2.5) +
    leaf(c, 22, 16, 14, 6, -130, "#5a9f3c") +
    leaf(c, 50, 14, 14, 6, -90, "#5a9f3c") +
    leaf(c, 78, 16, 14, 6, -50, "#5a9f3c") +
    ball(c, 50, 62, 26, "#b9dc87"),
  mushroom: (c) => mushroom(c, "#f1e8dc", "#e9dccb", { gills: true }),
  chanterelle: (c) =>
    shape(
      c,
      "M44 86 C46 74 46 62 38 52 C30 44 20 40 18 34 C30 30 70 30 82 34 C80 40 70 44 62 52 C54 62 54 74 56 86Z",
      "#f4b223",
    ) +
    line(
      "M46 50 C42 44 34 40 28 37 M54 50 C58 44 66 40 72 37 M50 52 L50 38",
      "#c47d0e",
      1,
      'opacity="0.6"',
    ),
  shiitake: (c) =>
    mushroom(c, "#7a4a2a", "#efe3cc", { flat: true }) +
    dots(scatter(12, 50, 42, 26, 7, 2), "#e8d3b8", 1.4, 0.6),
  "sweet-potato": (c) =>
    shape(
      c,
      "M14 60 C14 46 30 38 50 38 C70 38 86 46 88 58 C90 70 74 78 52 78 C30 78 14 74 14 60Z",
      "#b5523b",
      'transform="rotate(-12 50 58)"',
    ) + shine(36, 48, 12, 3, -12),
  potato: (c) =>
    shape(
      c,
      "M18 58 C16 42 34 34 52 36 C72 38 86 46 84 62 C82 76 64 82 46 80 C28 78 20 72 18 58Z",
      "#c9a06a",
    ) +
    dots(
      [
        [34, 52],
        [60, 50],
        [70, 64],
        [46, 66],
        [30, 66],
      ],
      "#8a6a40",
      1.3,
      0.6,
    ) +
    shine(36, 46, 10, 3, -10),
  cassava: (c) =>
    shape(
      c,
      "M12 66 C14 56 30 48 54 42 C74 38 88 36 90 42 C92 48 78 56 58 64 C36 72 16 76 12 66Z",
      "#7a4b2a",
    ) +
    line("M30 60 L34 56 M50 52 L54 48 M68 46 L72 43", "#5a3518", 1.4) +
    `<ellipse cx="89" cy="40" rx="3" ry="5" fill="#f6efdf"/>`,
  yam: (c) =>
    shape(
      c,
      "M16 62 C14 48 34 40 54 40 C74 40 88 48 86 62 C84 74 66 80 50 80 C32 80 18 74 16 62Z",
      "#5d3a22",
    ) + dots(scatter(20, 50, 60, 30, 14, 6), "#3d2414", 1.2, 0.6),
  okra: (c) =>
    [-35, -15, 5]
      .map(
        (a, i) =>
          `<g transform="rotate(${a} 50 50)">${shape(c, "M44 18 C40 30 40 56 48 86 C50 90 52 90 52 86 C58 56 58 30 56 18Z", i === 1 ? "#5d9b3a" : "#6aa845")}${line("M50 20 L50 84", "#3e6f22", 1, 'opacity="0.6"')}${shape(c, "M44 18 C46 12 54 12 56 18Z", "#4e7a2a")}</g>`,
      )
      .join(""),
  ginger: (c) =>
    shape(
      c,
      "M14 62 C14 52 24 50 30 54 C32 44 42 42 46 50 C50 40 62 40 64 50 C70 44 82 46 84 56 C90 60 88 72 78 72 C70 78 58 76 50 74 C40 78 26 78 20 72 C14 70 14 66 14 62Z",
      "#d8b27a",
    ) + line("M30 58 L34 60 M50 56 L54 58 M66 58 L70 60", "#a6824e", 1.2),
  "bean-sprouts": (c) =>
    Array.from(
      { length: 9 },
      (_, i) =>
        line(
          `M${24 + i * 6} 84 C${20 + i * 7} 60 ${30 + i * 5} 40 ${26 + i * 6} 26`,
          "#f6f2dc",
          3,
        ) + `<ellipse cx="${26 + i * 6}" cy="${24}" rx="3" ry="4.5" fill="${c.fill("#e6d84a")}"/>`,
    ).join(""),
  chickpeas: (c) =>
    nutPile(
      c,
      (x, y) =>
        ball(c, x, y, 9, "#e2c07a") +
        `<circle cx="${x + 3}" cy="${y - 4}" r="1.4" fill="#b8924a"/>`,
      pile,
    ),
  lentils: (c) => seeds(c, "#e07a3a", { count: 46, rx: 3.6, ry: 2.4, seed: 4 }),
  "kidney-beans": (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${i * 40} ${x} ${y})"><path d="M${x - 9} ${y} C${x - 9} ${y - 8} ${x + 9} ${y - 8} ${x + 9} ${y} C${x + 9} ${y + 6} ${x + 3} ${y + 5} ${x} ${y + 2} C${x - 3} ${y + 5} ${x - 9} ${y + 6} ${x - 9} ${y}Z" fill="${c.fill("#8e1f2a")}"/>${shine(x - 3, y - 3, 3, 1.4, 0, 0.5)}</g>`,
      pile,
    ),
  edamame: (c) =>
    `<g transform="rotate(-20 50 50)">${shape(c, "M14 52 C14 40 30 38 34 44 C38 36 54 36 58 44 C62 36 80 38 86 48 C90 58 78 66 62 62 C56 68 44 68 38 62 C28 68 14 64 14 52Z", "#7cb342")}${dots(
      [
        [25, 50],
        [47, 50],
        [70, 50],
      ],
      "#9ccc65",
      6,
      0.6,
    )}</g>`,
  avocado: (c) =>
    shape(
      c,
      "M50 12 C38 12 34 30 28 44 C20 62 24 88 50 88 C76 88 80 62 72 44 C66 30 62 12 50 12Z",
      "#2f5d1f",
    ) +
    shape(
      c,
      "M50 18 C41 18 38 33 33 46 C27 62 30 82 50 82 C70 82 73 62 67 46 C62 33 59 18 50 18Z",
      "#d4e68a",
    ) +
    ball(c, 50, 62, 12, "#7a4a24"),
  rhubarb: (c) =>
    [-14, 0, 14]
      .map((dx, i) =>
        shape(
          c,
          `M${46 + dx} 90 L${44 + dx} 40 L${52 + dx} 40 L${54 + dx} 90Z`,
          i === 1 ? "#c62a4a" : "#d84a62",
        ),
      )
      .join("") +
    leaf(c, 50, 42, 34, 16, -140, "#4f8f3a") +
    leaf(c, 50, 42, 34, 16, -40, "#4f8f3a") +
    leaf(c, 50, 42, 30, 14, -90, "#5a9f44"),

  // Fruit
  apple: (c) => apple(c, "#d83a2e"),
  pear: (c) =>
    shape(
      c,
      "M50 22 C42 22 40 34 38 42 C32 50 24 58 26 70 C28 84 40 88 50 88 C60 88 72 84 74 70 C76 58 68 50 62 42 C60 34 58 22 50 22Z",
      "#c4cf3a",
    ) +
    shine(38, 60, 4, 10, 10) +
    stem("M50 24 C50 18 52 14 56 11", "#6d4c2f", 2.5) +
    leaf(c, 54, 16, 16, 5, -20, "#5aa64a"),
  banana: (c) =>
    shape(
      c,
      "M18 34 C20 62 40 82 70 80 C80 80 88 76 88 72 C78 74 66 74 56 70 C38 62 28 48 24 32 C22 28 18 28 18 34Z",
      "#f7d33c",
    ) +
    line("M22 36 C28 58 44 72 70 76", "#d9a91c", 1.2, 'opacity="0.6"') +
    shape(c, "M18 34 L17 26 L22 26 L23 32Z", "#6d5a2a") +
    shape(c, "M86 72 L90 74 L88 70Z", "#4a3a1a"),
  orange: (c) => citrus(c, "#f6921e", { pores: 30, leafy: true }),
  clementine: (c) => citrus(c, "#f57c1f", { ry: 23, cy: 60, rx: 27, leafy: true, pores: 22 }),
  grapes: (c) =>
    stem("M50 16 C50 22 50 26 50 30", "#6d4c2f", 3) +
    leaf(c, 50, 22, 22, 9, -20, "#5a9f3c") +
    berryCluster(
      c,
      "#7cb342",
      [
        [38, 36],
        [50, 34],
        [62, 36],
        [32, 48],
        [44, 46],
        [56, 46],
        [68, 48],
        [38, 58],
        [50, 58],
        [62, 58],
        [44, 70],
        [56, 70],
        [50, 82],
      ],
      7.5,
      { light: 0.5 },
    ),
  grapefruit: (c) =>
    citrus(c, "#f7b84a", { rx: 33, ry: 31, pores: 34 }) +
    `<circle cx="64" cy="66" r="18" fill="#f28a6a" opacity="0.35"/>`,
  lemon: (c) =>
    shape(
      c,
      "M14 56 C14 52 18 50 22 48 C28 34 42 28 52 28 C66 28 76 36 80 46 C84 48 88 52 86 56 C88 60 84 64 80 66 C76 78 64 84 52 84 C40 84 28 78 22 66 C18 64 14 60 14 56Z",
      "#f6d72c",
    ) +
    dots(scatter(26, 50, 56, 26, 20, 3), "#d6b21a", 0.6, 0.4) +
    shine(38, 42, 9, 4, -20),
  lime: (c) => citrus(c, "#6bb53a", { rx: 26, ry: 24, cy: 58, pores: 20 }),
  mango: (c) =>
    shape(
      c,
      "M30 30 C46 18 76 24 82 48 C88 72 70 88 50 86 C30 84 16 70 18 54 C20 42 24 34 30 30Z",
      "#f5b335",
    ) +
    `<path d="M30 30 C46 18 76 24 82 48 C70 40 52 38 34 48 C22 54 20 40 30 30Z" fill="#e8493a" opacity="0.55"/>` +
    shine(36, 46, 8, 4, -30) +
    stem("M34 30 L30 22", "#6d4c2f", 2.5) +
    leaf(c, 30, 23, 20, 6, -150, "#3f8f3a"),
  pineapple: (c) => {
    c.defs.push(`<clipPath id="body"><ellipse cx="50" cy="64" rx="22" ry="28"/></clipPath>`);
    const diamonds = Array.from({ length: 7 }, (_, i) =>
      line(
        `M${14 + i * 10} 36 L${54 + i * 10} 96 M${86 - i * 10} 36 L${46 - i * 10} 96`,
        "#9c6a10",
        1,
        'opacity="0.45"',
      ),
    ).join("");
    return (
      [-30, -15, 0, 15, 30]
        .map((a) =>
          leaf(c, 50, 38, 30, 5, -90 + a, a === 0 ? "#3f8f3a" : "#4fa046", { vein: false }),
        )
        .join("") +
      oval(c, 50, 64, 22, 28, "#e3a521") +
      `<g clip-path="url(#body)">${diamonds}</g>`
    );
  },
  kiwi: (c) =>
    oval(c, 34, 60, 22, 26, "#8b6a3e") +
    halfCut(c, "#8b6a3e", "#8cc63f", `<ellipse cx="62" cy="58" rx="6" ry="8" fill="#f2f6d8"/>`, {
      cx: 62,
      cy: 58,
      r: 24,
      ry: 26,
    }) +
    dots(
      Array.from({ length: 16 }, (_, i) => [
        62 + Math.cos((i / 16) * 6.283) * 11,
        58 + Math.sin((i / 16) * 6.283) * 13,
      ]),
      "#1f1f1f",
      1,
      0.85,
    ),
  watermelon: (c) => slice(c, "#2e7d32", "#ef4b5a", { seedsColor: "#2a1a1a", inner: "#e8f5c8" }),
  cantaloupe: (c) => slice(c, "#c8b77a", "#f6a24a", { inner: "#f7e3b0" }),
  honeydew: (c) => slice(c, "#c8d98a", "#cfe9a0", { inner: "#f2f8dc" }),
  peach: (c) => stoneFruit(c, "#f7a75a", { blush: "#ef5b4a" }),
  nectarine: (c) => stoneFruit(c, "#f28a3a", { blush: "#d8343a", r: 26 }),
  plum: (c) => stoneFruit(c, "#5e2a6b", { r: 24, leafy: false }),
  apricot: (c) => stoneFruit(c, "#f7a733", { blush: "#f2733a", r: 24 }),
  cherries: (c) =>
    stem("M36 64 C40 40 50 24 62 16 M64 62 C62 40 62 26 62 16", "#5d7a2a", 2.4) +
    leaf(c, 62, 17, 20, 7, -30, "#4f9a3c") +
    ball(c, 36, 66, 14, "#b3122a") +
    ball(c, 64, 64, 14, "#c2172f"),
  fig: (c) =>
    shape(
      c,
      "M50 20 C44 22 46 32 40 40 C26 50 22 70 32 82 C40 90 60 90 68 82 C78 70 74 50 60 40 C54 32 56 22 50 20Z",
      "#6b2f5a",
    ) +
    shine(38, 58, 4, 10, 15) +
    stem("M50 20 L50 14", "#5d7a2a", 3),
  pomegranate: (c) => ball(c, 50, 58, 28, "#c0283a") + star(c, 50, 30, 9, "#a01e2e", 6, 0.55),
  papaya: (c) =>
    shape(
      c,
      "M50 12 C30 14 22 40 24 60 C26 80 38 90 50 90 C62 90 74 80 76 60 C78 40 70 14 50 12Z",
      "#7fae3a",
    ) +
    shape(
      c,
      "M50 18 C34 20 28 42 30 60 C32 76 40 84 50 84 C60 84 68 76 70 60 C72 42 66 20 50 18Z",
      "#f79a3a",
    ) +
    shape(c, "M50 40 C44 42 42 54 44 64 C46 72 54 72 56 64 C58 54 56 42 50 40Z", "#f3c07a") +
    dots(scatter(14, 50, 56, 4, 12, 2), "#1f1f1f", 1.6, 0.9),
  guava: (c) =>
    halfCut(c, "#8ac04a", "#f28a8a", dots(scatter(20, 50, 56, 12, 12, 7), "#f6e6c8", 1.3, 0.9), {
      r: 28,
      ry: 28,
    }),
  "passion-fruit": (c) =>
    oval(c, 32, 62, 20, 22, "#5a2a5e") +
    halfCut(c, "#5a2a5e", "#f6c43a", dots(scatter(20, 64, 58, 12, 12, 5), "#2a1a1a", 1.6, 0.85), {
      cx: 64,
      cy: 58,
      r: 22,
      ry: 24,
    }),
  lychee: (c) =>
    ball(c, 34, 62, 18, "#d23a4a") +
    dots(scatter(26, 34, 62, 14, 14, 3), "#8a1a2a", 1, 0.6) +
    `<ellipse cx="66" cy="60" rx="16" ry="18" fill="${c.fill("#f6f1e6")}"/>` +
    shape(c, "M50 54 C48 42 58 38 62 44 C56 46 52 50 50 54Z", "#d23a4a"),
  persimmon: (c) =>
    citrus(c, "#f27a1a", { rx: 30, ry: 26, cy: 60, navel: false }) +
    star(c, 50, 36, 12, "#5d7a2a", 4, 0.45, -45) +
    stem("M50 36 L50 28", "#5d4a2a", 3),
  jackfruit: (c) =>
    oval(c, 50, 56, 30, 34, "#9cb83a") + dots(scatter(70, 50, 56, 27, 31, 11), "#6f8a1f", 1.3, 0.7),
  plantain: (c) =>
    shape(
      c,
      "M16 40 C20 66 42 84 74 82 C84 82 90 78 90 74 C78 76 64 74 54 70 C36 62 26 48 22 36 C20 32 16 32 16 40Z",
      "#9db83a",
    ) +
    `<path d="M40 64 C50 72 62 76 76 77" stroke="#4a3a1a" stroke-width="2" fill="none" opacity="0.4"/>` +
    shape(c, "M16 40 L15 32 L20 32 L21 38Z", "#4a3a1a"),
  coconut: (c) =>
    ball(c, 34, 62, 20, "#6b4424") +
    line("M20 56 L46 52 M18 66 L48 64", "#4a2a14", 1, 'opacity="0.5"') +
    `<circle cx="66" cy="60" r="20" fill="${c.fill("#5a3a20")}"/><circle cx="66" cy="60" r="16.5" fill="#fbf8f0"/><circle cx="66" cy="60" r="11" fill="#f0ece0"/>`,
  dates: (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${-30 + i * 25} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="12" ry="6.5" fill="${c.fill("#7a3a1a")}"/>${line(`M${x - 8} ${y - 1} C${x - 3} ${y + 2} ${x + 3} ${y - 3} ${x + 8} ${y}`, "#4a1f0a", 0.8, 'opacity="0.6"')}${shine(x - 4, y - 3, 4, 1.4, 0, 0.4)}</g>`,
      pile.slice(0, 5),
    ),

  // Berries
  strawberry: (c) =>
    shape(
      c,
      "M50 30 C30 22 14 34 20 52 C26 70 40 86 50 88 C60 86 74 70 80 52 C86 34 70 22 50 30Z",
      "#e8273a",
    ) +
    dots(scatter(30, 50, 56, 22, 24, 8), "#ffe28a", 0.9, 0.95) +
    shine(34, 44, 7, 4, -30) +
    star(c, 50, 30, 18, "#3f9b3a", 6, 0.35) +
    stem("M50 28 L52 18", "#3f7a2a", 3),
  raspberry: (c) => drupes(c, "#d8264e", { rx: 22, ry: 26 }),
  bilberry: (c) =>
    berryCluster(
      c,
      "#2e3a6e",
      [
        [30, 66],
        [46, 70],
        [62, 68],
        [72, 56],
        [38, 52],
        [54, 54],
        [46, 40],
      ],
      10,
      {
        crown: true,
        leaves: [
          [50, 80, 26, -150, "#3f8f3a"],
          [50, 80, 24, -20, "#4f9a3c"],
        ],
        light: 0.55,
      },
    ),
  blueberry: (c) => berryCluster(c, "#3c4f9a", pile.slice(0, 7), 11, { crown: true, light: 0.6 }),
  blackberry: (c) => drupes(c, "#2a1530", { rx: 20, ry: 26, r: 6 }),
  blackcurrant: (c) =>
    stem("M30 20 C40 30 48 44 50 80 M44 36 L30 48 M48 54 L66 60", "#5a3a20", 1.6) +
    berryCluster(
      c,
      "#241a2e",
      [
        [30, 50],
        [42, 42],
        [50, 58],
        [66, 62],
        [52, 74],
        [38, 66],
        [48, 84],
      ],
      8,
      { leaves: [[30, 20, 24, -170, "#3f8f3a"]], light: 0.6 },
    ),
  redcurrant: (c) =>
    stem("M30 20 C40 30 48 44 50 80 M44 36 L30 48 M48 54 L66 60", "#5a7a2a", 1.6) +
    berryCluster(
      c,
      "#e02435",
      [
        [30, 50],
        [42, 42],
        [50, 58],
        [66, 62],
        [52, 74],
        [38, 66],
        [48, 84],
      ],
      8,
      { leaves: [[30, 20, 24, -170, "#3f8f3a"]], light: 0.6 },
    ),
  gooseberry: (c) =>
    [
      [36, 62, 18],
      [64, 58, 17],
    ]
      .map(
        ([x, y, r]) =>
          ball(c, x, y, r, "#9cc94a", { light: 0.55 }) +
          line(
            `M${x} ${y - r} C${x - 8} ${y - 4} ${x - 8} ${y + 4} ${x} ${y + r} M${x} ${y - r} C${x + 8} ${y - 4} ${x + 8} ${y + 4} ${x} ${y + r} M${x} ${y - r} L${x} ${y + r}`,
            "#e6f3c0",
            0.8,
            'opacity="0.7"',
          ) +
          stem(`M${x} ${y - r} L${x + 2} ${y - r - 6}`, "#6d5a2a", 1.6),
      )
      .join(""),
  lingonberry: (c) =>
    [-160, -20, -90].map((angle) => leaf(c, 50, 54, 22, 8, angle, "#2f6b3a")).join("") +
    berryCluster(
      c,
      "#d3192b",
      [
        [34, 62],
        [48, 66],
        [62, 62],
        [42, 76],
        [56, 78],
        [70, 72],
        [28, 74],
      ],
      7.5,
      { light: 0.55 },
    ),
  cloudberry: (c) => drupes(c, "#f4a43a", { rx: 22, ry: 22, cy: 60, r: 7, sepals: "#8a6a3a" }),
  cranberry: (c) => berryCluster(c, "#b8102a", pile.slice(0, 7), 10, { light: 0.55 }),
  "sea-buckthorn": (c) =>
    stem("M14 80 C40 62 60 50 88 26", "#7a5a3a", 3) +
    [
      [24, 72],
      [32, 66],
      [40, 61],
      [48, 56],
      [56, 50],
      [64, 44],
      [72, 38],
      [80, 32],
      [30, 76],
      [44, 66],
      [60, 54],
      [74, 44],
    ]
      .map(([x, y]) => oval(c, x, y - 2, 4.2, 5, "#f59a1c", 0))
      .join("") +
    leaf(c, 84, 30, 18, 3, -60, "#8aa86a") +
    leaf(c, 86, 28, 18, 3, -20, "#8aa86a"),
  elderberry: (c) =>
    stem("M50 12 L50 40 M50 40 L28 58 M50 40 L72 58 M50 40 L44 64 M50 40 L58 66", "#6a3a4a", 1.4) +
    berryCluster(c, "#2a1530", scatter(36, 50, 66, 26, 14, 7), 3.5, { light: 0.6 }),
  aronia: (c) =>
    stem("M50 14 L50 34 M50 34 L32 50 M50 34 L68 50", "#6a3a2a", 1.6) +
    berryCluster(
      c,
      "#1f1428",
      [
        [30, 56],
        [42, 52],
        [56, 52],
        [68, 56],
        [36, 68],
        [50, 66],
        [64, 68],
        [44, 80],
        [58, 80],
      ],
      7.5,
      { crown: true, light: 0.6 },
    ),
  rosehip: (c) =>
    [
      [36, 60, -12],
      [64, 58, 12],
    ]
      .map(
        ([x, y, a]) =>
          `<g transform="rotate(${a} ${x} ${y})">${oval(c, x, y, 12, 18, "#d8361e")}${star(c, x, y - 18, 6, "#4a3a2a", 5, 0.3)}</g>`,
      )
      .join(""),
  physalis: (c) =>
    shape(
      c,
      "M50 16 C34 30 18 50 30 74 C36 84 64 84 70 74 C82 50 66 30 50 16Z",
      "#e6c48a",
      'opacity="0.85"',
    ) +
    line("M50 16 C44 40 42 62 46 82 M50 16 C56 40 58 62 54 82", "#b08a4a", 1) +
    ball(c, 52, 64, 14, "#f6a21c"),

  // Nuts and seeds
  almonds: (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${-40 + i * 30} ${x} ${y})"><path d="M${x - 12} ${y} C${x - 10} ${y - 8} ${x + 6} ${y - 8} ${x + 12} ${y} C${x + 6} ${y + 8} ${x - 10} ${y + 8} ${x - 12} ${y}Z" fill="${c.fill("#b5703a")}"/>${line(`M${x - 8} ${y - 2} L${x + 8} ${y - 1} M${x - 8} ${y + 2} L${x + 6} ${y + 2}`, "#8a4a1f", 0.6, 'opacity="0.5"')}${shine(x - 4, y - 3, 4, 1.4, 0, 0.35)}</g>`,
    ),
  walnuts: (c) =>
    nutPile(
      c,
      (x, y) =>
        `<circle cx="${x}" cy="${y}" r="11" fill="${c.fill("#b8884a")}"/>${line(`M${x} ${y - 10} L${x} ${y + 10} M${x - 7} ${y - 6} C${x - 3} ${y - 2} ${x - 8} ${y + 2} ${x - 4} ${y + 7} M${x + 7} ${y - 6} C${x + 3} ${y - 2} ${x + 8} ${y + 2} ${x + 4} ${y + 7}`, "#7a5426", 1.2)}`,
      pile.slice(0, 5),
    ),
  hazelnuts: (c) =>
    nutPile(
      c,
      (x, y) =>
        ball(c, x, y + 1, 10, "#a8622e") +
        `<path d="M${x - 9} ${y - 3} C${x - 6} ${y - 12} ${x + 6} ${y - 12} ${x + 9} ${y - 3} C${x + 4} ${y - 6} ${x - 4} ${y - 6} ${x - 9} ${y - 3}Z" fill="#e2c48e"/>`,
    ),
  cashews: (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${i * 55} ${x} ${y})"><path d="M${x - 10} ${y - 6} C${x - 12} ${y + 8} ${x + 4} ${y + 12} ${x + 10} ${y + 2} C${x + 6} ${y + 4} ${x - 2} ${y + 2} ${x - 3} ${y - 6} C${x - 4} ${y - 10} ${x - 9} ${y - 10} ${x - 10} ${y - 6}Z" fill="${c.fill("#e0bf82")}"/></g>`,
    ),
  peanuts: (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${-30 + i * 35} ${x} ${y})"><path d="M${x - 13} ${y} C${x - 13} ${y - 9} ${x - 3} ${y - 9} ${x} ${y - 4} C${x + 3} ${y - 9} ${x + 13} ${y - 9} ${x + 13} ${y} C${x + 13} ${y + 9} ${x + 3} ${y + 9} ${x} ${y + 4} C${x - 3} ${y + 9} ${x - 13} ${y + 9} ${x - 13} ${y}Z" fill="${c.fill("#d8b27a")}"/>${dots(
          [
            [x - 7, y - 2],
            [x - 6, y + 3],
            [x + 6, y - 2],
            [x + 7, y + 3],
          ],
          "#a6824e",
          0.7,
          0.6,
        )}</g>`,
      pile.slice(0, 5),
    ),
  pistachios: (c) =>
    nutPile(c, (x, y, i) =>
      shell(
        c,
        x,
        y,
        "#e2cfa5",
        -30 + i * 30,
        10,
        7,
        `<ellipse cx="${x + 2}" cy="${y}" rx="5" ry="3.5" fill="#8fb34a"/>`,
      ),
    ),
  "brazil-nuts": (c) =>
    nutPile(
      c,
      (x, y, i) =>
        `<g transform="rotate(${-30 + i * 40} ${x} ${y})"><path d="M${x - 14} ${y + 4} C${x - 8} ${y - 8} ${x + 8} ${y - 8} ${x + 14} ${y + 4} C${x + 4} ${y + 6} ${x - 4} ${y + 6} ${x - 14} ${y + 4}Z" fill="${c.fill("#6b4a2a")}"/><path d="M${x - 10} ${y + 2} C${x - 6} ${y - 4} ${x + 6} ${y - 4} ${x + 10} ${y + 2}Z" fill="#efe0c0" opacity="0.6"/></g>`,
      pile.slice(0, 5),
    ),
  macadamia: (c) => nutPile(c, (x, y) => ball(c, x, y, 9.5, "#f2e2b8", { light: 0.6 })),
  pecans: (c) =>
    nutPile(
      c,
      (x, y, i) =>
        shell(
          c,
          x,
          y,
          "#8a4a24",
          -20 + i * 35,
          13,
          7,
          line(
            `M${x - 10} ${y} L${x + 10} ${y} M${x - 8} ${y - 3} L${x + 8} ${y - 3} M${x - 8} ${y + 3} L${x + 8} ${y + 3}`,
            "#5a2a10",
            0.8,
            'opacity="0.6"',
          ),
        ),
      pile.slice(0, 5),
    ),
  chestnuts: (c) =>
    nutPile(
      c,
      (x, y) =>
        `<path d="M${x - 12} ${y + 6} C${x - 14} ${y - 6} ${x - 4} ${y - 14} ${x} ${y - 14} C${x + 4} ${y - 14} ${x + 14} ${y - 6} ${x + 12} ${y + 6} C${x + 6} ${y + 10} ${x - 6} ${y + 10} ${x - 12} ${y + 6}Z" fill="${c.fill("#7a3a1a")}"/><path d="M${x - 11} ${y + 5} C${x - 6} ${y + 9} ${x + 6} ${y + 9} ${x + 11} ${y + 5} L${x + 10} ${y + 2} C${x + 4} ${y + 5} ${x - 4} ${y + 5} ${x - 10} ${y + 2}Z" fill="#d8c09a"/>${shine(x - 4, y - 6, 4, 2, -30, 0.35)}`,
      pile.slice(0, 5),
    ),
  "pine-nuts": (c) => seeds(c, "#efe0b0", { count: 34, rx: 4.2, ry: 2.2, seed: 6 }),
  "sunflower-seeds": (c) =>
    seeds(c, "#4a4a4a", { count: 28, rx: 5, ry: 2.6, seed: 8, outline: "#e6e6e6" }),
  "pumpkin-seeds": (c) => seeds(c, "#5e8a3a", { count: 26, rx: 5.2, ry: 3, seed: 3 }),
  flaxseed: (c) => seeds(c, "#8a4a24", { count: 60, rx: 2.6, ry: 1.4, seed: 5 }),
  sesame: (c) => seeds(c, "#f2e6c8", { count: 70, rx: 2.2, ry: 1.3, seed: 9, outline: "#c9b68e" }),
};

const cache = new Map();

export function hasArt(id) {
  return id in recipes;
}

export function artSvg(id) {
  const draw = recipes[id];
  if (draw == null) return render((c) => ball(c, 50, 56, 28, "#9ccc65"));
  return render(draw);
}

export function artUrl(id) {
  if (!cache.has(id))
    cache.set(id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artSvg(id))}`);
  return cache.get(id);
}
