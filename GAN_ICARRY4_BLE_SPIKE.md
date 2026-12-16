# GAN iCarry 4 — BLE Compatibility Spike

- **Project:** Rubik Smart Trainer
- **Status:** Ready for implementation
- **Date:** 2026-12-16
- **Target device:** GAN iCarry 4 (the user's physical cube)
- **Target host:** Windows desktop, Tauri 2 / WebView2
- **Purpose:** Determine whether `cubing.js` can communicate with this exact cube in the actual desktop runtime before choosing the production Bluetooth architecture.

---

## 1. Objective

Build a small, disposable diagnostic screen that answers these questions with the physical GAN iCarry 4:

1. Can the Tauri WebView2 runtime expose Web Bluetooth?
2. Can `cubing.js` discover and connect to this exact cube?
3. Does it receive valid move events when the cube is turned?
4. Can it obtain a valid cube pattern/state and orientation?
5. Does it remain reliable during rapid turns and disconnect/reconnect?

This is a compatibility experiment, not the production Bluetooth implementation.

## 2. Evidence and important caution

The cubing.js Bluetooth documentation says it supports at least one version of several manufacturers' smart cubes, including GAN, and explicitly warns that GAN has known incompatible versions.

The current `gan.ts` driver in cubing.js contains protocol assumptions associated with a GAN 356i-style implementation, including GAN service/characteristic UUIDs and version-dependent decryption. That source is useful evidence that a GAN protocol implementation exists, but it is **not proof** that GAN iCarry 4 uses the same protocol.

Therefore:
- Do not report “GAN iCarry 4 supported” just because a device named GAN appears in the scan list.
- Do not report success merely because BLE connection succeeds.
- Require actual decoded turns and a valid state check.
- Do not write a custom GAN decoder until the compatibility test shows it is necessary.

## 3. Implementation strategy

### Path A — cubing.js first

Use the public `connectSmartPuzzle()` API from `cubing/bluetooth`.

The spike should:
- Check whether `navigator.bluetooth` exists in the actual Tauri WebView2 window.
- Display browser/runtime information and feature-detection results.
- Require the user to click a Connect button (Bluetooth device selection must be initiated by a user gesture).
- Call `connectSmartPuzzle()` from that click handler.
- Display the connected device name if exposed by the API.
- Subscribe to `addAlgLeafListener()` and append each decoded move to a timestamped log.
- Attempt to retrieve and display the cube pattern/state using the supported public API.
- Subscribe to orientation events if exposed by the returned puzzle object.
- Handle errors, user cancellation, disconnect, and reconnect without crashing.
- Provide an explicit Disconnect action if supported by the returned object.

Do not import or call internal cubing.js GAN classes or private implementation files. The spike must test the supported public API.

### Path B — native BLE fallback only if Path A is blocked

If Web Bluetooth is unavailable in WebView2, or cubing.js cannot connect/decode this exact device:

1. Keep the same diagnostic UI and report the precise failure point.
2. Implement a separate Rust-native BLE experiment using Windows BLE/GATT APIs.
3. Enumerate devices, connect, enumerate services/characteristics, and read/subscribe where permitted.
4. Record service UUIDs, characteristic UUIDs, properties, payload lengths, and timestamps.
5. Capture raw payloads to local diagnostic files only after explicit user action.
6. Do not attempt guessed decryption or invent packet fields.
7. Do not run cubing.js and native BLE against the cube simultaneously.

The native path is a fallback experiment, not permission to start a full production driver before the raw GATT behavior is understood.

## 4. UI requirements

One simple diagnostic page is enough. No product styling work is needed.

Display these sections:

### Runtime
- App/runtime: Tauri or browser
- User agent
- `navigator.bluetooth` available: yes/no
- Secure context: yes/no
- Permission/API errors

### Connection
- Status: Disconnected / Scanning / Connecting / Connected / Error
- Device name (if available)
- Connect and Disconnect buttons

### Live telemetry
- Total decoded move count
- Latest move
- Timestamp of latest move
- Orientation availability and latest quaternion/value, if exposed
- Cube state/pattern availability
- Battery availability, if exposed by the public API

### Event log
- Timestamp
- Event type
- Short message
- Expandable error details

Do not display encryption keys, secrets, or unrelated nearby device data.

## 5. Required test procedure

Run the test on the user's Windows machine with the physical GAN iCarry 4.

Before testing:
- Charge the cube sufficiently.
- Close Cube Station and any other app that may already be connected to the cube.
- Ensure Windows Bluetooth is enabled.
- Keep the cube close to the PC.
- Launch the actual Tauri app, not just the Vite browser preview.

Test cases:

| ID | Action | Pass condition |
|---|---|---|
| ENV-01 | Launch diagnostic screen | App starts without error |
| ENV-02 | Check Web Bluetooth | API availability is reported accurately |
| CON-01 | Click Connect and select GAN iCarry 4 | Connection completes |
| CON-02 | Cancel device picker | App remains usable and reports cancellation |
| MOVE-01 | Turn one face clockwise | Correct notation event is received |
| MOVE-02 | Turn the same face counter-clockwise | Correct inverse notation is received |
| MOVE-03 | Perform a half turn | Correct half-turn is reported, or documented equivalent |
| MOVE-04 | Perform a short known sequence | All turns are received in correct order |
| MOVE-05 | Turn rapidly for 30 seconds | No unexplained missing, duplicated, or reordered moves |
| STATE-01 | Read cube pattern/state | Returned state is structurally valid and matches physical cube |
| ORIENT-01 | Rotate the whole cube without turning a layer | Orientation changes if the device/API supports orientation |
| DISC-01 | Switch cube off / move out of range | Disconnection is reported; app does not crash |
| DISC-02 | Reconnect | A new session works and does not replay stale moves |
| PKG-01 | Repeat from packaged Windows build | Same essential behavior as development build |

If a feature is not exposed by cubing.js, mark it **Not exposed** rather than treating it as a failure of BLE connection.

## 6. Correctness checks

Move stream validation:
- Start from a known solved state.
- Perform a controlled sequence, recording the physical turns.
- Compare the received move sequence exactly.
- Apply the received sequence to a local cube model.
- Confirm that the resulting state matches the cube's reported pattern, if available.
- Repeat with a scramble and a sequence containing inverse and half turns.

Reliability validation:
- Do not silently drop events when an exception occurs.
- Record event timestamps and counts.
- If the library polls the cube, record polling-related gaps or warnings.
- Do not claim “zero packet loss” based on one short test. Report the test duration and exact sequence.

## 7. Acceptance criteria and decision

### Choose cubing.js Bluetooth if all are true

- Web Bluetooth is available in the actual Tauri WebView2 runtime.
- The physical GAN iCarry 4 can be selected and connected.
- Valid move events are decoded correctly.
- Move ordering is correct in the controlled sequence and rapid-turn test.
- State/orientation behavior required by the MVP is available or can be derived reliably.
- Disconnect and reconnect do not corrupt the application state.
- The packaged Windows app behaves acceptably.

### Choose native Rust BLE if any blocking condition is true

- Web Bluetooth is unavailable or unusable in the packaged WebView2 runtime.
- The cube is discoverable/connectable but cubing.js cannot decode its move stream.
- Required lifecycle or diagnostics cannot be implemented reliably through cubing.js.

A native BLE connection alone is not enough to select Rust as the final solution; the team must still prove that the iCarry 4's GATT data can be decoded into correct moves.

### Outcome labels

Use exactly one:
- **PASS — cubing.js usable for MVP**
- **PARTIAL — connection works, move/state support incomplete**
- **FAIL — cubing.js path blocked; investigate native BLE**
- **INCONCLUSIVE — hardware/runtime test not completed**

## 8. Deliverables

Codex must produce:

1. The diagnostic screen and its source code.
2. Exact setup, run, and build commands.
3. A `GAN_ICARRY4_BLE_SPIKE_REPORT.md` containing:
   - Windows version
   - Tauri version
   - WebView2 runtime version
   - cubing.js package/version
   - Device name as reported
   - Web Bluetooth feature-detection result
   - Connection result
   - GATT/API error details where available
   - Move test sequence and received events
   - State/orientation/battery results
   - Disconnect/reconnect results
   - Development vs packaged-build results
   - Final outcome label and recommendation
4. Automated tests for any app-owned event adapter or parsing code.
5. No hard-coded claim that GAN iCarry 4 is supported unless the physical tests pass.

## 9. Constraints

- Do not change the agreed product scope.
- Do not implement solver/tutorial features as part of this spike.
- Do not build the full production Bluetooth architecture yet.
- Do not use undocumented/private cubing.js APIs.
- Do not invent GAN protocol details.
- Do not expose raw packet capture by default; make it an explicit diagnostic action.
- Do not commit captured personal/device data or secrets.
- Keep the spike isolated so it can be removed or promoted cleanly after the decision.

## 10. Suggested implementation sequence for Codex

1. Inspect the existing repository and its current project state. Do not overwrite existing work.
2. If the Tauri 2 + React + TypeScript app does not exist, initialize the minimum Milestone 0 foundation first.
3. Add the diagnostic screen and cubing.js public Bluetooth integration.
4. Add robust status/error handling and event logging.
5. Verify compile, lint, typecheck, and tests.
6. Run only the checks possible without the physical cube and clearly label hardware checks as pending.
7. Produce the report template with all hardware-dependent fields marked `NOT TESTED` until the user runs it.
8. Do not declare compatibility or choose the final transport until the physical GAN iCarry 4 tests have been completed.

## 11. References

- cubing.js Bluetooth API and compatibility table: https://js.cubing.net/cubing/bluetooth/
- cubing.js GAN driver source (implementation evidence, not proof for iCarry 4): https://github.com/cubing/cubing.js/blob/main/src/cubing/bluetooth/smart-puzzle/gan.ts
- Tauri WebView runtime notes: https://v2.tauri.app/reference/webview-versions/
- Microsoft WebView2 feedback repository: https://github.com/MicrosoftEdge/WebView2Feedback

---

## Immediate instruction

Implement the diagnostic spike in the existing project. Start with the cubing.js public Bluetooth API. Do not start a custom GAN protocol decoder unless the spike produces evidence that the public cubing.js path cannot support this physical GAN iCarry 4.
