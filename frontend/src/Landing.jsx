import { useState, useEffect, useRef } from "react";
import "./Landing.css";

const REPO = "https://github.com/AkshatPandey2006/Real_Code_Editor";
const CREATOR = {
  name: "Akshat Pandey",
  role: "B.Tech CSE '27 · Full Stack Developer & Competitive Programmer",
  avatar: "https://github.com/AkshatPandey2006.png",
  portfolio: "#top",
  linkedin: "https://www.linkedin.com/in/akshatpandey2006/",
  github: "https://github.com/AkshatPandey2006",
};

const NAV = [
  ["Product", "#product"],
  ["How it works", "#how"],
  ["Architecture", "#architecture"],
  ["Stack", "#stack"],
  ["FAQ", "#faq"],
];

const ICON = {
  select: "M5 3l14 7-6 2-2 6z",
  pen: "M4 20l4-1 11-11-3-3L5 16z",
  rect: "M4 6h16v12H4z",
  ellipse: "M3 12a9 6 0 1018 0 9 6 0 10-18 0",
  arrow: "M5 19L19 5M10 5h9v9",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  laser: "M12 3v4M12 17v4M3 12h4M17 12h4M12 12h.01",
  sun: "M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z",
};
const Ico = ({ n, s = 16 }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={ICON[n]} />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const Logo = ({ size = 22 }) => (
  <svg className="slogo" viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
    <rect x="2" y="2" width="24" height="24" rx="7" fill="url(#srGrad)" />
    <path d="M9.5 18.5l1.1-3.9 7.6-7.6a1.5 1.5 0 012.1 2.1l-7.6 7.6-3.2.8z" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.5 21h11" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6" strokeLinecap="round" />
    <defs>
      <linearGradient id="srGrad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f0693f" />
        <stop offset="65%" stopColor="#e8542b" />
        <stop offset="100%" stopColor="#c93d17" />
      </linearGradient>
    </defs>
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Content                                                           */
/* ------------------------------------------------------------------ */

const STACK_STRIP = ["React 18", "Vite", "Socket.IO", "Node.js", "Express", "Canvas 2D", "WebRTC", "PeerJS"];

const STATS = [
  ["25", "people per room"],
  ["5,000", "elements per board"],
  ["~1B", "possible room IDs"],
  ["~25/s", "cursor updates, throttled"],
  ["0", "accounts or installs"],
];

const ALSO = [
  "Follow mode", "Live chat", "Laser pointer", "Sticky notes", "Paste or drop images", "PNG export",
  "Dark mode", "Minimap", "Multi-select", "Resize handles", "Undo", "Keyboard shortcuts", "Room timer", "Invite links",
];

const STEPS = [
  ["01", "Create a room", "The server mints a 6-character room ID from an and checks it against every live room before handing it back."],
  ["02", "Share the link", "Send the invite link or the ID. Teammates join in one click with a display name, no account, no install."],
  ["03", "Draw, talk, decide", "Strokes, cursors, chat and voice all run live. The host can run a timer, lock the room, and replay."],
];

const CASES = [
  ["System design interviews", "Whiteboard architecture with a candidate, talk over voice, and replay the session afterwards to review how they reasoned."],
  ["Retros and workshops", "Sticky notes, chat and a countdown timer on one shared surface, in place of a slide deck nobody edits."],
  ["Teaching and tutoring", "Draw the diagram while you explain it. Students follow your viewport so nobody gets lost on a big canvas."],
];

const LAYERS = [
  ["Frontend", "var(--acc)", [
    ["React 18", "UI shell, panels, HUD. session state and overall frontend"],
    ["Vite 5", "Dev server and production bundling made easy"],
    ["Canvas 2D", "Hand-written renderer, hit-testing and pan/zoom. No drawing library"],
  ]],
  ["Realtime", "var(--blue)", [
    ["Socket.IO 4", "WebSocket transport with long-polling fallback"],
    ["Rooms and acks", "One room per board, ack callbacks for join and history"],
    ["Volatile emits", "Cursor, laser and viewport events that are dropped under load"],
  ]],
  ["Backend", "var(--green)", [
    ["Node.js and Express", "ES modules, one process, serves the API and the built app"],
    ["In-memory state", "Room Map with elements, chat, history and clock"],
    ["crypto.randomInt", "Cryptographically random room IDs every single time"],
  ]],
  ["Voice", "#c026d3", [
    ["WebRTC", "Peer-to-peer audio, never routed through the server"],
    ["PeerJS", "Signaling and connection management"],
    ["getUserMedia", "Echo cancellation and noise suppression enabled"],
  ]],
];

const TRADEOFFS = [
  ["In-memory rooms, not a database", "Reads and writes are instant and there is nothing to provision. The cost is that boards are ephemeral: a room is deleted 60 seconds after the last person leaves, which is why PNG export is a first-class feature. Snapshotting to Redis or Postgres is the natural next step."],
  ["Last-write-wins, not CRDTs", "Every shape is an atomic element keyed by id, so two people drawing never conflict. Simultaneous edits to the same element resolve to the latest write. If text were co-edited character by character, a CRDT would earn its complexity. Here it would not."],
  ["Peer-to-peer voice, not a media server", "No SFU to run or pay for, and audio latency is as low as the network allows. A full mesh grows quadratically with speakers, which is fine for small rooms. Past that, an SFU is the right tool."],
  ["A custom renderer, not a canvas library", "Owning the render loop means exact control over hit-testing, selection handles, minimap, replay and export, all from the same drawing code. The tradeoff is writing the geometry yourself."],
];

const FAQ = [
  ["Do I need an account?", "No. Pick a display name, create a room, share the link."],
  ["Is my board saved?", "No. Rooms live in server memory and are removed about a minute after the last person leaves. Export a PNG before you go, or use replay while the room is open."],
  ["Can two rooms ever get the same ID?", "No. The server generates IDs and re-rolls on collision. Joining an ID that does not exist fails instead of silently creating a room."],
  ["Can anyone with the ID join?", "Yes, so treat the ID like a link. The host can lock the room to stop new joins, or remove someone from it. Rooms hold up to 25 people."],
  ["How does voice work? Is audio recorded?", "Audio goes directly between browsers over WebRTC. It never touches the Sketchroom server, and nothing is recorded. The server only shares peer IDs so browsers can find each other."],
  ["Why is the first load sometimes slow?", "The app runs on a free hosting tier that sleeps when idle. The first visit can take a few seconds while it wakes up."],
];

const PROTOCOL = [
  ["join", "client", "{ roomId | create, userName }", "Ack returns the full board, users, chat and timer so late joiners are in sync"],
  ["elementUpsert", "both", "{ element }", "Create or update a shape by id. Last write wins"],
  ["elementsDelete", "both", "{ ids }", "Batched deletes, capped at 500 per event"],
  ["boardClear", "host", "none", "Host only, enforced on the server"],
  ["cursorMove", "volatile", "{ x, y }", "World coordinates, so cursors stay put when others pan or zoom"],
  ["laser", "volatile", "{ x, y }", "Fading pointer trail, never queued"],
  ["viewport", "volatile", "{ cx, cy, s }", "Powers follow mode: one person drives everyone's camera"],
  ["chat", "both", "{ text }", "300 characters per message, last 50 kept per room"],
  ["voice", "client", "{ peerId }", "Publishes your PeerJS id through room presence"],
  ["lock / kick / timer", "host", "{ locked | id | action }", "Host-only room controls"],
  ["history", "client", "ack(list)", "Fetches the replay log"],
];

const DEEP = [
  {
    id: "sync",
    tab: "Realtime sync",
    title: "Element-based sync that stays fast under load",
    brief: "Each shape has an id and updates locally right away, throttling drag emits to 40 ms with a final send on release while dropping stale volatile packets under load.",
    points: ["Last-write-wins upserts by id", "40 ms drag throttle + release flush", "Full board in join ack"],
    file: "backend/index.js",
    code: `onRoom("elementUpsert", (r, { element }) => {
  if (!element || typeof element.id !== "string") return;
  if (JSON.stringify(element).length > 100_000) return;

  const i = r.elements.findIndex((e) => e.id === element.id);
  if (i >= 0) r.elements[i] = element;      // last-write-wins by id
  else r.elements.push(element);

  record(r, { k: "up", el: element });      // feeds replay
  socket.to(roomId).emit("elementUpsert", element);
});`,
  },
  {
    id: "render",
    tab: "Canvas engine",
    title: "A renderer written from scratch",
    brief: "One DPR-aware pan/zoom matrix renders world-space shapes directly on Canvas 2D, sharing the same draw routine across the live board, minimap, replay, and PNG export.",
    points: ["Single pan/zoom transform + DPR scaling", "Point-to-segment & ellipse hit-testing", "Quadratic stroke smoothing"],
    file: "frontend/src/draw.js",
    code: `// world -> screen is a single matrix; elements always draw in world units
ctx.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * v.x, dpr * v.y);
list.forEach((el) => drawEl(ctx, el, th.ink));

// smooth freehand strokes: curve through the midpoint of each segment
for (let i = 1; i < p.length - 1; i++)
  ctx.quadraticCurveTo(p[i][0], p[i][1],
    (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);`,
  },
  {
    id: "server",
    tab: "Rooms and safety",
    title: "Server-authoritative rooms with guardrails",
    brief: "Room membership and host actions are verified on the server, paired with crypto.randomInt room IDs and a per-socket token bucket (~100/s, burst 150).",
    points: ["Server-checked host permissions", "Token bucket (~100/s, burst 150)", "Room & payload size caps"],
    file: "backend/index.js",
    code: `// ~100 events/s sustained, bursts up to 150
const allow = (socket) => {
  const now = Date.now();
  const b = (socket.data.bucket ??= { t: 150, last: now });
  b.t = Math.min(150, b.t + (now - b.last) * 0.1);
  b.last = now;
  if (b.t < 1) return false;
  b.t -= 1;
  return true;
};`,
  },
  {
    id: "voice",
    tab: "Voice",
    title: "Peer-to-peer voice, brokered by the room",
    brief: "WebRTC audio streams directly between browsers via PeerJS with echo cancellation enabled, using smaller peer IDs to initiate calls so two peers never dial at once.",
    points: ["Direct P2P audio (no server relay)", "Smaller-ID dialer avoids glare", "Echo cancellation & mute"],
    file: "frontend/src/Board.jsx",
    code: `// the peer with the smaller id places the call,
// so two people never dial each other at once
list.forEach((u) => {
  if (!u.peerId || u.socketId === meId.current) return;
  if (v.calls[u.peerId] || v.peer.id > u.peerId) return;
  attach(v.peer.call(u.peerId, v.stream));
});`,
  },
  {
    id: "replay",
    tab: "Replay",
    title: "Replay any board, from the first stroke",
    brief: "Consecutive edits to the same element coalesce into one log entry (up to 4,000), letting replay rebuild any moment as a pure function of the log and index.",
    points: ["Coalesced log up to 4,000 entries", "Pure stateAt(log, index) rebuild", "Play, pause & scrub timeline"],
    file: "frontend/src/Board.jsx",
    code: `// rebuild the board as it looked after the first \`i\` log entries
const stateAt = (list, i) => {
  const m = new Map();
  for (let k = 0; k < i; k++) {
    const e = list[k];
    if (e.k === "up") m.set(e.el.id, e.el);
    else if (e.k === "del") e.ids.forEach((id) => m.delete(id));
    else m.clear();
  }
  return [...m.values()];
};`,
  },
];

/* ------------------------------------------------------------------ */
/*  Small visuals                                                     */
/* ------------------------------------------------------------------ */

const Cur = ({ color, name, className }) => (
  <div className={`lcur ${className || ""}`}>
    <svg width="16" height="16" viewBox="0 0 24 24"><path d="M3 2l17 8-7 2-3 7z" fill={color} /></svg>
    <span style={{ background: color }}>{name}</span>
  </div>
);

function Mock() {
  return (
    <div className="mock" aria-hidden="true">
      <div className="mock-bar">
        <div className="mock-dots"><i /><i /><i /></div>
        <div className="mock-title"><Logo size={16} /><span>Sketchroom · Checkout service</span></div>
        <div className="mock-right">
          <span className="mock-timer">08:42</span>
          <div className="mock-av">
            <b style={{ background: "#e8542b" }}>P</b><b style={{ background: "#2f6fed" }}>M</b><b style={{ background: "#17a34a" }}>J</b>
          </div>
          <span className="mock-share">Invite</span>
        </div>
      </div>
      <div className="mock-body">
        <div className="mock-tools">
          {["select", "pen", "rect", "ellipse", "arrow", "note", "text", "laser"].map((t, i) => (
            <span key={t} className={i === 1 ? "on" : ""}><Ico n={t} /></span>
          ))}
        </div>
        <div className="mock-canvas">
          <svg viewBox="0 0 640 380" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" stroke="#1b1b1f">
            <rect x="40" y="160" width="120" height="64" rx="12" />
            <rect x="260" y="160" width="120" height="64" rx="12" />
            <rect x="260" y="44" width="120" height="58" rx="12" stroke="#e8542b" fill="#e8542b" fillOpacity=".08" />
            <ellipse cx="540" cy="192" rx="66" ry="38" stroke="#2f6fed" />
            <path d="M160 192h92m-10-8l10 8-10 8M380 192h94m-10-8l10 8-10 8M320 160v-50m-7 10l7-10 7 10" />
            <path d="M46 300c46-30 92 22 150-4s82 22 128-8" stroke="#17a34a" strokeWidth="3.5" />
            <g stroke="none" fill="#1b1b1f" fontSize="15" fontFamily="Inter, sans-serif" textAnchor="middle">
              <text x="100" y="198">Client</text><text x="320" y="198">API</text><text x="320" y="78">Cache</text><text x="540" y="197">Postgres</text>
            </g>
          </svg>
          <div className="sticky" style={{ left: "6%", top: "9%", background: "#fde68a" }}>Cache reads?</div>
          <div className="sticky" style={{ right: "5%", top: "10%", background: "#b9d0fb", transform: "rotate(2deg)" }}>Retry + backoff</div>
          <div className="sticky" style={{ right: "24%", bottom: "9%", background: "#a7e8bf" }}>Rate limit here</div>
          <Cur color="#e8542b" name="Priya" className="c1" />
          <Cur color="#2f6fed" name="Marcus" className="c2" />
          <Cur color="#17a34a" name="Jun" className="c3" />
          <div className="mock-chat"><b style={{ color: "#2f6fed" }}>Marcus</b> Shard by user id?</div>
          <div className="mock-zoom">− 100% +</div>
          <div className="mock-mini"><i /></div>
        </div>
      </div>
    </div>
  );
}

function StartCard({ initialRoom, notice, onEnter }) {
  const [mode, setMode] = useState(initialRoom ? "join" : "create");
  const [room, setRoom] = useState(initialRoom);
  const [name, setName] = useState(localStorage.getItem("sr_name") || "");
  const [title, setTitle] = useState("");
  const ok = name.trim() && (mode === "create" || room.length === 6);

  const submit = (e) => {
    e.preventDefault();
    if (!ok) return;
    localStorage.setItem("sr_name", name.trim());
    onEnter(mode === "create" ? { create: true, userName: name.trim(), roomName: title.trim() } : { roomId: room, userName: name.trim() });
  };

  return (
    <form className="start" id="start" onSubmit={submit}>
      <div className="seg">
        <button type="button" className={mode === "create" ? "on" : ""} onClick={() => setMode("create")}>New room</button>
        <button type="button" className={mode === "join" ? "on" : ""} onClick={() => setMode("join")}>Join a room</button>
      </div>
      {notice && <div className="err">{notice}</div>}
      <div className="fields">
        <div>
          <label>Your name</label>
          <input value={name} onChange={(e) => setName(e.target.value.slice(0, 20))} placeholder="e.g. Akshat" />
        </div>
        {mode === "create" ? (
          <div>
            <label>Board name <span>optional</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 40))} placeholder="e.g. Checkout design" />
          </div>
        ) : (
          <div>
            <label>Room ID</label>
            <input className="mono" value={room} onChange={(e) => setRoom(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} placeholder="6 characters" />
          </div>
        )}
      </div>
      <button className="btn primary go" disabled={!ok}>{mode === "create" ? "Create room" : "Join room"} <Arrow /></button>
      <p className="fine">Free. No sign-up. Boards live in memory and disappear shortly after everyone leaves.</p>
    </form>
  );
}

