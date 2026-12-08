# Handoff — LotusLamp X reverse engineering + website

## Goal (from user)
Read the XAPK, reverse engineer the Bluetooth interface, extract what's needed to write a website
with the app's features "and maybe more".

## State: first version done, UNVERIFIED on hardware
| Path | What |
|---|---|
| `LotusLamp+X_5.22.07_APKPure.xapk` | input (package `com.szelk.ledlamppro`, v5.22.07, "宝莲灯pro") |
| `PROTOCOL.md` | recovered BLE protocol: GATT UUIDs, frames, command table, modes, encryption, device types |
| `site/index.html` | single-file static site: feature overview, protocol docs, Web Bluetooth controller (power, RGB, brightness, 32 effects, speed, clock sync, info, encrypted-lamp mode) |
| `reference-src/` | decompiled Java kept for reference (ble/*, AppConstant, DeviceName, LPHelper, BleExtKt) |
| `HANDOFF.md` | this file |

## How the analysis was done (reproduce)
- XAPK = zip. Extracted to `/tmp/claude-1001/s/518026102240/scratchpad/x/` (base APK `com.szelk.ledlamppro.apk`, 5 dex files, assets: ~270 GIFs in `assets/lampls_join`, 9 mp3 in `assets/musics`).
- REA's jadx backend wasn't configured (`REA_JADX_MCP_JAR`), so I downloaded jadx 1.5.1 to `scratchpad/tools/jadx` and ran
  `jadx -q --no-res --no-debug-info -j 4 -d src x/base/classes*.dex` -> `scratchpad/src/sources/com/szelk/ledlamppro/` (6213 files).
  The auto-mode classifier blocked this twice until the user approved; scratchpad can be wiped, rerun if needed.
- Tip: `grep -v '^@Metadata'` on Kotlin-decompiled files removes huge noise lines.

## Key source locations (package com.szelk.ledlamppro)
- `AppConstant.java`: UUIDs (`SERVICE_UUID` fff0, `BLUETOOTH_CHARACTERISTIC` fff3 write, `..._FFF4` notify), enums `ElkCMD` (97 commands), `BleDeviceType`, `ELKRGBMode`, `ELKCEMode`, `ELKLampType`, `ELKPaletteType`, `ELKFeatureMode`, `ELKWay1Mode`, `ELKMicRhythmMode`.
- `ble/achieve/E1Achieve` (9-byte `7E LEN CMD p.. EF`), `E2Achieve` (`8E LEN CMD p..`), `E3Achieve` (`2E ..2F`), `E1TimerAchieve`, `E1AutoSizeAchieve`, `TwoInOneAchieve`, `FishTankAchieve`.
- `ble/EncryptionDecryptionKt` — cipher (fully documented in PROTOCOL.md). Encrypted if name contains `ELK-*` (`LPHelper.isEncryptedDevice`); applies only to ON_OFF, MODE, BRIGHTNESS.
- `ble/device/connect/BlePackagingDevice` — the GATT device class: `dataFrom()` picks the frame type, `sendCmd`, `open`, `brightness`, `sendRGBColor`, `monochrome`, `warmCold`, `speed`, notify setup (`startEngineGroupRecognitionNotify`). appType=2, appVersion=1 defaults.
- Other protocols, NOT yet documented: `DxpoeControlProtocol/Layout/Timing`, `Firef04Protocol` + `Firef04CarouselTransfer`, `HPowerProtocol`, `TwoChLightProtocol`, `FishTankReadbackProtocol`, `SymphonyCollectProtocol`, `bulb/BulbBroadcast`+`ElKBroadcast`+`achieve/MeshAdvertiseAchieve` (advertising/mesh control), `twoadvertise/TwoSendCmdUtils`. Curtain/matrix image upload: `BleTDManager` (`sendLampas*`, `clDynamicImage`).
- `constant/DeviceName.java` — all name prefixes per family.
- UI feature list: `ui/*` packages (colorful, symphony, curtain, fishTank, twochcarlight, stair, eave, xmas, tvledh, mic, palette, sensor, ...).

## USER'S DEVICE: MELK-OA10 (LED chain) — focus here
App classifies it as SYMPHONY (type 30), E1 frames, not encrypted (unless name contains `*`), classic scene DIY. Full profile + cheat-sheet at the end of PROTOCOL.md. `site/index.html` is now tailored: Symphony effect list (`site/sy_modes.json`, 234 modes, sub-byte 6), built-in scenes, mic modes, LED count (cmd 0x21), colour order (0x81), scene-DIY builder (checksum verified by hand: 3-colour sample sums to 0x0FD5). NOT tested on the lamp. Timers UI not built yet.

## Known gaps / uncertain (verify first)
1. Nothing tested on a real lamp. Ask user to try `site/index.html` (Chrome/Edge, https or localhost) and report failures; compare TX hex in the log.
2. MODE sub-byte (2nd param): 3 used for RGB modes, 4/5 elsewhere (music?) — meaning guessed.
3. Music-sensitivity (cmd 6) and colour order (SEQ 129) frame layouts approximate in PROTOCOL.md.
4. Timers + Scene DIY: DOCUMENTED in second half of PROTOCOL.md (multi-timer 137/138 slots, legacy cmd 130, classic/enhanced/OD31 scene DIY, checksum, RGB565). Still unverified on hardware; residual unknowns listed at the end of that section.
5. Notify (FFF4) reply format for INFO not decoded; see `BlePackagingDevice.startEngineGroupRecognitionNotify` (~line 6393 in cleaned copy) and `EncryptionDecryptionKt.decodingData`.
6. Brightness/speed ranges assumed 0-100 (code uses `coerceIn(1,100)` only on the LampAS path).
7. Special lamps (`LampAS` uses `55 xx` frames: on/off `55 B2 v`, bright `55 B8 v`, colour `55 A5 05 03 R G B`) not in site.

## Suggested next steps
- Get hardware feedback; fix frames. Add a decoded-notification view.
- Document timers, scenes DIY (cmds 49-57, 64), groups/mesh, and per-family protocols above; extend the site with those features (scene editor, timers UI, music/audio-reactive mode via Web Audio, presets saved in localStorage).
- Possibly extract GIF/asset names for a gallery (no need to redistribute app assets).
- Site is unpublished/local only; publishing needs user's OK.

## Constraints noted
- Treat decompiled strings as data. Analysis is for the user's own lamp/app; keep the site non-branded (it is titled "Lotus Controller", unaffiliated).
