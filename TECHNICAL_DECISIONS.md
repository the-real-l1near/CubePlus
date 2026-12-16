# TECHNICAL_DECISIONS.md
# Rubik Smart Trainer

- **Document status:** Draft for implementation
- **Version:** 0.1
- **Date:** 2026-12-16
- **Scope:** Technical decisions required before Milestone 0 and the first Cube Viewer prototype.
- **Relationship:** Supplements `PROJECT_PLAN.md`; does not replace its MVP scope or phases.

---

## 1. Purpose

This document records the initial technical decisions for Rubik Smart Trainer, a Windows desktop application that teaches solving a 3x3 Rubik's Cube and synchronizes a virtual cube with a GAN iCarry 4 smart cube.

The main engineering priority is to keep the cube model independent from the UI and hardware transport. This allows the renderer, tutorial system, and Bluetooth driver to evolve without each implementing its own cube logic.

Decision labels:

- **Accepted:** Use this for the initial implementation.
- **Provisional:** Use for the first prototype, but validate before depending on it.
- **Open:** Do not implement assumptions until the listed spike or test resolves them.

## 2. Architecture decisions

### ADR-001 — Desktop shell

**Status: Accepted**

Use **Tauri 2** as the Windows desktop shell.

Reasons:
- Native Rust backend with a web frontend.
- Supports the planned React + TypeScript stack.
- Provides commands for request/response operations and events for streaming updates.

Constraints:
- The app is Windows-first.
- Build and test on Windows, not only in a browser.
- Do not expose unrestricted native capabilities to the frontend. Register only the commands and events the app needs.

### ADR-002 — Frontend stack

**Status: Accepted**

- React
- TypeScript
- Vite
- npm initially, unless the repository already establishes another package manager.

Use strict TypeScript settings. Keep domain logic out of React components.

### ADR-003 — Cube rendering

**Status: Provisional**

Evaluate **cubing.js** as the first 3D renderer and notation/algorithm library.

Why it is a strong candidate:
- It provides `TwistyPlayer` for displaying and animating twisty puzzles.
- It provides an `Alg` abstraction for algorithm notation.
- It has a dedicated Bluetooth module for supported smart puzzles.

Important limitation:
- Do not assume `TwistyPlayer` can be treated as the app's authoritative cube-state database.
- Do not assume its visual controls, animation timeline, or Bluetooth integration satisfy every product requirement.
- Keep the app's domain state independent and verify that the renderer can be driven deterministically from app-issued moves.

**Required renderer spike before final commitment:**
1. Mount `TwistyPlayer` inside a React component in Tauri's Windows WebView2.
2. Render a 3x3 cube and set a known algorithm.
3. Trigger a single move and an algorithm from app controls.
4. Verify deterministic reset/setup behavior.
5. Verify that camera interaction and animation can be controlled without breaking app state.
6. Record any limitations around custom styling, move callbacks, and synchronization.

If the spike fails a required behavior, evaluate a custom Three.js renderer as the fallback. Do not build a second renderer pre-emptively.

### ADR-004 — Cube domain model

**Status: Accepted**

Create an application-owned `CubeState` module. It is the authoritative logical state of the virtual cube.

Initial representation:
- A fixed 54-facelet representation, grouped by the six face identifiers `U`, `R`, `F`, `D`, `L`, `B`.
- A documented facelet index convention and orientation convention.
- A pure move function: `applyMove(state, move) -> newState` (or an equivalent immutable update).
- A parser that converts supported notation into typed move values before state mutation.

Do not let React components, the 3D renderer, or BLE packet decoders mutate facelets directly.

The exact facelet index order must be documented with a diagram or table before implementation. Tests must use the same convention.

### ADR-005 — Move notation

**Status: Accepted**

Use standard outer-face notation for the MVP:
- `U D L R F B`
- Clockwise quarter-turn: `R`
- Counter-clockwise quarter-turn: `R'`
- Half-turn: `R2`

The parser must reject malformed or unsupported tokens with a useful error. It must not silently discard invalid input.

Keep parsing separate from execution:
- `parseAlgorithm(text) -> Result<Move[], ParseError>`
- `applyMove(state, move) -> CubeState`
- `applyAlgorithm(state, moves) -> CubeState`

Wide moves, slice moves, rotations, and advanced notation are out of the first MVP unless a later requirement explicitly needs them. The notation library may parse more than the app initially supports; the app must still enforce its supported subset.