function VisCursors() {
  return (
    <div className="vis vis-cursors">
      <svg viewBox="0 0 300 120" fill="none" strokeLinecap="round" strokeWidth="3">
        <path d="M20 90c30-60 60 30 100-20s60-30 90-10" stroke="#e8542b" />
        <path d="M40 30c40 20 70-10 110 10" stroke="#2f6fed" />
      </svg>
      <Cur color="#e8542b" name="Priya" className="v1" />
      <Cur color="#2f6fed" name="Marcus" className="v2" />
    </div>
  );
}
function VisCanvas() {
  return (
    <div className="vis vis-canvas">
      <div className="vz">− <b>100%</b> +</div>
      <div className="vm"><i /></div>
    </div>
  );
}
function VisVoice() {
  return (
    <div className="vis vis-voice">
      {[["P", "#e8542b", 1], ["M", "#2f6fed", 2], ["J", "#17a34a", 3]].map(([l, c, k]) => (
        <div key={l} className="vrow">
          <b style={{ background: c }}>{l}</b>
          <span className={`bars b${k}`}><i /><i /><i /><i /><i /></span>
        </div>
      ))}
    </div>
  );
}
function VisReplay() {
  return (
    <div className="vis vis-replay">
      <div className="rplay"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 5l12 7-12 7z" /></svg></div>
      <div className="rtrack"><i /><u /></div>
      <small>0:47</small>
    </div>
  );
}
function VisHost() {
  return (
    <div className="vis vis-host">
      <div><span>Lock room</span><em>On</em></div>
      <div><span>Timer</span><em>10:00</em></div>
      <div><span>Remove Jun</span><em>×</em></div>
    </div>
  );
}
function VisCollab() {
  return (
    <div className="vis vis-collab">
      <div className="vchat-list">
        <div className="vmsg"><b style={{ color: "#e8542b" }}>Priya</b><span>Following your viewport now</span></div>
        <div className="vmsg"><b style={{ color: "#2f6fed" }}>Marcus</b><span>Let&apos;s add a cache before Postgres</span></div>
      </div>
      <div className="vfollow-pill"><i /><span>Follow mode · synced at 125%</span></div>
    </div>
  );
}
function VisTools() {
  return (
    <div className="vis vis-tools">
      {[["V", "select"], ["P", "pen"], ["R", "rect"], ["O", "ellipse"], ["A", "arrow"], ["N", "note"], ["T", "text"], ["K", "laser"]].map(([k, n]) => (
        <span key={k}><Ico n={n} /><kbd>{k}</kbd></span>
      ))}
    </div>
  );
}

