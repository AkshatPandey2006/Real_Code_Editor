import { useState } from "react";
import Landing from "./Landing";
import Board from "./Board";
import "./App.css";

export default function App() {
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState("");
  const initialRoom = (new URLSearchParams(window.location.search).get("room") || "").toUpperCase().slice(0, 6);

  const enter = (s) => { setNotice(""); setSession(s); };
  const leave = (msg) => {
    window.history.replaceState({}, "", "/");
    setNotice(typeof msg === "string" ? msg : "");
    setSession(null);
  };

  return session
    ? <Board session={session} onLeave={leave} />
    : <Landing initialRoom={initialRoom} notice={notice} onEnter={enter} />;
}