### ADR-006 — State and renderer synchronization

**Status: Accepted**

`CubeState` is the source of truth. The renderer is a visual projection of that state.

For each accepted move:
1. The domain layer validates and applies the move.
2. The application records the move in history.
3. The renderer receives the move for animation.
4. After animation, the rendered position must correspond to the latest domain state.

The UI must prevent overlapping animation commands from being applied out of order. Use a serialized move queue for the MVP.

Reset must clear or replace the domain state and reset the renderer from the same canonical state. Never reset only the visual cube.

### ADR-007 — Bluetooth ownership and transport

**Status: Open — resolve with an early spike**

The project plan proposes Rust + Windows Bluetooth APIs and a dedicated GAN Gen4 driver. However, cubing.js also documents a `cubing/bluetooth` module for supported smart puzzles. Therefore, do not commit to writing a full custom BLE stack until both paths have been tested.

Run a short comparison spike:

**Path A — cubing.js Bluetooth**
- Check whether the target GAN iCarry 4 is supported by the installed cubing.js version.
- Check whether its Web Bluetooth transport works inside the app's actual Windows WebView2 runtime.
- Check device discovery, connection, move events, disconnect, and reconnect.
- Check whether the app can receive the needed state/synchronization information.

**Path B — Rust native Bluetooth**
- Use Windows Bluetooth LE/GATT APIs from the Rust backend.
- Discover the device, services, and characteristics.
- Subscribe to characteristic notifications where applicable.
- Capture raw packets and timestamps for protocol analysis.
- Keep GAN-specific decoding separate from generic BLE connection code.

**Decision rule:**
- Prefer cubing.js Bluetooth if it supports the exact device and works reliably inside the packaged Tauri app, with adequate lifecycle and diagnostic control.
- Otherwise use the Rust native BLE path.
- Do not run two independent BLE connections to the cube simultaneously.
- Keep the frontend-facing interface transport-neutral so the chosen implementation can change.

### ADR-008 — GAN protocol driver

**Status: Open**

Do not assume the exact protocol generation, encryption scheme, key derivation, or packet format until verified against the physical iCarry 4.

Separate responsibilities:
- BLE discovery/connection.
- GATT service and characteristic access.
- Raw packet capture.
- Device-specific decoding.
- Decoded move/state events.

The decoder should be testable from recorded packet fixtures without requiring the physical cube. Never mix packet parsing with React or `CubeState` code.

### ADR-009 — Rust ↔ frontend boundary

**Status: Provisional**

Use Tauri commands for request/response operations, such as:
- `scan_devices`
- `connect_device`
- `disconnect_device`
- `get_connection_status`
- `get_diagnostics`

Use Tauri events for asynchronous updates, such as:
- `ble-device-found`
- `ble-connection-state`
- `cube-move`
- `cube-state-snapshot`
- `ble-diagnostic`
- `ble-error`

Names are illustrative and may be refined during implementation.

The BLE layer must emit typed, validated application events. The frontend must not receive opaque platform-specific objects as its main API.

If cubing.js Bluetooth is selected, isolate it behind the same frontend device-adapter interface rather than coupling the rest of the app to its implementation.

### ADR-010 — Testing

**Status: Accepted**

Frontend:
- Vitest for unit tests.
- Test notation parsing, move transformations, solved-state detection, reset, and move sequences.

Rust:
- Rust unit tests for transport-independent protocol parsing and decoding.
- Recorded packet fixtures for decoder regression tests.

Integration:
- Test the Tauri app on Windows.
- Test the actual GAN iCarry 4 hardware.
- Test disconnect/reconnect and rapid consecutive turns.
- Keep hardware-dependent tests distinguishable from deterministic automated tests.

Do not claim hardware compatibility based only on mocked BLE tests.

## 3. Initial domain contracts

### Move type

The first implementation should use a typed representation equivalent to:

```ts
type Face = "U" | "R" | "F" | "D" | "L" | "B";
type TurnAmount = 1 | 2 | 3;

interface Move {
  face: Face;
  amount: TurnAmount;
}
```

Convention:
- `1` = clockwise quarter-turn.
- `2` = half-turn.
- `3` = counter-clockwise quarter-turn.

The meaning of clockwise is defined while looking directly at the named face. This convention must be reflected in the facelet permutation tests.

