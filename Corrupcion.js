// Feathers of Hope — turbulencia caótica de Soul Gems.
// Efecto visual independiente. No escribe en Firebase ni modifica los PGA.
// Mantiene el degradado, los brillos, la silueta y la transformación originales.
const SVG = "http://www.w3.org/2000/svg";
const XHTML = "http://www.w3.org/1999/xhtml";
const SPEED = 9.75; // 13 × velocidad original (0.75).
const entries = new WeakMap();
const active = new Set();
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let serial = 0, raf = 0, time = 0, previous = 0;
const clamp = x => Math.max(0, Math.min(1, x)), lerp = (a, b, t) => a + (b - a) * t, sin = Math.sin, cos = Math.cos, exp = Math.exp, PI = Math.PI;
function smooth(a, b, x) { let v = clamp((x - a) / (b - a)); return v * v * (3 - 2 * v) }
let seed = 48251; function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const N = 128, grid = new Float32Array(N * N); for (let i = 0; i < grid.length; i++)grid[i] = random();
function noise(x, y) {
  let ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = (ix & 127), b = (iy & 127), c = (ix + 1) & 127, d = (iy + 1) & 127;
  return lerp(lerp(grid[b * N + a], grid[b * N + c], fx), lerp(grid[d * N + a], grid[d * N + c], fx), fy);
}
function fb(x, y) { return .53 * noise(x, y) + .28 * noise(x * 2.05 + 17, y * 2.05 + 9) + .13 * noise(x * 4.1 - 29, y * 4.1 + 17) + .06 * noise(x * 8.2 + 8, y * 8.2); }
const pixelCache = new Map();
function coordinates(W, H) {
  const key = W + "x" + H;
  if (!pixelCache.has(key)) {
    const pixels = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pixels.push([(x / (W - 1) - .5) * 2, (y / (H - 1) - .5) * 2]);
    pixelCache.set(key, pixels);
  }
  return pixelCache.get(key);
}
function arcDist(a, b) { return Math.atan2(sin(a - b), cos(a - b)) }
function renderTexture(t, c, entry) {
  const { rgb, frame, ctx, pixels } = entry, peak = Math.max(...rgb);
  const middle = rgb.map(v => Math.min(255, v * (peak < 100 ? 1.5 : 1)));
  const colors = [middle.map(v => v * .23), middle, middle.map(v => lerp(v, 255, .58))], data = frame.data;
  const centerX = .15 + .14 * sin(t * .27), centerY = -.12 + .10 * cos(t * .24);
  const chaos = .35 + .65 * smooth(.43, .94, c);
  const shift = .34 * sin(t * .19) + .17 * sin(t * .43);
  const vortexX = -.28 + .22 * sin(t * .24) + .13 * cos(t * .39);
  const vortexY = .12 + .24 * cos(t * .21) + .11 * sin(t * .48);
  const splitX = .28 + .18 * cos(t * .29), splitY = .32 + .18 * sin(t * .31);
  for (let j = 0; j < pixels.length; j++) {
    const [u, v] = pixels[j], x = u - centerX, y = v - centerY;
    const a = Math.atan2(y * 1.04, x), r = Math.sqrt(x * x + y * y);
    const warp = fb(u * 3.4 + t * .10, v * 3.4 - t * .09) - .5;
    const cross = fb(u * 6.4 - t * .15 + warp, v * 6.4 + t * .19 - warp) - .5;
    const rad = r + (.27 + .24 * chaos) * warp + .026 * sin(a * 7 + t * .57) + .022 * sin(a * 15 - t * .25) + chaos * (.15 * cross + .048 * sin(a * 11 - r * 5 - t * .38));
    const theta = a + .34 * warp + .09 * sin(r * 7 + t * .67) + chaos * (.38 * cross + .19 * sin(a * 4 + r * 8 + t * .31));
    // Long irregular crescent, with a smaller counter-current.
    const env1 = exp(-Math.pow(arcDist(theta, 2.66 + shift) / (.83 + .23 * chaos), 4));
    const env2 = exp(-Math.pow(arcDist(theta, -1.38 - shift * .75) / (.50 + .22 * chaos), 4));
    const env3 = exp(-Math.pow(arcDist(theta, .65 + shift * .5) / .19, 2));
    const r1 = .69 + .075 * sin(theta * 3 + t * .39) + .035 * cos(t * .4);
    const r2 = .76 + .052 * cos(theta * 4 - t * .37);
    // Stretch noise along the direction of the stream into fibrous strands.
    const grain = fb(rad * 36 + theta * 2 + t * .23, theta * 14 - t * .47);
    const fiber = noise(rad * 112 + 6 * warp + t * .40, theta * 22 - t * .92);
    const speck = noise(rad * 151 - t * .12, theta * 57 + t * .46);
    const breaks = smooth(.28, .70, fb(theta * 6 - t * .24, rad * 11 + t * .2));
    const drift = .028 * (grain - .5);
    const band1 = exp(-Math.pow((rad - r1 + drift) / (.077 + .045 * grain), 2)) * env1;
    const band2 = .43 * exp(-Math.pow((rad - r2 + drift) / .062, 2)) * env2;
    const band3 = .18 * exp(-Math.pow((rad - .90 + drift) / .046, 2)) * env3;
    // Uneven secondary whirlpools that bend, break and cross the main current.
    const ex = u - vortexX, ey = v - vortexY;
    const er = Math.sqrt(ex * ex + ey * ey), ea = Math.atan2(ey, ex);
    const curl = er + .10 * warp + .12 * cross + .034 * sin(ea * 5 - t * .36);
    const spiral = .27 + .07 * sin(ea * 2 + t * .32) + .045 * sin(ea * 6 + t * .21);
    const arc = exp(-Math.pow(arcDist(ea, -.35 + .85 * sin(t * .18)) / 1.45, 4));
    const eddy = exp(-Math.pow((curl - spiral) / .049, 2)) * arc;
    const sx = u - splitX, sy = v - splitY;
    const sr = Math.sqrt(sx * sx + sy * sy), sa = Math.atan2(sy, sx);
    const split = exp(-Math.pow((sr + .13 * cross - .22 - .055 * sin(sa * 3 - t * .42)) / .045, 2)) * exp(-Math.pow(arcDist(sa, 1.8 + .9 * cos(t * .26)) / 1.05, 4));
    const fracture = smooth(.33, .66, fb(u * 9.2 + t * .17, v * 9.2 - t * .21));
    const fine = clamp((grain - .28) * 2.35 + fiber * .44 + speck * .22);
    const filament = Math.pow(fine, 2.9);
    const tendrils = chaos * (.68 * eddy + .46 * split) * (.28 + .72 * fracture);
    const plume = (band1 + band2 + band3 + tendrils) * (.22 + .78 * breaks) * (.19 + .81 * filament);
    const core = Math.pow(clamp(plume * 1.65), .86);
    const hot = smooth(.30, .78, core);
    const pulse = .80 + .20 * sin(t * .44 + theta * 2.5);
    const ember = clamp(core * pulse);
    let i = j * 4;
    for (let k = 0; k < 3; k++) {
      const stream = lerp(colors[0][k], colors[1][k], smooth(.03, .42, core));
      const brilliant = lerp(stream, colors[2][k], hot);
      data[i + k] = Math.min(255, [16, 14, 23][k] + brilliant * ember * 1.7);
    } data[i + 3] = 255;
  } ctx.putImageData(frame, 0, 0);
}