function Architecture() {
  return (
    <svg className="archsvg" viewBox="0 0 880 390" fill="none" role="img" aria-label="Architecture: two browser clients connect to a Node and Socket.IO server over WebSockets, and to each other over WebRTC for voice">
      <g className="a-box">
        <rect x="16" y="70" width="216" height="196" rx="14" />
        <text x="32" y="98" className="a-h">Browser (Client A)</text>
        <rect x="32" y="112" width="184" height="36" rx="8" className="a-in" />
        <text x="44" y="135" className="a-t">Canvas 2D &amp; Tools</text>
        <rect x="32" y="156" width="184" height="36" rx="8" className="a-in" />
        <text x="44" y="179" className="a-t">Board State &amp; Replay</text>
        <rect x="32" y="200" width="184" height="36" rx="8" className="a-in" />
        <text x="44" y="223" className="a-t">WebRTC Voice (PeerJS)</text>
      </g>

      <g className="a-box a-srv">
        <rect x="332" y="16" width="216" height="196" rx="14" />
        <text x="348" y="44" className="a-h">Node.js · Socket.IO</text>
        <rect x="348" y="58" width="184" height="36" rx="8" className="a-in" />
        <text x="360" y="81" className="a-t">Rooms Map (live state)</text>
        <rect x="348" y="102" width="184" height="36" rx="8" className="a-in" />
        <text x="360" y="125" className="a-t">Rate Limiter &amp; Caps</text>
        <rect x="348" y="146" width="184" height="36" rx="8" className="a-in" />
        <text x="360" y="169" className="a-t">History Log (replay)</text>
      </g>

      <g className="a-box">
        <rect x="648" y="70" width="216" height="196" rx="14" />
        <text x="664" y="98" className="a-h">Browser (Client B)</text>
        <rect x="664" y="112" width="184" height="36" rx="8" className="a-in" />
        <text x="676" y="135" className="a-t">Canvas 2D &amp; Tools</text>
        <rect x="664" y="156" width="184" height="36" rx="8" className="a-in" />
        <text x="676" y="179" className="a-t">Board State &amp; Replay</text>
        <rect x="664" y="200" width="184" height="36" rx="8" className="a-in" />
        <text x="676" y="223" className="a-t">WebRTC Voice (PeerJS)</text>
      </g>

      <path className="a-flow" d="M232 130 L332 86" />
      <text x="282" y="92" className="a-cap" textAnchor="middle">upsert / ack</text>

      <path className="a-vol" d="M232 174 L332 134" />
      <text x="282" y="174" className="a-cap-b" textAnchor="middle">volatile</text>

      <path className="a-flow" d="M548 86 L648 130" />
      <text x="598" y="92" className="a-cap" textAnchor="middle">broadcast</text>

      <path className="a-vol" d="M548 134 L648 174" />
      <text x="598" y="174" className="a-cap-b" textAnchor="middle">cursor/laser</text>

      <path className="a-p2p" d="M124 266 C124 344 756 344 756 266" />
      <rect x="290" y="324" width="300" height="44" rx="11" className="a-pill" />
      <text x="440" y="351" className="a-voice" textAnchor="middle">WebRTC Voice · Peer-to-Peer</text>
    </svg>
  );
}