### Cube state

The initial public contract can be equivalent to:

```ts
type Face = "U" | "R" | "F" | "D" | "L" | "B";
type Sticker = "U" | "R" | "F" | "D" | "L" | "B";

interface CubeState {
  // Exactly 54 stickers, using one documented facelet ordering.
  stickers: readonly Sticker[];
}
```

The exact ordering is a required implementation decision, not an implementation detail to guess independently in multiple modules.

### Move event

The application-level event should be transport-neutral:

```ts
interface CubeMoveEvent {
  move: Move;
  source: "manual" | "smart-cube" | "tutorial";
  timestamp: number;
  sequence?: number;
}
```

`sequence` is optional until the GAN protocol or transport provides a reliable ordering value. Do not fabricate sequence numbers and treat them as device-provided data.

## 4. Suggested source layout

```text
src/
  app/
  components/
    CubeViewer/
    MoveInput/
    ConnectionStatus/
  features/
    bluetooth/
      deviceAdapter.ts
      types.ts
    tutorial/
    practice/
  cube/
    types.ts
    faceletLayout.ts
    notation.ts
    moves.ts
    CubeState.ts
    __tests__/
  services/
    tauriBridge.ts

src-tauri/
  src/
    bluetooth/
      mod.rs
      device.rs
      gan/
        mod.rs
        decoder.rs
        protocol.rs
    commands/
      mod.rs
    events/
      mod.rs
    lib.rs
    main.rs
```

This is a starting layout, not a requirement to create every file in Milestone 0. Avoid empty placeholder modules.

## 5. Milestone 0 acceptance criteria

Milestone 0 is complete when:

- [ ] Tauri 2 + React + TypeScript + Vite project is initialized.
- [ ] The app launches as a native Windows window.
- [ ] `npm run dev` (or the selected equivalent) works.
- [ ] `npm run build` succeeds.
- [ ] Tauri development launch succeeds on Windows.
- [ ] TypeScript strict checks pass.
- [ ] ESLint and formatter are configured.
- [ ] Vitest runs at least one example test.
- [ ] Rust backend compiles and its test command runs.
- [ ] README documents prerequisites and exact setup/run/test/build commands.
- [ ] No GAN protocol assumptions or fake BLE implementation are introduced.

## 6. Required spikes before committing to later phases

### Spike A — Renderer feasibility

Deliverable: a small Tauri screen proving cubing.js rendering and app-driven move animation inside Windows WebView2.

### Spike B — Bluetooth feasibility

Deliverable: a short report comparing cubing.js Bluetooth and Rust native BLE against the actual GAN iCarry 4. Include device discovery, connection, GATT access, move notification, disconnect, and reconnect results.

### Spike C — CubeState correctness

Deliverable: documented facelet layout, move permutation tests, inverse-move tests, four-quarter-turn identity tests, and algorithm inverse tests.

## 7. Explicit non-goals for the first implementation

- No account system or cloud synchronization.
- No leaderboard.
- No advanced solver.
- No complex tutorial authoring system.
- No support for multiple smart-cube brands until the first device works.
- No custom 3D renderer unless the cubing.js spike demonstrates a concrete blocker.
- No assumption that a successful BLE connection means the GAN protocol has been decoded.

## 8. External technical references

These references informed the provisional decisions and should be rechecked when implementation begins:

- Tauri 2 project creation: https://v2.tauri.app/start/create-project/
- Tauri 2 Windows prerequisites: https://v2.tauri.app/start/prerequisites/
- cubing.js overview (TwistyPlayer, Alg, Bluetooth): https://js.cubing.net/
- cubing.js TwistyPlayer API: https://js.cubing.net/cubing/api/classes/twisty.TwistyPlayer.html
- Microsoft Windows Bluetooth GATT Client: https://learn.microsoft.com/windows/apps/develop/devices-sensors/gatt-client
- Microsoft Rust for Windows (`windows-rs`): https://github.com/microsoft/windows-rs

---

## 9. Immediate next action

Do not start the GAN protocol driver yet.

1. Review and accept this decision document.
2. Initialize Milestone 0 using Tauri 2 + React + TypeScript + Vite.
3. Build the smallest possible renderer spike with cubing.js inside the real Windows Tauri app.
4. In parallel after the app shell exists, run the Bluetooth feasibility spike before choosing between cubing.js Bluetooth and native Rust BLE.