function svgNode(name, attrs = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function colorRGB(value) {
  let hex = String(value).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split("").map(x => x + x).join("");
  if (!/^[0-9a-f]{6}$/i.test(hex)) hex = "8b5cf6";
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
}

function createLayer(shadow, compacta) {
  const svg = shadow.ownerSVGElement;
  const silhouette = shadow.getAttribute("clip-path");
  if (!svg || !silhouette || !shadow.parentNode) return null;
  let defs = Array.from(svg.children).find(x => x.localName === "defs");
  if (!defs) { defs = svgNode("defs"); svg.prepend(defs); }
  let id;
  do { id = "foh-turbulencia-" + (++serial); } while (document.getElementById(id));
  const x = shadow.getAttribute("x") || 0, y = shadow.getAttribute("y") || 0;
  const width = shadow.getAttribute("width") || 100;
  const clip = svgNode("clipPath", { id, clipPathUnits: "userSpaceOnUse" });
  const clipRect = svgNode("rect", { x, y, width, height: 0 });
  clip.append(clipRect);
  const layer = svgNode("g", { "clip-path": silhouette, "pointer-events": "none", "aria-hidden": "true", opacity: 0 });
  const inner = svgNode("g", { "clip-path": "url(#" + id + ")" });
  const foreign = svgNode("foreignObject", { x, y, width, height: 112, "pointer-events": "none" });
  const canvas = document.createElementNS(XHTML, "canvas");
  canvas.width = compacta ? 112 : 180;
  canvas.height = compacta ? 126 : 202;
  canvas.style.cssText = "display:block;width:100px;height:112px;pointer-events:none;";
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;
  const frame = ctx.createImageData(canvas.width, canvas.height);
  defs.append(clip);
  foreign.append(canvas); inner.append(foreign); layer.append(inner);
  shadow.after(layer);
  return {
    shadow, svg, layer, clip, clipRect, ctx, frame, pixels: coordinates(canvas.width, canvas.height),
    rgb: [139, 92, 246], color: "", c: 0, last: -Infinity, interval: compacta ? 100 : 65,
    dirty: true, clipUntil: 0
  };
}

function syncClip(entry) {
  // Sigue incluso la transición CSS de la sombra original.
  const cssHeight = parseFloat(getComputedStyle(entry.shadow).height);
  const attrHeight = parseFloat(entry.shadow.getAttribute("height"));
  const height = Number.isFinite(cssHeight) ? cssHeight : (Number.isFinite(attrHeight) ? attrHeight : 112 * entry.c);
  entry.clipRect.setAttribute("height", String(Math.max(0, Math.min(112, height))));
}

function queue() {
  if (!raf && active.size && !document.hidden) raf = requestAnimationFrame(loop);
}

function loop(ms) {
  raf = 0;
  time += Math.min(.12, previous ? (ms - previous) / 1000 : 0) * SPEED;
  previous = ms;
  for (const e of active) {
    if (!e.shadow.isConnected || !e.layer.isConnected) {
      active.delete(e);
      e.layer.remove(); e.clip.remove(); entries.delete(e.shadow);
      continue;
    }
    if (!e.svg.getClientRects().length) continue;
    syncClip(e);
    if (e.dirty || (!motion.matches && ms - e.last >= e.interval)) {
      renderTexture(time, e.c, e);
      e.layer.setAttribute("opacity", String(smooth(.20, .94, e.c)));
      e.dirty = false; e.last = ms;
    }
    if (motion.matches && ms >= e.clipUntil) active.delete(e);
  }
  if (active.size) queue(); else previous = 0;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; previous = 0; }
  else queue();
});
motion.addEventListener("change", () => {
  // Reactiva la animación de gemas existentes al volver a habilitar movimiento.
  document.querySelectorAll("rect").forEach(shadow => {
    const e = entries.get(shadow);
    if (e && e.c > .2 && e.c < 1) { e.dirty = true; active.add(e); }
  });
  queue();
});

