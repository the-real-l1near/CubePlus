# GAN iCarry 4 BLE Spike Report

Status: **FAIL — cubing.js path blocked; investigate native BLE**

This report is intentionally a template. No compatibility claim is made until the physical cube is tested in both development and packaged Windows builds.

## Environment

- Windows version: `NOT TESTED`
- Tauri version: `2.x (package manifest)`
- WebView2 runtime: `NOT TESTED`
- cubing.js version: `0.66.1` (package manifest)
- Device name: `GANiC4_C832`
- Web Bluetooth: `AVAILABLE; device was discoverable`

## Results

- Connection/API errors observed: `NotFoundError: No Services matching UUID 0000fff0-0000-1000-8000-00805f9b34fb found in Device.` Also observed GATT disconnect during service retrieval.
- Interpretation: the public cubing.js GAN driver requested its expected FFF0 service, but this device did not expose it. This is evidence of protocol/service incompatibility, not proof that a native decoder is possible.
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
- GAN iCarry 4 Bluetooth connection and decoded moves: `BLOCKED at GATT service discovery`

## Procedure

1. Close Cube Station and enable Windows Bluetooth.
2. Run `npm install`, then `npm run tauri dev`.
3. Open the diagnostic page, click Connect, and select the physical GAN iCarry 4.
4. Record controlled turns, rapid turns, state/orientation, disconnect, and reconnect results.
5. Run `npm run tauri build` and repeat from the packaged Windows app.

## Recommendation

Public cubing.js path is blocked for the observed device because the expected FFF0 service is absent. Investigate native BLE GATT enumeration next; do not invent packet fields or claim move support until raw services and payloads are understood.