function CreatorCard() {
  return (
    <section className="sec creator-sec" id="creator">
      <div className="wrap">
        <div className="creator-card rv">
          <div className="creator-left">
            <div>
              <span className="creator-tag">Built by</span>
              <h3>{CREATOR.name}</h3>
            </div>
          </div>
          <div className="creator-links">
            <a className="btn primary" href={CREATOR.portfolio}>Portfolio</a>
            <a className="btn ghost" href={CREATOR.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
            <a className="btn ghost" href={CREATOR.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                              */
/* ------------------------------------------------------------------ */

export default function Landing({ initialRoom, notice, onEnter }) {
  const root = useRef(null);
  const [tab, setTab] = useState("sync");
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("sr_theme");
      if (saved === "dark" || saved === "light") return saved;
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const deep = DEEP.find((d) => d.id === tab);

  useEffect(() => {
    try {
      localStorage.setItem("sr_theme", theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("anim");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    el.querySelectorAll(".rv").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <div className="land" data-theme={theme} ref={root}>
      <header className="nav">
        <div className="wrap navin">
          <a className="brand" href="#top"><Logo size={22} /><span>Sketchroom</span></a>
          <nav className="links">{NAV.map(([l, h]) => <a key={h} href={h}>{l}</a>)}</nav>
          <div className="sp" />
          <button
            type="button"
            className="btn ghost icon-btn"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            <Ico n={theme === "dark" ? "sun" : "moon"} s={16} />
          </button>
          <a className="btn ghost hide-s" href={REPO} target="_blank" rel="noreferrer">GitHub</a>
          <a className="btn primary" href="#start">Open a board</a>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-bg" aria-hidden="true" />
        <div className="wrap herowrap">
          <h1>Think together on <em>one infinite canvas.</em></h1>
          <p className="lede">Sketchroom is a real-time collaborative whiteboard with live cursors, voice, chat and replay. Open a room, send the link, start drawing.</p>
          <StartCard initialRoom={initialRoom} notice={notice} onEnter={onEnter} />
          <div className="mockwrap"><Mock /></div>
        </div>
      </section>

      <section className="strip">
        <div className="wrap">
          <p>Built from the ground up with</p>
          <div className="stripitems">{STACK_STRIP.map((s) => <span key={s}>{s}</span>)}</div>
        </div>
      </section>

      <section className="sec" id="product">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Product</div>
            <h2>Everything a team needs to <em>think out loud.</em></h2>
            <p className="sub">A toolkit that stays out of the way while the conversation happens.</p>
          </div>

          <div className="bento">
            <article className="card span2 rv"><VisCursors /><h3>Live multiplayer</h3><p>Strokes stream to everyone as you draw. Every collaborator gets a named, colored cursor, positioned so it stays put when you pan or zoom.</p></article>
            <article className="card rv"><VisCanvas /><h3>Infinite canvas</h3><p>Pan and zoom without edges. Pinch or Ctrl-scroll to zoom, hold Space to pan.</p></article>
            <article className="card rv"><VisVoice /><h3>Voice, built in</h3><p>Talk without leaving the board. Audio runs peer to peer over WebRTC, with mute.</p></article>
            <article className="card span2 rv"><VisReplay /><h3>Replay the whole session</h3><p>Scrub back to the first stroke and watch the board come together. Great for interview reviews, retros, or catching up on what you missed.</p></article>
            <article className="card rv"><VisHost /><h3>Host controls</h3><p>Lock the room, remove people, clear the board and run a countdown.</p></article>
            <article className="card span2 rv"><VisCollab /><h3>Chat &amp; follow mode</h3><p>Chat with teammates in the room or follow a presenter&apos;s viewport so everyone stays focused on the same part of the board.</p></article>
            <article className="card span3 rv"><VisTools /><h3>A complete drawing toolkit</h3><p>Pen, rectangles, ellipses, lines, arrows, text and sticky notes, plus a laser pointer, eraser, multi-select, resize handles and image paste or drop. Every tool has a single-key shortcut.</p></article>
          </div>

          <div className="also rv">
            <span>Also included</span>
            {ALSO.map((a) => <i key={a}>{a}</i>)}
          </div>
        </div>
      </section>

      <section className="statband">
        <div className="wrap statgrid">
          {STATS.map(([n, l]) => <div key={l} className="rv"><b>{n}</b><span>{l}</span></div>)}
        </div>
      </section>

      <section className="sec" id="how">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">How it works</div>
            <h2>From empty board to <em>shared</em> in seconds.</h2>
          </div>
          <div className="steps">
            {STEPS.map(([n, t, d]) => (
              <div className="step rv" key={n}><span className="stepn">{n}</span><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec dark" id="architecture">
        <div className="darkglow" aria-hidden="true" />
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Architecture</div>
            <h2>Under the hood, <em>deliberately simple.</em></h2>
            <p className="sub">One Node process owns the truth for every room. Browsers draw locally for instant feedback, sync through Socket.IO, and talk to each other directly for voice.</p>
          </div>

          <div className="archwrap rv"><Architecture /></div>

          <div className="flow rv">
            <div><b>1</b><p>You draw. The canvas updates immediately from local state, with no waiting on the network.</p></div>
            <div><b>2</b><p>The client throttles and emits an upsert for that element id. All lighting fast.</p></div>
            <div><b>3</b><p>The server validates, rate-limits, stores it in the room and logs it for replay.</p></div>
            <div><b>4</b><p>It broadcasts to everyone else in the room, and their canvases redraw.</p></div>
          </div>

          <div className="deep rv">
            <div className="tabs" role="tablist">
              {DEEP.map((d) => (
                <button key={d.id} role="tab" aria-selected={tab === d.id} className={tab === d.id ? "on" : ""} onClick={() => setTab(d.id)}>{d.tab}</button>
              ))}
            </div>
            <div className="deepbody" key={deep.id}>
              <div className="deeptext">
                <h3>{deep.title}</h3>
                <p className="deep-one">{deep.brief}</p>
                <ul>{deep.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
              <div className="codebox">
                <div className="codebar"><i /><i /><i /><span>{deep.file}</span></div>
                <pre><code>{deep.code}</code></pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Protocol</div>
            <h2>A small, <em>explicit</em> event surface.</h2>
            <p className="sub">The whole realtime API fits on one screen. Every event is scoped to the sender&apos;s own room and rate limited.</p>
          </div>
          <div className="proto rv">
            <div className="prw phead"><span>Event</span><span>From</span><span>Payload</span><span>Notes</span></div>
            {PROTOCOL.map(([e, f, p, n]) => (
              <div className="prw" key={e}>
                <code className="pev">{e}</code>
                <span><em className={`dir ${f}`}>{f}</em></span>
                <code className="ppl">{p}</code>
                <span className="pnote">{n}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec alt" id="stack">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Tech stack</div>
            <h2>Modern tools, <em>no black boxes.</em></h2>
            <p className="sub">Few dependencies, and the interesting parts are written by hand so every behavior can be explained.</p>
          </div>
          <div className="layers">
            {LAYERS.map(([name, color, items]) => (
              <div className="layer rv" key={name}>
                <div className="layerh"><i style={{ background: color }} />{name}</div>
                {items.map(([t, d]) => <div className="litem" key={t}><b>{t}</b><span>{d}</span></div>)}
              </div>
            ))}
          </div>
          <div className="deploy rv">
            <div>
              <b>Deployment</b>
              <p>A single Render service serves both the Socket.IO server and the built Vite app from one origin, so there is no CORS setup in production.</p>
            </div>
            <div>
              <b>Code quality</b>
              <p>ESLint 9 with the React and React Hooks rules, strict room scoping on every server event, and input validation on every payload.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Design decisions</div>
            <h2>Honest tradeoffs, <em>on purpose.</em></h2>
            <p className="sub">Every system is a set of choices. Here are the ones that shaped Sketchroom, and what would change at larger scale.</p>
          </div>
          <div className="trades">
            {TRADEOFFS.map(([t, d], i) => (
              <div className="trade rv" key={t}><span className="idx">0{i + 1}</span><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap">
          <div className="head rv">
            <div className="eyebrow">Use cases</div>
            <h2>Made for conversations that need <em>a picture.</em></h2>
          </div>
          <div className="steps">
            {CASES.map(([t, d]) => <div className="step rv" key={t}><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="sec" id="faq">
        <div className="wrap faqwrap">
          <div className="head rv">
            <div className="eyebrow">FAQ</div>
            <h2>Questions, <em>answered.</em></h2>
            <p className="sub">Can&apos;t find what you need? Read our GitHub.</p>
          </div>
          <div className="faq rv">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="wrap">
          <div className="ctabox rv">
            <h2>Open a board and <em>send the link.</em></h2>
            <p>It takes about ten seconds, and nobody needs an account.</p>
            <div className="ctabtns">
              <a className="btn primary lg" href="#start">Start drawing <Arrow /></a>
              <a className="btn ghost lg" href={REPO} target="_blank" rel="noreferrer">View source</a>
            </div>
          </div>
        </div>
      </section>

      <CreatorCard />

      <footer className="foot">
        <div className="wrap footin">
          <div>
            <a className="brand" href="#top"><Logo size={22} /><span>Sketchroom</span></a>
            <p>Real-time collaborative whiteboard.</p>
          </div>
          <div className="fcols">
            <div><b>Product</b><a href="#product">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a></div>
            <div><b>Engineering</b><a href="#architecture">Architecture</a><a href="#stack">Tech stack</a><a href={REPO} target="_blank" rel="noreferrer">GitHub</a></div>
          </div>
        </div>
        <div className="wrap footbot"><span>© 2026 Akshat Pandey</span><span>Open source</span></div>
      </footer>
    </div>
  );
}