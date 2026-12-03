import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { Peer } from "peerjs";
import { COLORS, THEMES, uid, bounds, hit, shift, scaleEl, drawEl, imgReady } from "./draw";

const SERVER = import.meta.env.DEV ? "http://localhost:5000" : undefined;
const WIDTHS = [2, 4, 7];
const EMOJI = ["👍", "🎉", "❤️", "👀"];
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

const ICONS = {
  select: "M5 3l14 7-6 2-2 6z",
  hand: "M8 13V6a1.5 1.5 0 013 0v5m0-1V4.5a1.5 1.5 0 013 0V11m0-4a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-1a6 6 0 01-5-3l-2-4a1.5 1.5 0 012.5-1.5L8 14",
  pen: "M4 20l4-1 11-11-3-3L5 16z",
  rect: "M4 6h16v12H4z",
  ellipse: "M3 12a9 6 0 1018 0 9 6 0 10-18 0",
  line: "M5 19L19 5",
  arrow: "M5 19L19 5M10 5h9v9",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5",
  laser: "M12 3v4M12 17v4M3 12h4M17 12h4M12 12h.01",
  eraser: "M4 16l8-9 8 8-5 5H8zM9 20h11",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  download: "M12 4v12m0 0l-4-4m4 4l4-4M5 20h14",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  logout: "M9 4H5v16h4M16 8l4 4-4 4M20 12H9",
  chat: "M4 5h16v11H9l-5 4z",
  users: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  send: "M4 12l16-8-6 16-3-7z",
  moon: "M20 14A8 8 0 1110 4a7 7 0 0010 10z",
  sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",
  clock: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
  mic: "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4",
  micoff: "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M4 4l16 16",
  history: "M3 12a9 9 0 109-9 9 9 0 00-7 3.5M3 4v4h4M12 8v5l3 2",
  play: "M7 5l12 7-12 7z",
  pause: "M8 5v14M16 5v14",
  x: "M5 5l14 14M19 5L5 19",
};
const Icon = ({ n }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={ICONS[n]} />
  </svg>
);
const TOOLS = [
  ["select", "Select (V) · Shift-click or drag to multi-select"], ["hand", "Pan (H)"], ["pen", "Draw (P)"], ["rect", "Rectangle (R)"],
  ["ellipse", "Ellipse (O)"], ["line", "Line (L)"], ["arrow", "Arrow (A)"], ["text", "Text (T)"], ["note", "Sticky note (N)"],
  ["laser", "Laser pointer (K)"], ["eraser", "Eraser (E)"],
];
const KEYS = { v: "select", h: "hand", p: "pen", r: "rect", o: "ellipse", l: "line", a: "arrow", t: "text", n: "note", k: "laser", e: "eraser" };

// resize handles sit on the padded selection box corners (tl, tr, br, bl)
const corners = (el, s) => {
  const b = bounds(el), p = 8 / s;
  return [[b.x - p, b.y - p], [b.x + b.w + p, b.y - p], [b.x + b.w + p, b.y + b.h + p], [b.x - p, b.y + b.h + p]];
};

// rebuild the board as it looked after the first `i` history entries
const stateAt = (list, i) => {
  const m = new Map();
  for (let k = 0; k < i; k++) {
    const e = list[k];
    if (e.k === "up") {
      const p = m.get(e.el.id);
      m.set(e.el.id, e.el.src === undefined && p ? { ...e.el, src: p.src } : e.el);
    } else if (e.k === "del") e.ids.forEach((id) => m.delete(id));
    else m.clear();
  }
  return [...m.values()];
};

