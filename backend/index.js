import express from "express";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import axios from "axios";
import { randomInt } from "crypto";

const app = express();
const server = http.createServer(app);

// Self-ping to keep Render awake
const url = `https://real-code-editor-4yx6.onrender.com/`;
const interval = 30000;

function reloadWebsite() {
  axios
    .get(url)
    .then((response) => console.log(`Reloaded: ${response.status}`))
    .catch((error) => console.error(`Error reloading:`, error.message));
}
setInterval(reloadWebsite, interval);

const io = new Server(server, { cors: { origin: "*" }, maxHttpBufferSize: 5e5 });

const MAX_ELEMENTS = 5000;
const MAX_IMAGES = 15;
const MAX_USERS = 25;
const MAX_HISTORY = 4000;
const EMPTY_TTL = 60_000;
const PALETTE = ["#e8542b", "#2f6fed", "#17a34a", "#d99a06", "#c026d3", "#0891b2", "#e11d48", "#7c3aed"];
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REACTIONS = ["👍", "🎉", "❤️", "👀"];
const rooms = new Map();

const newRoomId = () => {
  let id;
  do id = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  while (rooms.has(id));
  return id;
};
const clean = (v, n) => String(v ?? "").trim().slice(0, n);
// timer is sent as "time left", so it never depends on client clocks
const clockView = (r) => (r.clock ? { left: Math.max(0, r.clock.endsAt - Date.now()) } : null);

// Board history for the replay feature. Consecutive updates to the same
// element are coalesced; image data is stored once, then stripped.
const record = (r, e) => {
  const h = r.history, last = h[h.length - 1];
  if (e.k === "up") {
    const el = e.el;
    if (el.type === "image") {
      if (r.imgSeen.has(el.id)) e = { ...e, el: { ...el, src: undefined } };
      else r.imgSeen.add(el.id);
    } else if (last && last.k === "up" && last.el.id === el.id) {
      last.el = el;
      return;
    }
  }
  h.push({ ...e, t: Date.now() });
  if (h.length > MAX_HISTORY) h.shift();
};

// Token bucket per socket: ~100 events/s sustained, bursts up to 150
const allow = (socket) => {
  const now = Date.now();
  const b = (socket.data.bucket ??= { t: 150, last: now });
  b.t = Math.min(150, b.t + (now - b.last) * 0.1);
  b.last = now;
  if (b.t < 1) return false;
  b.t -= 1;
  return true;
};

