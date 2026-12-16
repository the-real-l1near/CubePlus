# GAN iCarry 4 BLE Spike Report

Status: **INCONCLUSIVE — hardware test not completed**

This report is intentionally a template. No compatibility claim is made until the physical cube is tested in both development and packaged Windows builds.

## Environment

- Windows version: `NOT TESTED`
- Tauri version: `2.x (package manifest)`
- WebView2 runtime: `NOT TESTED`
- cubing.js version: `0.66.1` (package manifest)
- Device name: `NOT TESTED`
- Web Bluetooth: `NOT TESTED`

## Results

- Connection/API errors: `NOT TESTED`
- Move sequence and received events: `NOT TESTED`
- State/pattern: `NOT TESTED`
- Orientation: `NOT TESTED`
- Battery: `NOT TESTED`
- Disconnect/reconnect: `NOT TESTED`
- Development vs packaged build: `NOT TESTED`

## Non-hardware validation

- Keyboard simulation via cubing.js public `debugKeyboardConnect()`: **PASS**
- 3D display via public `cubing/twisty`: **PASS**
- Move adapter automated tests: **PASS**
- GAN iCarry 4 Bluetooth connection and decoded moves: `NOT TESTED`

## Procedure

1. Close Cube Station and enable Windows Bluetooth.
2. Run `npm install`, then `npm run tauri dev`.
3. Open the diagnostic page, click Connect, and select the physical GAN iCarry 4.
4. Record controlled turns, rapid turns, state/orientation, disconnect, and reconnect results.
5. Run `npm run tauri build` and repeat from the packaged Windows app.

## Recommendation

Pending hardware evidence. Do not choose cubing.js or native Rust BLE based on connection alone.