/**
 * sombra: rectángulo SVG de corrupción existente.
 * ratio: PGA actuales / PGA máximos (0 a 1).
 * color: color hexadecimal del personaje.
 * compacta: optimización para las tarjetas del panel de administrador.
 */
export function actualizarCorrupcion(sombra, ratio, color, { compacta = false } = {}) {
  if (!sombra || !Number.isFinite(ratio)) return;
  const c = 1 - clamp(ratio);
  let e = entries.get(sombra);
  // La transformación en Grief Seed se sigue gestionando en el código original.
  if (c <= .20 || c >= 1) {
    if (e) { e.layer.setAttribute("opacity", "0"); e.c = c; active.delete(e); }
    return;
  }
  if (!e || !e.layer.parentNode) {
    e = createLayer(sombra, compacta);
    if (!e) return;
    entries.set(sombra, e);
  }
  const changed = e.c !== c || e.color !== color;
  e.c = c; e.color = color; e.rgb = colorRGB(color);
  if (e.last !== -Infinity) e.layer.setAttribute("opacity", String(smooth(.20, .94, c)));
  if (changed || e.dirty) {
    e.dirty = true; e.clipUntil = performance.now() + 1400;
  }
  // Se dibuja al siguiente frame, también si el SVG del administrador
  // acaba de ser construido y aún no ha sido insertado en la página.
  active.add(e); queue();
}