io.on("connection", (socket) => {
  console.log("User Connected", socket.id);
  let roomId = null;
  let user = null;

  const leave = () => {
    const id = roomId;
    const r = rooms.get(id);
    roomId = null;
    if (!r) return;
    r.users = r.users.filter((u) => u.socketId !== socket.id);
    if (r.host === socket.id) r.host = r.users[0]?.socketId ?? null;
    socket.leave(id);
    io.to(id).emit("presence", { users: r.users, host: r.host });
    io.to(id).emit("cursorLeave", socket.id);
    if (user) socket.to(id).emit("notification", `${user.userName} left`);
    if (!r.users.length) {
      r.timer = setTimeout(() => {
        if (rooms.get(id) === r && !r.users.length) rooms.delete(id);
      }, EMPTY_TTL);
    }
  };

  socket.on("join", (p = {}, ack = () => {}) => {
    const name = clean(p.userName, 20);
    if (!name) return ack({ ok: false, error: "Enter a display name." });
    if (roomId) leave();

    let r;
    let id = clean(p.roomId, 8).toUpperCase();
    if (p.create) {
      id = newRoomId();
      r = {
        id, name: clean(p.roomName, 40) || "Untitled board", host: null, users: [], elements: [], messages: [],
        timer: null, locked: false, clock: null, history: [], imgSeen: new Set(),
      };
      rooms.set(id, r);
    } else {
      r = rooms.get(id);
      if (!r) return ack({ ok: false, error: "That room doesn't exist or has ended. Check the ID, or create a new room." });
      if (r.locked && r.users.length) return ack({ ok: false, error: "The host has locked this room." });
    }
    if (r.users.length >= MAX_USERS) return ack({ ok: false, error: "This room is full." });

    clearTimeout(r.timer);
    const color = PALETTE.find((c) => !r.users.some((u) => u.color === c)) || PALETTE[r.users.length % PALETTE.length];
    user = { socketId: socket.id, userName: name, color, peerId: null };
    r.users.push(user);
    if (!r.host) r.host = socket.id;

    roomId = id;
    socket.join(id);
    io.to(id).emit("presence", { users: r.users, host: r.host });
    socket.to(id).emit("notification", `${name} joined`);
    ack({
      ok: true, roomId: id, roomName: r.name, you: user, users: r.users, host: r.host,
      elements: r.elements, messages: r.messages, locked: r.locked, timer: clockView(r),
    });
  });

  // every room event is scoped to the socket's OWN room and rate limited
  const onRoom = (event, fn) =>
    socket.on(event, (payload = {}) => {
      const r = rooms.get(roomId);
      if (!r || !allow(socket)) return;
      fn(r, payload);
    });

  onRoom("elementUpsert", (r, { element }) => {
    if (!element || typeof element.id !== "string" || element.id.length > 30) return;
    const img = element.type === "image";
    if (img && (typeof element.src !== "string" || !element.src.startsWith("data:image/"))) return;
    if (JSON.stringify(element).length > (img ? 300_000 : 100_000)) return;
    const i = r.elements.findIndex((e) => e.id === element.id);
    if (i >= 0) r.elements[i] = element; // last-write-wins by element id
    else if (r.elements.length >= MAX_ELEMENTS) return;
    else if (img && r.elements.filter((e) => e.type === "image").length >= MAX_IMAGES) return;
    else r.elements.push(element);
    record(r, { k: "up", el: element });
    socket.to(roomId).emit("elementUpsert", element);
  });

  onRoom("elementsDelete", (r, { ids }) => {
    if (!Array.isArray(ids)) return;
    const gone = new Set(ids.slice(0, 500));
    r.elements = r.elements.filter((e) => !gone.has(e.id));
    record(r, { k: "del", ids: [...gone] });
    socket.to(roomId).emit("elementsDelete", [...gone]);
  });

  onRoom("boardClear", (r) => {
    if (r.host !== socket.id) return; // host only
    r.elements = [];
    record(r, { k: "clear" });
    socket.to(roomId).emit("boardClear");
  });

  onRoom("cursorMove", (r, { x, y }) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    socket.volatile.to(roomId).emit("cursorMove", { id: socket.id, x, y, userName: user.userName });
  });

  onRoom("laser", (r, { x, y }) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    socket.volatile.to(roomId).emit("laser", { id: socket.id, x, y });
  });

  onRoom("viewport", (r, { cx, cy, s }) => {
    if (![cx, cy, s].every(Number.isFinite)) return;
    socket.volatile.to(roomId).emit("viewport", { id: socket.id, cx, cy, s });
  });

  onRoom("reaction", (r, { emoji }) => {
    if (REACTIONS.includes(emoji)) io.to(roomId).emit("reaction", { id: socket.id, emoji });
  });

  onRoom("chat", (r, { text }) => {
    const t = clean(text, 300);
    if (!t) return;
    const msg = { id: `${Date.now()}-${socket.id.slice(0, 4)}`, name: user.userName, color: user.color, text: t };
    r.messages.push(msg);
    if (r.messages.length > 50) r.messages.shift();
    io.to(roomId).emit("chat", msg);
  });

  // voice: the server only brokers PeerJS ids, audio goes peer-to-peer
  onRoom("voice", (r, { peerId }) => {
    user.peerId = typeof peerId === "string" ? peerId.slice(0, 64) : null;
    io.to(roomId).emit("presence", { users: r.users, host: r.host });
  });

  // host controls
  onRoom("lock", (r, { locked }) => {
    if (r.host !== socket.id) return;
    r.locked = !!locked;
    io.to(roomId).emit("locked", r.locked);
  });

  onRoom("kick", (r, { id }) => {
    if (r.host !== socket.id || id === socket.id) return;
    const t = io.sockets.sockets.get(id);
    if (!t || !r.users.some((u) => u.socketId === id)) return;
    t.emit("kicked");
    t.disconnect(true);
  });

  onRoom("timer", (r, { action, seconds }) => {
    if (r.host !== socket.id) return;
    r.clock = action === "start" ? { endsAt: Date.now() + Math.max(10, Math.min(3600, Number(seconds) || 300)) * 1000 } : null;
    io.to(roomId).emit("timer", clockView(r));
  });

  socket.on("history", (_, ack) => {
    const r = rooms.get(roomId);
    if (r && typeof ack === "function") ack(r.history);
  });
  socket.on("pingCheck", (_, ack) => typeof ack === "function" && ack());

  socket.on("leaveRoom", leave);
  socket.on("disconnect", () => {
    leave();
    console.log("User Disconnected");
  });
});

const port = process.env.PORT || 5000;
const __dirname = path.resolve();

app.use(express.static(path.join(__dirname, "/frontend/dist")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"));
});

server.listen(port, () => {
  console.log(`server is working on port ${port}`);
});