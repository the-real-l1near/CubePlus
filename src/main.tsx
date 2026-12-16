import React from "react";
import { createRoot } from "react-dom/client";
import { connectSmartPuzzle, debugKeyboardConnect } from "cubing/bluetooth";
import "cubing/twisty";
import { compareMoveSequence, normalizeMove } from "./spike";
import { BetaSpeedcubeRenderer } from "./BetaSpeedcubeRenderer";
import { invoke } from "@tauri-apps/api/core";
import "./style.css";

type LogEntry = { at: string; type: string; message: string; detail?: string };
type Puzzle = Awaited<ReturnType<typeof connectSmartPuzzle>>;

const now = () => new Date().toISOString();
const errorText = (e: unknown) => e instanceof Error ? `${e.name}: ${e.message}` : String(e);

function App() {
  const [status, setStatus] = React.useState("Disconnected");
  const [deviceName, setDeviceName] = React.useState("Not available");
  const [logs, setLogs] = React.useState<LogEntry[]>([]);
  const [moves, setMoves] = React.useState<string[]>([]);
  const [latestMove, setLatestMove] = React.useState("—");
  const [latestAt, setLatestAt] = React.useState("—");
  const [orientation, setOrientation] = React.useState("Not exposed");
  const [pattern, setPattern] = React.useState("Not tested");
  const [battery, setBattery] = React.useState("Not exposed");
  const [expectedSequence, setExpectedSequence] = React.useState("");
  const [sequenceResult, setSequenceResult] = React.useState("Not checked");
  const [nativeDevices, setNativeDevices] = React.useState<Array<{ id: string; name?: string }>>([]);
  const [nativeGatt, setNativeGatt] = React.useState("Not inspected");
  const [tempo, setTempo] = React.useState(4);
  const [model, setModel] = React.useState<"cubing" | "speedcube" | "beta">("speedcube");
  const playerRef = React.useRef<HTMLElement | null>(null);
  const puzzleRef = React.useRef<Puzzle | null>(null);
  const log = React.useCallback((type: string, message: string, detail?: string) => setLogs(x => [{at: now(), type, message, detail}, ...x].slice(0, 200)), []);
  const animateMove = (move: string) => {
    const player = playerRef.current as (HTMLElement & { experimentalAddMove?: (move: string, options?: { cancel?: boolean }) => void }) | null;
    // Keep every physical move as a separate animation frame. Cancelling here
    // makes rapid keyboard input look like jumps instead of a smooth stream.
    player?.experimentalAddMove?.(move, { cancel: false });
  };
  React.useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    player.setAttribute("experimental-facelet-scale", model === "speedcube" ? "0.94" : "0.86");
    player.setAttribute("camera-distance", model === "speedcube" ? "6" : "8");
    player.classList.toggle("speedcube-model", model === "speedcube");
  }, [model]);

  const disconnect = React.useCallback(() => {
    const p = puzzleRef.current as (Puzzle & { disconnect?: () => void }) | null;
    try { p?.disconnect?.(); } catch (e) { log("disconnect-error", "Disconnect failed", errorText(e)); }
    puzzleRef.current = null; setStatus("Disconnected"); setDeviceName("Not available"); log("connection", "Disconnected");
  }, [log]);

  const checkSequence = () => {
    const expected = expectedSequence.trim().split(/\s+/).filter(Boolean);
    const result = compareMoveSequence(expected, moves);
    setSequenceResult(result.passed ? "PASS — sequence matches" : `FAIL — mismatch at move ${result.mismatchIndex + 1}`);
    log("sequence-check", result.passed ? "Expected sequence matches received moves" : "Expected sequence does not match", `Expected: ${result.expected.join(" ")}\nReceived: ${result.received.join(" ")}`);
  };
  const scanNativeBle = async () => {
    try { const devices = await invoke<Array<{ id: string; name?: string }>>("scan_ble_devices"); setNativeDevices(devices); log("native-ble", `Found ${devices.length} BLE device(s)`); } catch (e) { log("native-ble-error", "Native BLE scan failed", errorText(e)); }
  };
  const inspectNativeBle = async (id: string) => {
    try { const services = await invoke<unknown>("inspect_ble_device", { id }); setNativeGatt(JSON.stringify(services)); log("native-gatt", "GATT services inspected"); } catch (e) { setNativeGatt("Error"); log("native-gatt-error", "GATT inspection failed", errorText(e)); }
  };
  const playerAction = (action: "play" | "pause" | "start" | "end") => {
    const player = playerRef.current as (HTMLElement & { play?: () => void; pause?: () => void; jumpToStart?: (o: { flash: boolean }) => void; jumpToEnd?: (o: { flash: boolean }) => void }) | null;
    if (action === "play") player?.play?.();
    if (action === "pause") player?.pause?.();
    if (action === "start") player?.jumpToStart?.({ flash: false });
    if (action === "end") player?.jumpToEnd?.({ flash: false });
  };

  const connect = async () => {
    if (!navigator.bluetooth) { setStatus("Error"); log("environment-error", "Web Bluetooth is unavailable"); return; }
    setStatus("Scanning"); log("connection", "Opening device picker");
    try {
      setStatus("Connecting");
      const puzzle = await connectSmartPuzzle();
      puzzleRef.current = puzzle; setStatus("Connected");
      const p = puzzle as Puzzle & { name?: (() => string | undefined) | string; addOrientationListener?: (f: (e: unknown) => void) => void; getPattern?: () => Promise<unknown>; getBattery?: () => Promise<number> };
      const reportedName = typeof p.name === "function" ? p.name() : p.name;
      setDeviceName(reportedName ?? "GAN device (name not exposed)"); log("connection", "Connected", reportedName);
      puzzle.addAlgLeafListener((event: { latestAlgLeaf: unknown }) => { const move = normalizeMove(event.latestAlgLeaf); animateMove(move); const at = now(); setMoves(x => [...x, move]); setLatestMove(move); setLatestAt(at); log("move", move); });
      if (p.addOrientationListener) { setOrientation("Available"); p.addOrientationListener(e => { setOrientation(JSON.stringify(e)); log("orientation", "Orientation updated"); }); }
      if (p.getPattern) { try { const value = await p.getPattern(); setPattern(JSON.stringify(value)); log("state", "Pattern retrieved"); } catch (e) { setPattern("Error"); log("state-error", "Pattern retrieval failed", errorText(e)); } }
      if (p.getBattery) { try { setBattery(`${await p.getBattery()}%`); } catch { setBattery("Error"); } }
    } catch (e) { setStatus("Error"); log("connection-error", "Connection failed or cancelled", errorText(e)); }
  };

  const connectKeyboard = async () => {
    try {
      setStatus("Connecting"); log("simulation", "Starting cubing.js keyboard simulation");
      const puzzle = await debugKeyboardConnect(window);
      puzzleRef.current = puzzle as unknown as Puzzle; setStatus("Connected"); setDeviceName("cubing.js KeyboardPuzzle (simulation)");
      log("simulation", "Connected; use standard cube keys to emit moves");
      puzzle.addAlgLeafListener((event: { latestAlgLeaf: unknown }) => { const move = normalizeMove(event.latestAlgLeaf); animateMove(move); const at = now(); setMoves(x => [...x, move]); setLatestMove(move); setLatestAt(at); log("move", move); });
      setOrientation("Not exposed by KeyboardPuzzle");
      try { setPattern(JSON.stringify(await puzzle.getPattern())); log("state", "Simulation pattern retrieved"); } catch (e) { log("state-error", "Simulation pattern failed", errorText(e)); }
    } catch (e) { setStatus("Error"); log("simulation-error", "Keyboard simulation failed", errorText(e)); }
  };

  return <main><h1>GAN iCarry 4 — BLE Compatibility Spike</h1>
    <section><h2>Runtime</h2><dl><dt>App/runtime</dt><dd>{window.__TAURI_INTERNALS__ ? "Tauri" : "Browser"}</dd><dt>User agent</dt><dd>{navigator.userAgent}</dd><dt>navigator.bluetooth</dt><dd>{navigator.bluetooth ? "yes" : "no"}</dd><dt>Secure context</dt><dd>{window.isSecureContext ? "yes" : "no"}</dd></dl></section>
    <section><h2>Connection</h2><p>Status: <strong>{status}</strong></p><p>Device: {deviceName}</p><button onClick={connect} disabled={status === "Scanning" || status === "Connecting" || status === "Connected"}>Connect</button> <button onClick={connectKeyboard} disabled={status === "Scanning" || status === "Connecting" || status === "Connected"}>Keyboard simulation</button> <button onClick={disconnect} disabled={status !== "Connected"}>Disconnect</button><p className="hint">Simulation dùng public debug API của cubing.js; không kiểm thử Bluetooth hoặc GAN compatibility.</p></section>
    <section><h2>Cube display</h2><div className="cube-display">{model === "beta" ? <BetaSpeedcubeRenderer moves={moves} /> : <twisty-player ref={(node: HTMLElement | null) => { playerRef.current = node; }} visualization="3D" control-panel="none" background="none" tempo-scale={String(tempo)} experimental-setup-alg=""></twisty-player>}</div><div className="player-controls"><label>Model <select value={model} onChange={e => setModel(e.target.value as "cubing" | "speedcube" | "beta")}><option value="speedcube">Speedcube preset</option><option value="cubing">cubing.js geometry</option><option value="beta">Beta rounded renderer</option></select></label><button onClick={() => playerAction("start")}>Start</button><button onClick={() => playerAction("play")} disabled={!moves.length || model === "beta"}>Play</button><button onClick={() => playerAction("pause")} disabled={model === "beta"}>Pause</button><button onClick={() => playerAction("end")} disabled={!moves.length || model === "beta"}>End</button><label>Speed <select value={tempo} onChange={e => setTempo(Number(e.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option><option value="16">16×</option></select></label></div><p className="hint">Beta renderer dùng rounded cubies riêng; move-state/layer animation sẽ hoàn thiện tiếp.</p><p className="sequence">{moves.length ? moves.join(" ") : "No moves received yet."}</p></section>
    <section><h2>Move sequence check</h2><p className="hint">Enter the expected sequence, then use keyboard simulation or the connected cube and compare the received events.</p><input className="sequence-input" value={expectedSequence} onChange={e => setExpectedSequence(e.target.value)} placeholder="R U R' U'"/><button onClick={checkSequence} disabled={!expectedSequence.trim()}>Check received sequence</button><p><strong>{sequenceResult}</strong></p></section>
    <section><h2>Native BLE diagnostics</h2><p className="hint">Fallback experiment only. Scan/connect here separately; no packet decoding or cubing.js session runs at the same time.</p><button onClick={scanNativeBle} disabled={!window.__TAURI_INTERNALS__}>Scan GATT devices</button>{nativeDevices.map(device => <p key={device.id}><code>{device.name ?? "Unnamed device"}</code> <button onClick={() => inspectNativeBle(device.id)}>Inspect services</button></p>)}<pre className="gatt-output">{nativeGatt}</pre></section>
    <section><h2>Live telemetry</h2><dl><dt>Total decoded moves</dt><dd>{moves.length}</dd><dt>Latest move</dt><dd>{latestMove}</dd><dt>Latest timestamp</dt><dd>{latestAt}</dd><dt>Orientation</dt><dd className="value">{orientation}</dd><dt>Cube pattern/state</dt><dd className="value">{pattern}</dd><dt>Battery</dt><dd>{battery}</dd></dl></section>
    <section><h2>Event log</h2><div className="log">{logs.length === 0 ? <p>No events yet.</p> : logs.map((x, i) => <details key={i}><summary>{x.at} · {x.type} · {x.message}</summary>{x.detail && <pre>{x.detail}</pre>}</details>)}</div></section>
    <footer>Hardware validation is pending. This screen does not claim GAN iCarry 4 compatibility.</footer>
  </main>;
}

declare global { interface Window { __TAURI_INTERNALS__?: unknown } namespace JSX { interface IntrinsicElements { "twisty-player": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & Record<string, unknown>; } } namespace React { namespace JSX { interface IntrinsicElements { "twisty-player": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & Record<string, unknown>; } } } }
createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
