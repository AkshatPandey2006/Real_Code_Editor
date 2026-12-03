<div align="center">

# ✏️ Sketchroom

### Think together on one infinite canvas.

A real-time collaborative whiteboard with live cursors, built-in voice, chat, follow mode and full session replay. **No accounts. No installs. Open a room, send the link, start drawing.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Sketchroom-e8542b?style=for-the-badge)](https://real-code-editor-4yx6.onrender.com/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![WebRTC](https://img.shields.io/badge/WebRTC-PeerJS-333333?style=flat-square&logo=webrtc&logoColor=white)](https://peerjs.com)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-17a34a?style=flat-square)](#-contributing)

[**Live Demo**](https://real-code-editor-4yx6.onrender.com/) · [**Architecture**](#-architecture) · [**Protocol**](#-realtime-protocol) · [**Contributing**](#-contributing) · [**Report a Bug**](https://github.com/AkshatPandey2006/Real_Code_Editor/issues)

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Use Cases](#-use-cases)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [How It Works](#-how-it-works)
- [Realtime Protocol](#-realtime-protocol)
- [Limits & Guardrails](#-limits--guardrails)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Deployment](#-deployment)
- [Design Decisions & Tradeoffs](#-design-decisions--tradeoffs)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [FAQ](#-faq)
- [License](#-license)
- [Author](#-author)

---

## 🚀 Overview

Sketchroom is a real-time collaborative whiteboard built for teams that need to **think out loud with a picture**: system design interviews, retros, workshops, and teaching sessions.

One Node.js process owns the truth for every room. Browsers draw locally for instant feedback, sync shapes through Socket.IO, and talk to each other directly over WebRTC for voice. The interesting parts, including the canvas renderer, hit-testing, replay engine and rate limiter, are written by hand with no drawing library and no black boxes.

| | |
|---|---|
| **Zero friction** | Pick a display name, create a room, share the link. No sign-up. |
| **Truly realtime** | Strokes stream as you draw. Cursors, laser pointer and viewport travel as volatile events that are dropped under load rather than queued. |
| **Voice built in** | Peer-to-peer audio over WebRTC. It never touches the server and is never recorded. |
| **Replayable** | Scrub back to the first stroke and watch the board come together. |

---

## ✨ Features

### Collaboration
- **Live multiplayer**: named, colored cursors positioned in world coordinates, so they stay put when anyone pans or zooms
- **Voice chat**: peer-to-peer WebRTC audio with echo cancellation, noise suppression and mute
- **Live chat**: 300 characters per message, last 50 messages kept per room
- **Follow mode**: follow a presenter's viewport so everyone stays on the same part of the board
- **Emoji reactions**: 👍 🎉 ❤️ 👀 floating over the board
- **Invite links**: join a room in one click via `?room=ABC123`

### Drawing Toolkit
- Pen with quadratic stroke smoothing, rectangles, ellipses, lines, arrows, text and sticky notes
- Laser pointer with a fading trail, eraser, multi-select and resize handles
- Paste or drop images straight onto the board
- Undo, minimap, and single-key tool shortcuts (`V` select, `P` pen, `R` rect, `O` ellipse, `A` arrow, `N` note, `T` text, `K` laser)
- Infinite canvas: pinch or Ctrl-scroll to zoom, hold Space to pan
- **PNG export** from the same drawing code that renders the live board

### Host Controls
- Lock the room to stop new joins
- Remove (kick) participants
- Clear the board (host only, enforced server-side)
- Start or stop a shared countdown timer
- Host automatically transfers to the next user if the host leaves

### Session Replay
- Every edit is logged server-side and can be rebuilt at any point in time
- Play, pause and scrub the timeline
- Great for interview reviews and retros

### Polish
- Light and dark mode (persisted, follows system preference by default)
- Responsive layout for smaller screens
- Reduced-motion friendly landing page animations

---

## 🎯 Use Cases

| Scenario | How Sketchroom helps |
|---|---|
| **System design interviews** | Whiteboard architecture with a candidate, talk over voice, replay the session afterwards to review reasoning. |
| **Retros and workshops** | Sticky notes, chat and a countdown timer on one shared surface. |
| **Teaching and tutoring** | Draw while you explain. Students follow your viewport so nobody gets lost on a big canvas. |

---

## 🧰 Tech Stack

| Layer | Technology | Role |
|---|---|---|
| **Frontend** | React 18 | UI shell, panels, HUD, session state |
| | Vite 5 | Dev server and production bundling |
| | Canvas 2D | Hand-written renderer, hit-testing, pan/zoom (no drawing library) |
| **Realtime** | Socket.IO 4 | WebSocket transport with long-polling fallback |
| | Rooms + ack callbacks | One room per board, acks for join and history |
| | Volatile emits | Cursor, laser and viewport events dropped under load |
| **Backend** | Node.js + Express | ES modules, one process serving the API and built app |
| | In-memory state | `Map` of rooms holding elements, chat, history and clock |
| | `crypto.randomInt` | Cryptographically random room IDs |
| **Voice** | WebRTC | Peer-to-peer audio, never routed through the server |
| | PeerJS | Signaling and connection management |
| | `getUserMedia` | Echo cancellation and noise suppression |
| **Tooling** | ESLint 9 | React and React Hooks rules |
| **Hosting** | Render | Single service serves Socket.IO and the built Vite app from one origin |

---

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph A["Browser (Client A)"]
        A1["Canvas 2D & Tools"]
        A2["Board State & Replay"]
        A3["WebRTC Voice (PeerJS)"]
    end

    subgraph S["Node.js + Socket.IO Server"]
        S1["Rooms Map (live state)"]
        S2["Rate Limiter & Caps"]
        S3["History Log (replay)"]
    end

    subgraph B["Browser (Client B)"]
        B1["Canvas 2D & Tools"]
        B2["Board State & Replay"]
        B3["WebRTC Voice (PeerJS)"]
    end

    A -- "upsert / ack" --> S
    A -. "volatile: cursor, laser, viewport" .-> S
    S -- "broadcast" --> B
    S -. "volatile" .-> B
    A3 <== "WebRTC audio (peer-to-peer)" ==> B3
```

**Key principle:** one Node process is the source of truth for every room. Browsers render from local state for instant feedback and reconcile through the server. Voice bypasses the server entirely.

---

## 🔄 How It Works

### Drawing a shape

```mermaid
sequenceDiagram
    participant U as You (Client A)
    participant S as Server
    participant P as Others (Client B..N)

    U->>U: Draw (canvas updates instantly from local state)
    U->>S: elementUpsert { element } (throttled ~40 ms, final send on release)
    S->>S: Validate, rate-limit, store in room, log for replay
    S-->>P: elementUpsert (broadcast to everyone else)
    P->>P: Redraw canvas
```

1. **You draw.** The canvas updates immediately from local state, with no waiting on the network.
2. **The client throttles** drag emits (~40 ms) and sends a final upsert on release.
3. **The server validates**, rate-limits, stores the element in the room and logs it for replay.
4. **The server broadcasts** to everyone else in the room, and their canvases redraw.

### Creating and joining rooms

- The server mints a **6-character room ID** from a 32-character alphabet (ambiguous characters like `0/O` and `1/I` are excluded), giving about **1 billion** possible IDs. It re-rolls on collision, so two rooms can never share an ID.
- Joining an ID that does not exist **fails** instead of silently creating a room.
- The `join` acknowledgement returns the **full board, users, chat and timer state**, so late joiners are instantly in sync.
- A room is deleted **60 seconds** after the last person leaves.

### The renderer

A single DPR-aware pan/zoom matrix maps world space to screen space. Elements always draw in world units, and the same draw routine powers the **live board, minimap, replay and PNG export**.

```js
// world -> screen is a single matrix
ctx.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * v.x, dpr * v.y);
list.forEach((el) => drawEl(ctx, el, th.ink));
```

- Point-to-segment hit-testing for pens, lines and arrows
- Ellipse hit-testing in normalized space
- Freehand strokes smoothed with quadratic curves through segment midpoints
- Images decoded once and cached, with a redraw when loading finishes

### Replay

The server keeps a coalesced history log (consecutive edits to the same element merge into one entry, up to **4,000 entries**). Any moment of the board is a pure function of the log and an index:

```js
const stateAt = (list, i) => {
  const m = new Map();
  for (let k = 0; k < i; k++) {
    const e = list[k];
    if (e.k === "up") m.set(e.el.id, e.el);
    else if (e.k === "del") e.ids.forEach((id) => m.delete(id));
    else m.clear();
  }
  return [...m.values()];
};
```

Image data is stored once in the log and stripped from later entries to keep it small.

### Voice

Audio streams directly between browsers through PeerJS. The server only shares peer IDs through room presence so browsers can find each other. To avoid two peers dialing each other at the same moment (glare), **the peer with the smaller ID places the call**.

---

## 📡 Realtime Protocol

The whole realtime API fits on one screen. Every event is scoped to the sender's **own room** and rate limited.

| Event | From | Payload | Notes |
|---|---|---|---|
| `join` | client | `{ roomId \| create, userName, roomName? }` | Ack returns full board, users, chat and timer |
| `elementUpsert` | both | `{ element }` | Create or update a shape by id. Last write wins |
| `elementsDelete` | both | `{ ids }` | Batched deletes, capped at 500 per event |
| `boardClear` | host | none | Host only, enforced on the server |
| `cursorMove` | volatile | `{ x, y }` | World coordinates |
| `laser` | volatile | `{ x, y }` | Fading pointer trail, never queued |
| `viewport` | volatile | `{ cx, cy, s }` | Powers follow mode |
| `reaction` | both | `{ emoji }` | Whitelisted: 👍 🎉 ❤️ 👀 |
| `chat` | both | `{ text }` | 300 chars per message, last 50 kept per room |
| `voice` | client | `{ peerId }` | Publishes your PeerJS id through room presence |
| `lock` | host | `{ locked }` | Stops new joins |
| `kick` | host | `{ id }` | Removes a participant |
| `timer` | host | `{ action, seconds }` | `start` (10 s to 3600 s, default 300 s) or stop. Sent as "time left", so it never depends on client clocks |
| `history` | client | `ack(list)` | Fetches the replay log |
| `pingCheck` | client | `ack()` | Latency check |
| `leaveRoom` | client | none | Leave the current room |

**Server-emitted:** `presence`, `cursorLeave`, `notification`, `locked`, `kicked`.

---

## 🛡 Limits & Guardrails

| Guardrail | Value |
|---|---|
| Users per room | 25 |
| Elements per board | 5,000 |
| Images per board | 15 |
| Element payload size | 100 KB (300 KB for images, must be `data:image/` URLs) |
| Socket buffer size | 500 KB |
| Delete batch size | 500 ids |
| Chat | 300 chars/message, last 50 kept |
| Replay history | 4,000 coalesced entries |
| Display name / room name | 20 / 40 chars |
| Empty-room TTL | 60 seconds |
| Rate limit | Per-socket token bucket, ~100 events/s sustained, burst 150 |

Additional protections:

- **Server-authoritative host actions**: `boardClear`, `lock`, `kick` and `timer` are verified against the host socket id on the server
- **Strict room scoping**: every event is applied only to the sender's own room
- **Input validation** on every payload (types, finite numbers, id length, emoji whitelist)
- **Cryptographic room IDs** via `crypto.randomInt`

> ⚠️ Anyone with a room ID can join, so treat the ID like a link. Hosts can lock the room or remove participants.

---

## 📁 Project Structure

```
Real_Code_Editor/
├── backend/
│   └── index.js            # Express + Socket.IO server, rooms, history, rate limiter
├── frontend/
│   ├── index.html          # Entry HTML, fonts, meta tags
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx        # React entry
│       ├── App.jsx         # Switches between Landing and Board
│       ├── Landing.jsx     # Marketing / start page, create & join form
│       ├── Landing.css
│       ├── Board.jsx       # Whiteboard UI, socket wiring, voice, replay
│       ├── draw.js         # Renderer, hit-testing, bounds, scaling helpers
│       └── App.css         # Board and HUD styles
└── README.md
```

---

## ⚡ Getting Started

### Prerequisites

- **Node.js 18+** and **npm**
- A modern browser (Chrome, Edge, Firefox, Safari) with microphone access if you want voice

### 1. Clone the repository

```bash
git clone https://github.com/AkshatPandey2006/Real_Code_Editor.git
cd Real_Code_Editor
```

### 2. Install dependencies

```bash
# backend (from the project root or the backend folder, wherever its package.json lives)
npm install

# frontend
cd frontend
npm install
```

### 3. Build the frontend

```bash
cd frontend
npm run build
```

### 4. Start the server

```bash
node backend/index.js
```

Open **http://localhost:5000**. The Express server serves the built app from `frontend/dist` and the Socket.IO endpoint from the same origin, so there is no CORS setup needed.

### Frontend development with hot reload

```bash
cd frontend
npm run dev
```

Run the backend in a second terminal as above. Make sure the Socket.IO client in `Board.jsx` points at your backend (`http://localhost:5000`) when running the Vite dev server on its own port.

### Available frontend scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `frontend/dist` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Port the server listens on |

---

## ☁️ Deployment

Sketchroom deploys as a **single service**: one Node process serves both the Socket.IO server and the built Vite app, so there is one origin and no CORS configuration in production.

**Render (current setup)**

1. Create a new **Web Service** from this repository.
2. Build command: install dependencies and run the frontend build so `frontend/dist` exists.
3. Start command: `node backend/index.js`
4. Render supplies `PORT` automatically.

**Free tier note:** the server includes a small self-ping that hits the deployed URL every 30 seconds to keep a free Render instance awake. If you fork this project, update the `url` constant in `backend/index.js` to your own deployment URL (or remove the self-ping if you are on a plan that does not sleep). The first visit on a sleeping instance can still take a few seconds.

---

## ⚖️ Design Decisions & Tradeoffs

Every system is a set of choices. These are the ones that shaped Sketchroom, and what would change at larger scale.

**1. In-memory rooms, not a database**
Reads and writes are instant and there is nothing to provision. The cost is that boards are ephemeral: a room is deleted 60 seconds after the last person leaves, which is why PNG export is a first-class feature. *Next step:* snapshot to Redis or Postgres.

**2. Last-write-wins, not CRDTs**
Every shape is an atomic element keyed by id, so two people drawing never conflict. Simultaneous edits to the same element resolve to the latest write. If text were co-edited character by character, a CRDT would earn its complexity. Here it would not.

**3. Peer-to-peer voice, not a media server**
No SFU to run or pay for, and audio latency is as low as the network allows. A full mesh grows quadratically with speakers, which is fine for small rooms. Past that, an SFU is the right tool.

**4. A custom renderer, not a canvas library**
Owning the render loop means exact control over hit-testing, selection handles, minimap, replay and export, all from the same drawing code. The tradeoff is writing the geometry yourself.

**5. Single process, no horizontal scaling (yet)**
Room state lives in one process's memory. Scaling out would require the Socket.IO Redis adapter plus shared room state.

---

## 🗺 Roadmap

- [ ] Persistent boards (Redis / Postgres snapshots)
- [ ] Optional accounts and saved boards
- [ ] Horizontal scaling with the Socket.IO Redis adapter
- [ ] SFU-based voice for larger rooms
- [ ] Export to SVG and PDF
- [ ] Shape connectors and snapping
- [ ] Per-room permissions (view-only mode)
- [ ] Mobile-first touch gestures
- [ ] Automated tests (unit tests for `draw.js`, integration tests for the socket protocol)

Have an idea? [Open an issue](https://github.com/AkshatPandey2006/Real_Code_Editor/issues) and let's talk.

---

## 🤝 Contributing

Contributions of all sizes are welcome: bug reports, docs, features, and performance work.

### Workflow

1. **Fork** the repository
2. **Create a branch** from `main`
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. **Make your changes** and keep commits focused
4. **Lint** your code
   ```bash
   cd frontend && npm run lint
   ```
5. **Test manually** with at least two browser tabs in the same room (and voice if you touched it)
6. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/)
   ```bash
   git commit -m "feat: add SVG export"
   ```
7. **Push** and open a **Pull Request** describing what changed and why, with screenshots or a short clip for UI changes

### Branch and commit naming

| Prefix | Use for |
|---|---|
| `feat/` | New features |
| `fix/` | Bug fixes |
| `docs/` | Documentation |
| `refactor/` | Code changes with no behavior change |
| `perf/` | Performance improvements |
| `chore/` | Tooling and maintenance |

### Guidelines

- **Keep the server authoritative.** Any new event must be scoped to the sender's room, validated, rate limited via `onRoom`, and size-capped.
- **Use volatile emits** for high-frequency, disposable data (cursors, pointers, viewport).
- **Keep one draw routine.** Rendering for the board, minimap, replay and export all go through `drawEl` in `draw.js`. Do not fork it.
- **World coordinates everywhere.** Never send screen coordinates over the wire.
- **Follow the ESLint config** (React + React Hooks rules).
- **Avoid heavy dependencies.** The "few dependencies" philosophy is a feature. Discuss in an issue before adding one.
- **Update this README** if you change the protocol, limits, or setup steps.

### Good first issues

- Add keyboard shortcut hints to tool tooltips
- Add a view-only room mode
- Improve touch and pinch handling on mobile
- Write unit tests for `bounds`, `hit` and `scaleEl` in `draw.js`

### Reporting bugs

Please include browser and OS, steps to reproduce, expected vs. actual behavior, and console errors or a screen recording if possible.

### Security

If you find a security issue (for example, a way to bypass host checks or room scoping), please **do not open a public issue**. Contact the maintainer directly through [GitHub](https://github.com/AkshatPandey2006).

---

## ❓ FAQ

**Do I need an account?**
No. Pick a display name, create a room, share the link.

**Is my board saved?**
No. Rooms live in server memory and are removed about a minute after the last person leaves. Export a PNG before you go, or use replay while the room is open.

**Can two rooms get the same ID?**
No. The server generates IDs and re-rolls on collision. Joining a non-existent ID fails instead of creating a room.

**Can anyone with the ID join?**
Yes, so treat the ID like a link. The host can lock the room or remove someone. Rooms hold up to 25 people.

**How does voice work? Is audio recorded?**
Audio goes directly between browsers over WebRTC. It never touches the Sketchroom server and nothing is recorded. The server only shares peer IDs so browsers can find each other.

**Why is the first load sometimes slow?**
The app runs on a free hosting tier that sleeps when idle. The first visit can take a few seconds while it wakes up.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for details.

Copyright © 2026 Akshat Pandey

---

## 👤 Author

**Akshat Pandey**

- 🌐 Portfolio: [akshatpandeyportfolio.netlify.app](https://akshatpandeyportfolio.netlify.app/)
- 💼 LinkedIn: [akshatpandey2006](https://www.linkedin.com/in/akshatpandey2006/)
- 💻 GitHub: [@AkshatPandey2006](https://github.com/AkshatPandey2006)

---

<div align="center">

**If Sketchroom helped you, consider giving it a ⭐ on GitHub.**

</div>