export default function Board({ session, onLeave }) {
  const { userName } = session;
  const canvasRef = useRef(null), mmRef = useRef(null), fileRef = useRef(null), sock = useRef(null);
  const els = useRef([]), view = useRef({ x: 0, y: 0, s: 1 }), sel = useRef([]), act = useRef(null), mine = useRef([]), raf = useRef(0);
  const lastEmit = useRef(0), lastCur = useRef(0), lastLas = useRef(0), lastView = useRef(0), viewT = useRef(0);
  const space = useRef(false), textRef = useRef(null), marq = useRef(null), mm = useRef(null);
  const rid = useRef(null), meId = useRef(null), curRef = useRef({}), ptr = useRef({ x: 300, y: 300 }), chatEnd = useRef(null);
  const lasers = useRef({}), followRef = useRef(null), usersRef = useRef([]), replayEls = useRef(null), voice = useRef(null);

  const [room, setRoom] = useState(null);
  const [users, setUsers] = useState([]);
  const [host, setHost] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [cursors, setCursors] = useState({});
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState("ink");
  const [width, setWidth] = useState(4);
  const [fill, setFill] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem("sr_theme") || "light");
  const [panel, setPanel] = useState(window.innerWidth > 760 ? "people" : null);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState("");
  const [vw, setVw] = useState(view.current);
  const [textEdit, setTextEdit] = useState(null);
  const [status, setStatus] = useState("connecting");
  const [fx, setFx] = useState([]);
  const [draft, setDraft] = useState("");
  const [following, setFollowing] = useState(null);
  const [locked, setLocked] = useState(false);
  const [clock, setClock] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [ping, setPing] = useState(null);
  const [rp, setRp] = useState(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [tmin, setTmin] = useState("10");

  const cfg = useRef({});
  cfg.current = { tool, color, width, fill, panel, theme };
  followRef.current = following;
  usersRef.current = users;
  const left = clock ? Math.max(0, clock - now) : 0;

  /* ---------- rendering ---------- */
  const render = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const th = THEMES[cfg.current.theme], ctx = c.getContext("2d"), dpr = window.devicePixelRatio || 1, v = view.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, c.width, c.height);
    const gap = 28 * v.s;
    if (gap > 9) {
      ctx.fillStyle = th.dot;
      const ox = ((v.x % gap) + gap) % gap, oy = ((v.y % gap) + gap) % gap;
      for (let x = ox; x < c.width / dpr; x += gap)
        for (let y = oy; y < c.height / dpr; y += gap) ctx.fillRect(x * dpr, y * dpr, dpr * 1.3, dpr * 1.3);
    }
    const list = replayEls.current || els.current;
    ctx.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * v.x, dpr * v.y);
    list.forEach((el) => drawEl(ctx, el, th.ink));

    if (!replayEls.current) {
      const picked = list.filter((e) => sel.current.includes(e.id));
      ctx.strokeStyle = "#2f6fed"; ctx.lineWidth = 1.2 / v.s; ctx.setLineDash([5 / v.s, 4 / v.s]);
      const pad = 8 / v.s;
      picked.forEach((e) => { const b = bounds(e); ctx.strokeRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2); });
      ctx.setLineDash([]);
      if (picked.length === 1) {
        const r = 5 / v.s;
        corners(picked[0], v.s).forEach(([hx, hy]) => {
          ctx.fillStyle = "#fff"; ctx.fillRect(hx - r, hy - r, r * 2, r * 2); ctx.strokeRect(hx - r, hy - r, r * 2, r * 2);
        });
      }
      const m = marq.current;
      if (m) {
        ctx.fillStyle = "rgba(47,111,237,.08)";
        ctx.fillRect(Math.min(m.x1, m.x2), Math.min(m.y1, m.y2), Math.abs(m.x2 - m.x1), Math.abs(m.y2 - m.y1));
        ctx.strokeRect(Math.min(m.x1, m.x2), Math.min(m.y1, m.y2), Math.abs(m.x2 - m.x1), Math.abs(m.y2 - m.y1));
      }
    }

    const tNow = performance.now();
    let live = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    for (const id of Object.keys(lasers.current)) {
      const pts = (lasers.current[id] = lasers.current[id].filter((p) => tNow - p.t < 900));
      if (pts.length) live = true;
      ctx.strokeStyle = usersRef.current.find((u) => u.socketId === id)?.color || "#e8542b";
      for (let i = 1; i < pts.length; i++) {
        const age = (tNow - pts[i].t) / 900;
        ctx.globalAlpha = 1 - age; ctx.lineWidth = 5 * (1 - age) + 1;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x * v.s + v.x, pts[i - 1].y * v.s + v.y);
        ctx.lineTo(pts[i].x * v.s + v.x, pts[i].y * v.s + v.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    const mc = mmRef.current;
    if (mc) {
      const m = mc.getContext("2d"), W = 176, H = 112;
      m.setTransform(2, 0, 0, 2, 0, 0); m.clearRect(0, 0, W, H);
      const vx1 = -v.x / v.s, vy1 = -v.y / v.s, vx2 = vx1 + c.clientWidth / v.s, vy2 = vy1 + c.clientHeight / v.s;
      let x1 = vx1, y1 = vy1, x2 = vx2, y2 = vy2;
      const bs = list.map(bounds);
      bs.forEach((b) => { x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); });
      x1 -= 40; y1 -= 40; x2 += 40; y2 += 40;
      const sc = Math.min(W / (x2 - x1), H / (y2 - y1));
      const ox = (W - (x2 - x1) * sc) / 2 - x1 * sc, oy = (H - (y2 - y1) * sc) / 2 - y1 * sc;
      mm.current = { sc, ox, oy };
      m.fillStyle = th.ink; m.globalAlpha = 0.5;
      bs.forEach((b) => m.fillRect(b.x * sc + ox, b.y * sc + oy, Math.max(1.5, b.w * sc), Math.max(1.5, b.h * sc)));
      m.globalAlpha = 1; m.strokeStyle = "#e8542b"; m.lineWidth = 1.5;
      m.strokeRect(vx1 * sc + ox, vy1 * sc + oy, (vx2 - vx1) * sc, (vy2 - vy1) * sc);
    }
    if (live && !raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; render(); });
  }, []);

  const req = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; render(); });
  }, [render]);

  const shareView = useCallback(() => {
    const emit = () => {
      lastView.current = performance.now();
      const c = canvasRef.current, v = view.current;
      if (c) sock.current?.emit("viewport", { cx: (c.clientWidth / 2 - v.x) / v.s, cy: (c.clientHeight / 2 - v.y) / v.s, s: v.s });
    };
    clearTimeout(viewT.current);
    if (performance.now() - lastView.current > 60) emit();
    else viewT.current = setTimeout(emit, 70);
  }, []);
  const setV = useCallback((nv) => { view.current = nv; setVw(nv); req(); shareView(); }, [req, shareView]);

  useEffect(() => { localStorage.setItem("sr_theme", theme); req(); }, [theme, req]);
  useEffect(() => { chatEnd.current?.scrollIntoView(); }, [msgs, panel]);
  useEffect(() => {
    if (!clock) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [clock]);

  useEffect(() => {
    replayEls.current = rp ? stateAt(rp.list, rp.i) : null;
    req();
  }, [rp, req]);
  useEffect(() => {
    if (!rp?.playing) return;
    const t = setInterval(() => setRp((r) => {
      if (!r) return r;
      const i = Math.min(r.list.length, r.i + Math.max(1, Math.ceil(r.list.length / 120)));
      return { ...r, i, playing: i < r.list.length };
    }), 70);
    return () => clearInterval(t);
  }, [rp?.playing]);

  useEffect(() => () => {
    const v = voice.current;
    if (v) { v.stream.getTracks().forEach((t) => t.stop()); v.peer.destroy(); }
  }, []);

  /* ---------- helpers ---------- */
  const zoomAt = (f, mx, my) => {
    const v = view.current, ns = Math.max(0.2, Math.min(4, v.s * f));
    setV({ s: ns, x: mx - (mx - v.x) * (ns / v.s), y: my - (my - v.y) * (ns / v.s) });
  };
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2200); };
  const upsert = (el) => {
    const i = els.current.findIndex((e) => e.id === el.id);
    if (i >= 0) els.current[i] = el; else els.current.push(el);
  };
  const emitRaw = (el) => sock.current?.emit("elementUpsert", { element: el });
  const tick = () => {
    const n = performance.now();
    if (n - lastEmit.current < 40) return false;
    lastEmit.current = n; return true;
  };
  const emitUp = (el, force) => { if (!force && (el.type === "image" || !tick())) return; emitRaw(el); };
  const remove = (ids) => {
    els.current = els.current.filter((e) => !ids.includes(e.id));
    sel.current = sel.current.filter((i) => !ids.includes(i));
    sock.current?.emit("elementsDelete", { ids });
    req();
  };
  const undo = () => {
    while (mine.current.length) {
      const id = mine.current.pop();
      if (els.current.some((e) => e.id === id)) { remove([id]); return; }
    }
  };
  const centerWorld = () => {
    const c = canvasRef.current, v = view.current;
    return { x: (c.clientWidth / 2 - v.x) / v.s, y: (c.clientHeight / 2 - v.y) / v.s };
  };
  const goTo = (id) => {
    const c = curRef.current[id], cv = canvasRef.current;
    if (!c) return flash("No cursor yet. They haven't moved.");
    const s = view.current.s;
    setV({ s, x: cv.clientWidth / 2 - c.x * s, y: cv.clientHeight / 2 - c.y * s });
  };
  const stopFollow = () => { followRef.current = null; setFollowing(null); };
  const follow = (id) => {
    if (followRef.current === id) return stopFollow();
    followRef.current = id; setFollowing(id); goTo(id);
  };

  /* ---------- images ---------- */
  const addImage = (file, at) => {
    if (!file || !file.type.startsWith("image/")) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 800 / Math.max(im.width, im.height));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
        const cx = cv.getContext("2d");
        cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(im, 0, 0, cv.width, cv.height);
        let q = 0.75, src = cv.toDataURL("image/jpeg", q);
        while (src.length > 220000 && q > 0.3) { q -= 0.1; src = cv.toDataURL("image/jpeg", q); }
        if (src.length > 220000) return flash("Image too large");
        const w = Math.min(cv.width, 480), h = (w * cv.height) / cv.width;
        const el = { id: uid(), type: "image", src, x1: at.x - w / 2, y1: at.y - h / 2, x2: at.x + w / 2, y2: at.y + h / 2, by: userName };
        els.current.push(el); mine.current.push(el.id); sel.current = [el.id]; emitUp(el, true); req();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  };

  /* ---------- voice (PeerJS) ---------- */
  const attach = (call) => {
    const v = voice.current, pid = call.peer;
    if (!v) return;
    v.calls[pid] = call;
    call.on("stream", (st) => {
      let a = v.audios[pid];
      if (!a) { a = v.audios[pid] = new Audio(); a.autoplay = true; }
      a.srcObject = st; a.play().catch(() => {});
    });
    const drop = () => { delete v.calls[pid]; v.audios[pid]?.pause(); delete v.audios[pid]; };
    call.on("close", drop); call.on("error", drop);
  };
  const syncVoice = (list) => {
    const v = voice.current;
    if (!v?.peer?.id) return;
    list.forEach((u) => {
      if (!u.peerId || u.socketId === meId.current || v.calls[u.peerId] || v.peer.id > u.peerId) return;
      attach(v.peer.call(u.peerId, v.stream));
    });
    Object.keys(v.calls).forEach((pid) => { if (!list.some((u) => u.peerId === pid)) v.calls[pid].close(); });
  };
  const startVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const peer = new Peer();
      voice.current = { peer, stream, calls: {}, audios: {} };
      peer.on("open", (id) => { sock.current?.emit("voice", { peerId: id }); setVoiceOn(true); syncVoice(usersRef.current); });
      peer.on("call", (call) => { call.answer(stream); attach(call); });
      peer.on("error", () => flash("Voice connection issue"));
    } catch { flash("Microphone permission denied"); }
  };
  const stopVoice = () => {
    const v = voice.current;
    if (!v) return;
    Object.values(v.calls).forEach((c) => c.close());
    Object.values(v.audios).forEach((a) => a.pause());
    v.stream.getTracks().forEach((t) => t.stop());
    v.peer.destroy(); voice.current = null;
    setVoiceOn(false); setMuted(false);
    sock.current?.emit("voice", { peerId: null });
  };
  const toggleMute = () => {
    const t = voice.current?.stream.getAudioTracks()[0];
    if (t) { t.enabled = !t.enabled; setMuted(!t.enabled); }
  };

  /* ---------- socket lifecycle ---------- */
  useEffect(() => {
    let dead = false;
    const s = io(SERVER, { transports: ["websocket", "polling"] });
    sock.current = s;
    imgReady(req);

    const join = () => {
      const payload = rid.current ? { roomId: rid.current, userName } : session;
      s.emit("join", payload, (res) => {
        if (dead) return;
        if (!res.ok) return onLeave(res.error);
        rid.current = res.roomId; meId.current = res.you.socketId;
        window.history.replaceState({}, "", `/?room=${res.roomId}`);
        curRef.current = {}; setCursors({});
        usersRef.current = res.users;
        setRoom({ id: res.roomId, name: res.roomName });
        setUsers(res.users); setHost(res.host); setMsgs(res.messages);
        els.current = res.elements; req(); setStatus("live");
        setLocked(!!res.locked); setClock(res.timer ? Date.now() + res.timer.left : null);
        if (voice.current?.peer.id) s.emit("voice", { peerId: voice.current.peer.id });
      });
    };

    s.on("connect", join);
    s.on("disconnect", () => setStatus("offline"));
    s.on("presence", ({ users: u, host: h }) => {
      usersRef.current = u; setUsers(u); setHost(h);
      if (followRef.current && !u.some((x) => x.socketId === followRef.current)) { followRef.current = null; setFollowing(null); }
      syncVoice(u);
    });
    s.on("elementUpsert", (el) => { upsert(el); req(); });
    s.on("elementsDelete", (ids) => {
      els.current = els.current.filter((e) => !ids.includes(e.id));
      sel.current = sel.current.filter((i) => !ids.includes(i));
      req();
    });
    s.on("boardClear", () => { els.current = []; sel.current = []; req(); });
    s.on("cursorMove", (c) => { curRef.current[c.id] = c; setCursors({ ...curRef.current }); });
    s.on("cursorLeave", (id) => { delete curRef.current[id]; setCursors({ ...curRef.current }); });
    s.on("notification", flash);
    s.on("chat", (m) => {
      setMsgs((p) => [...p.slice(-49), m]);
      if (cfg.current.panel !== "chat") setUnread((n) => n + 1);
    });
    s.on("reaction", ({ emoji }) => {
      const c = canvasRef.current;
      const lf = c ? c.clientWidth / 2 : window.innerWidth / 2;
      const tp = c ? c.clientHeight / 2 : window.innerHeight / 2;
      const k = uid();
      setFx((f) => [...f, { k, emoji, left: lf, top: tp }]);
      setTimeout(() => setFx((f) => f.filter((x) => x.k !== k)), 2000);
    });
    s.on("viewport", ({ id, cx, cy, s: sc }) => {
      const c = canvasRef.current;
      if (followRef.current !== id || !c) return;
      view.current = { s: sc, x: c.clientWidth / 2 - cx * sc, y: c.clientHeight / 2 - cy * sc };
      setVw(view.current); req();
    });
    s.on("laser", ({ id, x, y }) => { (lasers.current[id] ||= []).push({ x, y, t: performance.now() }); req(); });
    s.on("locked", setLocked);
    s.on("timer", (t) => setClock(t ? Date.now() + t.left : null));
    s.on("kicked", () => onLeave("The host removed you from the room."));
    const pinger = setInterval(() => {
      if (!s.connected) return;
      const t0 = performance.now();
      s.timeout(4000).emit("pingCheck", {}, (err) => setPing(err ? null : Math.round(performance.now() - t0)));
    }, 3000);

    return () => { dead = true; clearInterval(pinger); s.emit("leaveRoom"); s.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- resize, wheel, keyboard, paste ---------- */
  useEffect(() => {
    const c = canvasRef.current;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; req();
    };
    const wheel = (e) => {
      e.preventDefault();
      if (followRef.current) stopFollow();
      const r = c.getBoundingClientRect(), v = view.current;
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else setV({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
    };
    const kd = (e) => {
      const t = e.target.tagName;
      if (t === "TEXTAREA" || t === "INPUT") return;
      if (e.code === "Space") { space.current = true; e.preventDefault(); return; }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
      if (mod && e.key.toLowerCase() === "a") { e.preventDefault(); sel.current = els.current.map((x) => x.id); req(); return; }
      if ((e.key === "Delete" || e.key === "Backspace") && sel.current.length && !replayEls.current) { remove([...sel.current]); return; }
      if (e.key === "Escape") {
        if (sel.current.length) { sel.current = []; req(); }
        else setPanel(null);
        return;
      }
      const m = KEYS[e.key.toLowerCase()];
      if (m && !mod) setTool(m);
    };
    const ku = (e) => { if (e.code === "Space") space.current = false; };
    const paste = (e) => {
      if (/TEXTAREA|INPUT/.test(e.target.tagName)) return;
      const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
      if (f) { e.preventDefault(); addImage(f, centerWorld()); }
    };
    resize();
    window.addEventListener("resize", resize);
    c.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("resize", resize);
      c.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("paste", paste);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- pointer handling ---------- */
  const toWorld = (e) => {
    const r = canvasRef.current.getBoundingClientRect(), v = view.current;
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    return { x: (sx - v.x) / v.s, y: (sy - v.y) / v.s, sx, sy };
  };
  const topHit = (x, y) => {
    const tol = 8 / view.current.s;
    for (let i = els.current.length - 1; i >= 0; i--) if (hit(els.current[i], x, y, tol)) return els.current[i];
    return null;
  };
  const eraseAt = (p) => { const h = topHit(p.x, p.y); if (h) remove([h.id]); };
  const laserPt = (p) => {
    (lasers.current[meId.current] ||= []).push({ x: p.x, y: p.y, t: performance.now() });
    if (performance.now() - lastLas.current > 30) { lastLas.current = performance.now(); sock.current?.emit("laser", { x: p.x, y: p.y }); }
    req();
  };

  const onDown = (e) => {
    if (textRef.current) return;
    if (followRef.current) stopFollow();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toWorld(e), { tool: t, color: col, width: w, fill: f } = cfg.current;
    if (e.button === 1 || t === "hand" || space.current) {
      act.current = { mode: "pan", sx: p.sx, sy: p.sy, vx: view.current.x, vy: view.current.y };
      return;
    }
    if (replayEls.current || e.button !== 0) return;
    if (t === "select") {
      const cur = sel.current;
      if (cur.length === 1) {
        const el = els.current.find((x) => x.id === cur[0]);
        if (el) {
          const hi = corners(el, view.current.s).findIndex(([hx, hy]) => Math.hypot(p.x - hx, p.y - hy) <= 9 / view.current.s);
          if (hi >= 0) { act.current = { mode: "resize", hi, el, ob: bounds(el) }; return; }
        }
      }
      const h = topHit(p.x, p.y);
      if (h) {
        if (e.shiftKey) sel.current = cur.includes(h.id) ? cur.filter((i) => i !== h.id) : [...cur, h.id];
        else if (!cur.includes(h.id)) sel.current = [h.id];
        act.current = sel.current.includes(h.id) ? { mode: "move", x: p.x, y: p.y } : null;
      } else {
        if (!e.shiftKey) sel.current = [];
        marq.current = { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
        act.current = { mode: "marquee" };
      }
      req(); return;
    }
    if (t === "laser") { act.current = { mode: "laser" }; laserPt(p); return; }
    if (t === "eraser") { act.current = { mode: "erase" }; eraseAt(p); return; }
    if (t === "text" || t === "note") {
      e.preventDefault();
      const te = { sx: p.sx, sy: p.sy, x: p.x, y: p.y, note: t === "note", size: t === "note" ? 18 : 12 + w * 2 };
      textRef.current = te; setTextEdit(te); return;
    }
    const el = { id: uid(), type: t, color: col, width: w, by: userName };
    if ((t === "rect" || t === "ellipse") && f) el.fill = true;
    if (t === "pen") el.points = [[p.x, p.y]];
    else { el.x1 = el.x2 = p.x; el.y1 = el.y2 = p.y; }
    els.current.push(el);
    act.current = { mode: "draw", id: el.id };
    req();
  };

  const onMove = (e) => {
    const p = toWorld(e), a = act.current, nowT = performance.now();
    ptr.current = { x: p.sx, y: p.sy };
    if (nowT - lastCur.current > 40) {
      lastCur.current = nowT;
      sock.current?.emit("cursorMove", { x: p.x, y: p.y });
    }
    if (!a) return;
    if (a.mode === "pan") { setV({ ...view.current, x: a.vx + p.sx - a.sx, y: a.vy + p.sy - a.sy }); return; }
    if (a.mode === "laser") { laserPt(p); return; }
    if (a.mode === "erase") { eraseAt(p); return; }
    if (a.mode === "marquee") { marq.current = { ...marq.current, x2: p.x, y2: p.y }; req(); return; }
    if (a.mode === "move") {
      const dx = p.x - a.x, dy = p.y - a.y, go = sel.current.length <= 4 && tick();
      sel.current.forEach((id) => {
        const i = els.current.findIndex((el) => el.id === id);
        if (i < 0) return;
        els.current[i] = shift(els.current[i], dx, dy);
        if (go && els.current[i].type !== "image") emitRaw(els.current[i]);
      });
      a.x = p.x; a.y = p.y; req(); return;
    }
    if (a.mode === "resize") {
      const pad = 8 / view.current.s, sg = [[1, 1], [-1, 1], [-1, -1], [1, -1]][a.hi];
      const tx = p.x + sg[0] * pad, ty = p.y + sg[1] * pad, b = a.ob;
      const uc = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]][(a.hi + 2) % 4];
      const nb = { x: Math.min(uc[0], tx), y: Math.min(uc[1], ty), w: Math.max(4, Math.abs(tx - uc[0])), h: Math.max(4, Math.abs(ty - uc[1])) };
      const ne = scaleEl(a.el, a.ob, nb), i = els.current.findIndex((x) => x.id === a.el.id);
      if (i >= 0) { els.current[i] = ne; emitUp(ne); }
      req(); return;
    }
    if (a.mode === "draw") {
      const el = els.current.find((x) => x.id === a.id);
      if (!el) return;
      if (el.type === "pen") {
        const l = el.points[el.points.length - 1];
        if (Math.hypot(p.x - l[0], p.y - l[1]) * view.current.s > 1.5) el.points.push([p.x, p.y]);
      } else { el.x2 = p.x; el.y2 = p.y; }
      emitUp(el); req();
    }
  };

  const onUp = () => {
    const a = act.current; act.current = null;
    if (!a) return;
    if (a.mode === "draw") {
      const el = els.current.find((x) => x.id === a.id);
      if (!el) return;
      if (el.type !== "pen" && Math.hypot(el.x2 - el.x1, el.y2 - el.y1) < 3) {
        els.current = els.current.filter((x) => x.id !== el.id); req();
        sock.current?.emit("elementsDelete", { ids: [el.id] });
        return;
      }
      mine.current.push(el.id); emitUp(el, true);
    }
    if (a.mode === "move") sel.current.forEach((id) => { const el = els.current.find((x) => x.id === id); if (el) emitRaw(el); });
    if (a.mode === "resize") { const el = els.current.find((x) => x.id === a.el.id); if (el) emitRaw(el); }
    if (a.mode === "marquee") {
      const m = marq.current; marq.current = null;
      if (m && (Math.abs(m.x2 - m.x1) > 4 / view.current.s || Math.abs(m.y2 - m.y1) > 4 / view.current.s)) {
        const x1 = Math.min(m.x1, m.x2), x2 = Math.max(m.x1, m.x2), y1 = Math.min(m.y1, m.y2), y2 = Math.max(m.y1, m.y2);
        const picked = els.current
          .filter((el) => { const b = bounds(el); return b.x <= x2 && b.x + b.w >= x1 && b.y <= y2 && b.y + b.h >= y1; })
          .map((el) => el.id);
        sel.current = [...new Set([...sel.current, ...picked])];
      }
      req();
    }
  };

  const commitText = (val) => {
    const te = textRef.current;
    if (!te) return;
    textRef.current = null; setTextEdit(null);
    if (!val.trim()) return;
    const el = { id: uid(), type: "text", x1: te.x, y1: te.y, text: val.slice(0, 500), size: te.size, color, note: te.note, by: userName };
    els.current.push(el); mine.current.push(el.id); emitUp(el, true); req();
  };

  /* ---------- actions ---------- */
  const copyInvite = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/?room=${room.id}`); flash("Invite link copied"); }
    catch { flash("Copy failed"); }
  };
  const send = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sock.current?.emit("chat", { text: draft });
    setDraft("");
  };
  const isHost = !!host && host === meId.current;
  const clearAll = () => {
    if (!isHost) return flash("Only the host can clear the board");
    if (!els.current.length || !window.confirm("Clear the board for everyone?")) return;
    els.current = []; sel.current = []; req();
    sock.current?.emit("boardClear");
  };
  const startTimer = () => {
    const m = parseFloat(tmin);
    if (!m || m <= 0) return flash("Enter a valid number of minutes");
    const seconds = Math.round(Math.min(m, 600) * 60);
    sock.current?.emit("timer", { action: "start", seconds });
  };
  const exportPng = () => {
    if (!els.current.length) return flash("Nothing to export");
    const th = THEMES[theme];
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    els.current.forEach((el) => {
      const b = bounds(el);
      x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
    });
    const pad = 48, sc = 2, off = document.createElement("canvas");
    off.width = (x2 - x1 + pad * 2) * sc; off.height = (y2 - y1 + pad * 2) * sc;
    const ctx = off.getContext("2d");
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, off.width, off.height);
    ctx.setTransform(sc, 0, 0, sc, (pad - x1) * sc, (pad - y1) * sc);
    els.current.forEach((el) => drawEl(ctx, el, th.ink));
    const a = document.createElement("a");
    a.download = `sketchroom-${room.id}.png`; a.href = off.toDataURL("image/png"); a.click();
  };
  const openReplay = () => {
    sel.current = [];
    sock.current?.emit("history", {}, (list) => {
      if (!list?.length) return flash("No history yet");
      setRp({ list, i: list.length, playing: false });
    });
  };
  const mmPoint = (e) => {
    const m = mm.current, c = canvasRef.current;
    if (!m || !c) return;
    const r = e.currentTarget.getBoundingClientRect(), v = view.current;
    const wx = (e.clientX - r.left - m.ox) / m.sc, wy = (e.clientY - r.top - m.oy) / m.sc;
    setV({ s: v.s, x: c.clientWidth / 2 - wx * v.s, y: c.clientHeight / 2 - wy * v.s });
  };
  const togglePanel = (tabName) => setPanel((cur) => (cur === tabName ? null : tabName));

  const cursor = tool === "hand" ? "grab" : tool === "select" ? "default" : tool === "text" || tool === "note" ? "text" : "crosshair";
  const ink = THEMES[theme].ink;

  return (
    <div
      className={`board ${theme}${panel ? " withpanel" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) addImage(f, toWorld(e)); }}
    >
      <canvas ref={canvasRef} style={{ cursor }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />

      <div className="cursors">
        {Object.values(cursors).map((c) => {
          const col = users.find((u) => u.socketId === c.id)?.color || "#888";
          return (
            <div key={c.id} className="rcursor" style={{ transform: `translate(${c.x * vw.s + vw.x}px, ${c.y * vw.s + vw.y}px)` }}>
              <svg width="16" height="16" viewBox="0 0 24 24"><path d="M3 2l17 8-7 2-3 7z" fill={col} /></svg>
              <span style={{ background: col }}>{c.userName}</span>
            </div>
          );
        })}
      </div>
      <div className="fx">{fx.map((f) => <i key={f.k} style={{ left: f.left, top: f.top }}>{f.emoji}</i>)}</div>

      {textEdit && (
        <textarea
          className={`textbox${textEdit.note ? " note" : ""}`} autoFocus
          style={{ left: textEdit.sx, top: textEdit.sy, fontSize: textEdit.size * vw.s, color: textEdit.note ? "#1b1b1f" : color === "ink" ? ink : color }}
          onBlur={(e) => commitText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commitText(e.target.value); }
            if (e.key === "Escape") { textRef.current = null; setTextEdit(null); }
          }}
        />
      )}

      <div className="hud tl glass">
        <span className="mark" />
        <b className="rname">{room?.name || "…"}</b>
        <button className="chip" onClick={copyInvite} title="Copy invite link">{room?.id}<Icon n="link" /></button>
        <span className={`dot ${status}`} title={status} />
        {ping != null && <small className="ping">{ping}ms</small>}
        {locked && <span className="lock-pill" title="Room locked">Locked</span>}
      </div>

      <div className="hud tr">
        <button
          type="button"
          className={`people-btn glass${panel === "people" ? " on" : ""}`}
          onClick={() => togglePanel("people")}
          aria-expanded={panel === "people"}
          title={panel === "people" ? "Close participants" : "Open participants"}
        >
          <Icon n="users" />
          <span>People</span>
          <b>{users.length}</b>
        </button>

        <button type="button" className="invite-btn" onClick={copyInvite}>Invite</button>

        <div className="glass group">
          {!voiceOn ? (
            <button type="button" title="Join voice chat" onClick={startVoice}><Icon n="mic" /></button>
          ) : (
            <>
              <button type="button" className={muted ? "" : "on"} title={muted ? "Unmute" : "Mute"} onClick={toggleMute}><Icon n={muted ? "micoff" : "mic"} /></button>
              <button type="button" title="Leave voice" onClick={stopVoice}><Icon n="x" /></button>
            </>
          )}
          <button type="button" className={panel === "chat" ? "on" : ""} title="Chat" onClick={() => { togglePanel("chat"); setUnread(0); }}>
            <Icon n="chat" />{unread > 0 && <i className="badge">{unread}</i>}
          </button>
          <button type="button" title="Replay how this board was made" onClick={openReplay}><Icon n="history" /></button>
          <button type="button" title="Export PNG" onClick={exportPng}><Icon n="download" /></button>
          <button type="button" title={isHost ? "Clear board" : "Only the host can clear"} className={isHost ? "" : "dim"} onClick={clearAll}><Icon n="trash" /></button>
          <button type="button" title="Leave room" onClick={() => onLeave()}><Icon n="logout" /></button>
        </div>
      </div>

      <nav className="hud tools glass" aria-label="Drawing tools">
        {TOOLS.map(([k, l]) => <button key={k} type="button" className={tool === k ? "on" : ""} title={l} onClick={() => setTool(k)}><Icon n={k} /></button>)}
        <button type="button" title="Add image (or drop / paste one)" onClick={() => fileRef.current?.click()}><Icon n="image" /></button>
        <input
          ref={fileRef} type="file" accept="image/*" hidden
          onChange={(e) => { addImage(e.target.files[0], centerWorld()); e.target.value = ""; }}
        />
      </nav>

      {!rp && (
        <div className="hud styles glass">
          {COLORS.map((c) => <button key={c} type="button" className={`sw${color === c ? " on" : ""}`} style={{ background: c === "ink" ? ink : c }} onClick={() => setColor(c)} />)}
          <span className="vr" />
          {WIDTHS.map((w) => <button key={w} type="button" className={`wd${width === w ? " on" : ""}`} onClick={() => setWidth(w)}><i style={{ height: w }} /></button>)}
          {(tool === "rect" || tool === "ellipse") && (<><span className="vr" /><button type="button" className={`fillbtn${fill ? " on" : ""}`} onClick={() => setFill(!fill)}>Fill</button></>)}
        </div>
      )}

      {rp && (
        <div className="hud rbar glass">
          <button
            type="button"
            title={rp.playing ? "Pause" : "Play"}
            onClick={() => setRp({ ...rp, playing: !rp.playing, i: !rp.playing && rp.i >= rp.list.length ? 0 : rp.i })}
          ><Icon n={rp.playing ? "pause" : "play"} /></button>
          <input type="range" min="0" max={rp.list.length} value={rp.i} onChange={(e) => setRp({ ...rp, i: +e.target.value, playing: false })} />
          <span className="rtime">{fmt(rp.list[Math.max(0, rp.i - 1)].t - rp.list[0].t)}</span>
          <button type="button" className="rexit" onClick={() => setRp(null)}>Exit replay</button>
        </div>
      )}

      <div className="hud bl glass">
        <button type="button" title="Undo (Ctrl+Z)" onClick={undo}><Icon n="undo" /></button>
        <button type="button" title="Zoom out" onClick={() => zoomAt(1 / 1.2, innerWidth / 2, innerHeight / 2)}><Icon n="minus" /></button>
        <span className="zoom" onClick={() => setV({ x: 0, y: 0, s: 1 })} title="Reset view">{Math.round(vw.s * 100)}%</span>
        <button type="button" title="Zoom in" onClick={() => zoomAt(1.2, innerWidth / 2, innerHeight / 2)}><Icon n="plus" /></button>
      </div>

      <div className="hud br glass">
        {EMOJI.map((e) => <button key={e} type="button" className="emo" onClick={() => sock.current?.emit("reaction", { emoji: e })}>{e}</button>)}
        <span className="vr" />
        <button type="button" title="Toggle theme" onClick={() => setTheme(theme === "light" ? "dark" : "light")}><Icon n={theme === "light" ? "moon" : "sun"} /></button>
      </div>

      <div className="hud mm glass" title="Minimap: click or drag to jump">
        <canvas
          ref={mmRef} width="352" height="224"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mmPoint(e); }}
          onPointerMove={(e) => { if (e.buttons & 1) mmPoint(e); }}
        />
      </div>

      {(clock || isHost) && (
        <div className="hud tmr glass">
          <Icon n="clock" />
          {clock ? <b className={left <= 0 ? "done" : ""}>{fmt(left)}</b> : <span>Timer</span>}
          {isHost && (clock ? (
            <button type="button" onClick={() => sock.current?.emit("timer", { action: "stop" })}>Stop</button>
          ) : (
            <>
              <input
                className="tinput"
                type="number" min="1" max="600" step="any"
                value={tmin}
                onChange={(e) => setTmin(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") startTimer(); }}
                title="Minutes"
              />
              <span>min</span>
              <button type="button" onClick={startTimer}>Start</button>
            </>
          ))}
        </div>
      )}
      {following && (
        <div className="hud fbar glass">
          Following {users.find((u) => u.socketId === following)?.userName}
          <button type="button" onClick={stopFollow}>Stop</button>
        </div>
      )}

      {panel && (
        <aside className="hud panel glass" aria-label="Room panel">
          <div className="ptabs">
            <button type="button" className={panel === "people" ? "on" : ""} onClick={() => setPanel("people")}>People <em>{users.length}</em></button>
            <button type="button" className={panel === "chat" ? "on" : ""} onClick={() => { setPanel("chat"); setUnread(0); }}>Chat{unread > 0 && <em className="hot">{unread}</em>}</button>
            <button type="button" className="x" aria-label="Close panel" title="Close panel (Esc)" onClick={() => setPanel(null)}>×</button>
          </div>
          {panel === "people" ? (
            <>
              <div className="plist">
                {users.map((u) => {
                  const me = u.socketId === meId.current;
                  return (
                    <div key={u.socketId} className={`prow${me ? "" : " go"}`} onClick={() => !me && goTo(u.socketId)} title={me ? "" : "Jump to their cursor"}>
                      <span className="av lg" style={{ background: u.color }}>{u.userName[0]?.toUpperCase()}</span>
                      <span className="pname">{u.userName}{me && <small>you</small>}{u.peerId && <small title="In voice chat">🎙</small>}</span>
                      {u.socketId === host && <small className="tag">Host</small>}
                      {!me && <button type="button" className={`fol${following === u.socketId ? " on" : ""}`} onClick={(ev) => { ev.stopPropagation(); follow(u.socketId); }}>{following === u.socketId ? "Following" : "Follow"}</button>}
                      {isHost && !me && <button type="button" className="rm" title="Remove from room" onClick={(ev) => { ev.stopPropagation(); sock.current?.emit("kick", { id: u.socketId }); }}>×</button>}
                    </div>
                  );
                })}
              </div>
              <div className="invite">
                <p>Invite people</p>
                <button type="button" className="copy" onClick={copyInvite}><code>{window.location.host}/?room={room?.id}</code><Icon n="link" /></button>
                {isHost && <button type="button" className="lockbtn" onClick={() => sock.current?.emit("lock", { locked: !locked })}>{locked ? "Unlock room" : "Lock room (no new joins)"}</button>}
                <p className="hint">Room ID <b>{room?.id}</b>. Up to 25 people.</p>
              </div>
            </>
          ) : (
            <>
              <div className="msgs">
                {msgs.length === 0 && <p className="empty">No messages yet.</p>}
                {msgs.map((m) => <div key={m.id} className="msg"><b style={{ color: m.color }}>{m.name}</b><span>{m.text}</span></div>)}
                <div ref={chatEnd} />
              </div>
              <form className="compose" onSubmit={send}>
                <input value={draft} onChange={(e) => setDraft(e.target.value.slice(0, 300))} placeholder="Message the room" />
                <button type="submit" title="Send"><Icon n="send" /></button>
              </form>
            </>
          )}
        </aside>
      )}

      {status === "offline" && <div className="banner">Reconnecting…</div>}
      {toast && <div className="toast glass">{toast}</div>}
      {!room && (
        <div className="boot">
          <div className="spin" />
          <p>Connecting to the room…</p>
          <small>If nobody has visited in a while, the server may need up to ~30 seconds to wake up.</small>
        </div>
      )}
    </div>
  );
}