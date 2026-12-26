---
name: simulators
description: Start, pick and shut down iOS simulators (simslim), Android emulators and apksim on this Mac. Use before booting any simulator or emulator, before running an APK or testing a mobile app on a device, and when cleaning up devices after testing. Not for driving an app that is already running (use the device tools).
---

# Simulators and emulators

Many threads share this Mac. A stock simulator or a forgotten one slows all of them down.

## Before you start one

1. List what is running: `simslim list --booted`, `adb devices`, `pgrep -fl apksim`.
2. A device that is already running may belong to another thread. Do not restart, reconfigure or shut it down. Use a device that is off, unless the user pointed you to a running one.
3. Note the id of every device you start. Those are the ones you shut down.

If a project or T3 rule names the tool for tapping, typing and screenshots, use that tool. This skill only covers starting and stopping.

## iOS: simslim

A stock simulator starts about 200 background services. `simslim` (`brew install mobai-app/tap/simslim`) turns most of them off.

- Start: `simslim on <udid>`. It slims the simulator and **reboots** it, so never run it on one that is in use.
- The app needs a service (push, StoreKit, universal links): pass the same keep flags every time, or `on` turns it off again. `simslim on <udid> --keep com.apple.apsd` or `--except <category>`, then check with `simslim doctor <udid> --requires push`.
- iOS 17.x and 18.3 only slim with `--no-reboot` on a booted simulator, and lose it at the next reboot. See `simslim --help`.
- Stop: `simslim shutdown <udid>`.

## Android: apksim first

For UI and logic checks, run the APK in `apksim` instead of an emulator. It starts fast, is light and runs many in parallel. It is the open-source `apksim` (`brew tap aglose/apksim && brew trust aglose/apksim && brew install apksim`), not Google's `android apksim`.

1. Check the APK: `apksim compat app.apk`.
2. Run it: `apksim --headless --control auto --adb <port> app.apk`.
3. Drive it one of three ways:
   - `adb connect localhost:<port>`, then `adb -s localhost:<port> shell` with `input`, `screencap`, `uiautomator dump` or `am start`. Always pass `-s`: several devices may be connected.
   - the control port: `tap-text Skip`, `shot <file>.png`
   - the `apksim` MCP server
4. Stop it: `quit` on its control port. Find leftovers with `pgrep -fl apksim` and quit only yours.

**Test accounts and made-up data only.** Its keystore saves keys unprotected.

Use a real emulator for what apksim lacks or fakes: Google Play Services (Google Maps, Google sign-in), WebView pages (they stay blank), Keystore-backed secure storage (a session may not persist), real push, camera, and any release or store-build check.

## Android emulator

Stop each one you started with `adb -s <emulator-serial> emu kill`.
