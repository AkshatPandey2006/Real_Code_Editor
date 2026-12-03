export const COLORS = ["ink", "#e8542b", "#2f6fed", "#17a34a", "#d99a06", "#c026d3"];
export const THEMES = {
  light: { bg: "#fbfaf7", ink: "#1b1b1f", dot: "rgba(0,0,0,.12)" },
  dark: { bg: "#141416", ink: "#ededee", dot: "rgba(255,255,255,.1)" },
};
const NOTE = { ink: "#fde68a", "#e8542b": "#fdba9c", "#2f6fed": "#b9d0fb", "#17a34a": "#a7e8bf", "#d99a06": "#fbd38d", "#c026d3": "#f1bdf7" };
const PAD = 12;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// image cache: decode each data URL once, redraw when it finishes loading
const imgs = new Map();
let onReady = () => {};
export const imgReady = (f) => { onReady = f; };
function getImg(src) {
  if (!src) return null;
  let im = imgs.get(src);
  if (!im) { im = new Image(); im.onload = () => onReady(); im.src = src; imgs.set(src, im); }
  return im;
}

const mctx = document.createElement("canvas").getContext("2d");
const font = (el) => `500 ${el.size}px Inter, system-ui, sans-serif`;

export function bounds(el) {
  if (el.type === "pen") {
    const xs = el.points.map((p) => p[0]), ys = el.points.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  if (el.type === "text") {
    mctx.font = font(el);
    const lines = el.text.split("\n"), p = el.note ? PAD : 0;
    const w = Math.max(...lines.map((l) => mctx.measureText(l).width)), h = lines.length * el.size * 1.3;
    return { x: el.x1 - p, y: el.y1 - p, w: w + p * 2, h: h + p * 2 };
  }
  return { x: Math.min(el.x1, el.x2), y: Math.min(el.y1, el.y2), w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function hit(el, x, y, tol) {
  if (el.type === "pen") {
    const p = el.points, t = tol + el.width / 2;
    if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= t;
    for (let i = 0; i < p.length - 1; i++) if (segDist(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) <= t) return true;
    return false;
  }
  if (el.type === "line" || el.type === "arrow") return segDist(x, y, el.x1, el.y1, el.x2, el.y2) <= tol + el.width / 2;
  const b = bounds(el);
  if (el.type === "text" || el.type === "image") return x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
  if (el.type === "ellipse") {
    const rx = b.w / 2, ry = b.h / 2;
    if (rx < 1 || ry < 1) return false;
    const d = Math.hypot((x - b.x - rx) / rx, (y - b.y - ry) / ry);
    return el.fill ? d <= 1 + tol / Math.min(rx, ry) : Math.abs(d - 1) * Math.min(rx, ry) <= tol;
  }
  const o = x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
  if (el.fill) return o;
  const i = x > b.x + tol && x < b.x + b.w - tol && y > b.y + tol && y < b.y + b.h - tol;
  return o && !i;
}

export const shift = (el, dx, dy) =>
  el.type === "pen"
    ? { ...el, points: el.points.map(([a, b]) => [a + dx, b + dy]) }
    : { ...el, x1: el.x1 + dx, y1: el.y1 + dy, ...(el.x2 !== undefined && { x2: el.x2 + dx, y2: el.y2 + dy }) };

// map an element from old bounds `ob` into new bounds `nb` (used by resize handles)
export function scaleEl(el, ob, nb) {
  const sx = ob.w > 0.5 ? nb.w / ob.w : 1, sy = ob.h > 0.5 ? nb.h / ob.h : 1;
  const fx = (x) => nb.x + (x - ob.x) * sx, fy = (y) => nb.y + (y - ob.y) * sy;
  if (el.type === "pen") return { ...el, points: el.points.map(([a, b]) => [fx(a), fy(b)]) };
  if (el.type === "text") return { ...el, x1: fx(el.x1), y1: fy(el.y1), size: Math.max(8, Math.min(200, el.size * ((sx + sy) / 2))) };
  return { ...el, x1: fx(el.x1), y1: fy(el.y1), x2: fx(el.x2), y2: fy(el.y2) };
}

export function drawEl(ctx, el, ink) {
  if (el.type === "image") {
    const im = getImg(el.src), b = bounds(el);
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, b.x, b.y, b.w, b.h);
    else { ctx.fillStyle = "rgba(128,128,128,.15)"; ctx.fillRect(b.x, b.y, b.w, b.h); }
    return;
  }
  const c = el.color === "ink" ? ink : el.color;
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = el.width || 2;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const paint = () => {
    if (el.fill) { ctx.globalAlpha = 0.14; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.stroke();
  };
  if (el.type === "pen") {
    const p = el.points;
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]);
    for (let i = 1; i < p.length - 1; i++)
      ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    ctx.stroke();
  } else if (el.type === "rect") {
    const b = bounds(el);
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(8, b.w / 2, b.h / 2)); paint();
  } else if (el.type === "ellipse") {
    const b = bounds(el);
    ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); paint();
  } else if (el.type === "line" || el.type === "arrow") {
    ctx.beginPath(); ctx.moveTo(el.x1, el.y1); ctx.lineTo(el.x2, el.y2); ctx.stroke();
    if (el.type === "arrow") {
      const a = Math.atan2(el.y2 - el.y1, el.x2 - el.x1), h = 10 + el.width * 2;
      ctx.beginPath();
      ctx.moveTo(el.x2 - h * Math.cos(a - 0.45), el.y2 - h * Math.sin(a - 0.45));
      ctx.lineTo(el.x2, el.y2);
      ctx.lineTo(el.x2 - h * Math.cos(a + 0.45), el.y2 - h * Math.sin(a + 0.45));
      ctx.stroke();
    }
  } else if (el.type === "text") {
    if (el.note) {
      const b = bounds(el);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = NOTE[el.color] || "#fde68a";
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#1b1b1f";
    }
    ctx.font = font(el); ctx.textBaseline = "top";
    el.text.split("\n").forEach((l, i) => ctx.fillText(l, el.x1, el.y1 + i * el.size * 1.3));
  }
}