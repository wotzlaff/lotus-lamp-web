# LotusLamp X (com.szelk.ledlamppro 5.22.07) — BLE interface

Recovered by static analysis (jadx) of the APK. **Not yet verified against hardware.**
Classes: `ble/achieve/E1Achieve`, `E2Achieve`, `E3Achieve`, `E1TimerAchieve`, `EncryptionDecryptionKt`,
`ble/device/connect/BlePackagingDevice`, `AppConstant`.

## GATT
| Item | UUID |
|---|---|
| Service | `0000fff0-0000-1000-8000-00805f9b34fb` |
| Write (no response/with response) | `0000fff3-…` |
| Notify | `0000fff4-…` (responses to INFO, timers, …) |
Scan filter = service FFF0. Device names: `ELK-BLEDOM`, `ELK-BLEDOB`, `ELK-BLEDW*`, `ELK-BULB*`, `ELK-BTCW*`, `MELK-*`, `ELBU-*`, `ELK-FIRES*` … (prefix `ELK`/`MELK`/`ELBU`).
A name containing `ELK-*` marks an **encrypted** device (see below).

## Frame types
**E1 (default, 9 bytes)** `7E LEN CMD p0 p1 p2 p3 p4 EF`
 - defaults: p0..p3 = FF, p4 = 00. LEN = 7 (most), 4 (BRIGHTNESS), 6 (DATA_TIME).
 - Params fill bytes 3..7.
**E2 (info/read)** `8E LEN CMD params…`, LEN = params+1. Used for INFO (`8E 05 84 FF FF FF FF`), protect code.
**E1 timer** `7E CMD params… 00 EF` (multi-timer read/set, cmd 137/138).
**E3 (16 B, or 128 B if cmd ≥ 10)** `2E CMD FF… 2F`, params from byte 2.
Other families (DXPOE, Fires/F04, HPower, TwoCh car light, fish tank, curtain/matrix image upload) have own framings — see `ble/*Protocol.java`.

## Core commands (E1)
| Action | Frame |
|---|---|
| Power on | `7E 07 04 FF 01 01 02 01 EF` (p: FF, lampType=1 RGB, 1, appType=2, appVer=1) |
| Power off | `7E 07 04 00 01 00 02 01 EF` |
| Brightness 0-100 | `7E 04 01 BRI 01 FF 02 01 EF` |
| RGB colour | `7E 07 05 03 R G B 10 EF` |
| Mono colour | `7E 07 05 01 V FF 02 01 EF` |
| Warm/cold | `7E 07 05 02 W C 02 01 EF` |
| Mode (effect) | `7E 07 03 MODE SUB FF FF 00 EF` (SUB 3 = RGB modes, 4/5 = other families/music) |
| Speed | `7E 07 02 SPD FF FF FF 00 EF` |
| Music sensitivity | `7E 07 06 SENS …` ; mic on/off cmd 7 |
| Colour order | `7E 07 81 a b c …` (SEQ) |
| Time sync | `7E 06 83 H M S WD 00 EF` (WD = weekday-2) |
| Timer | cmd 130 `H M 00 type mode` (from broadcast path; GATT timers use cmd 137/138) |
| Info request | E2 `8E 05 84 FF FF FF FF`, answer on FFF4 |

## ElkCMD table
BRIGHTNESS 1, SPEED 2, MODE 3, ON_OFF 4, COLOR 5, MIC 6, MIC_ON_OFF 7, PHONE_MAI_RHYTHM 8, CUSTOM 10, TIMER 13, HUMAN_SENSOR 18, LIGHT_SENSOR 19, BIND 19, SET_GROUP 20, FAVORITE 21, AUTO_CAROUSEL 22, SPILED_PARAM 33, SYMPHONY_COLLAPSE_MODE 34, SET_COPPER_WIRE_MODE 35, GET_PROTECT_CODE 36, SET_SCENE 49, START/SET/END_SET_SCENE_DIY 50/51/52, GET_SCENE_DIY 54, SET_ENHANCED_SCENE_DIY 57, WARM_COLD 64, SET_EFFECT 80, SET_ANIMATION_EFFECT 81, SET_SEND_STATIC_IMAGE 82, SET_DYNAMIC_IMAGE 83/84/85, SET_RHYTHM_STYLE 86, SET_RHYTHM_DATA 87, SET_POINT_COLOR 88, SET_BACKGROUND_IMAGE 89, SET_TEXT_COLOR 90, SET_DIY_IMAGE 96, SET_AUDIO_SETTING 108, SET_SYNC_CODE 114, SET_OFF_TIME 118, MONO_STROBE 119, MONO_FLOW 120, STOP_PLAY 128, SEQ 129, TIMER_SWITCH 130, DATA_TIME 131, INFO 132, SET_RESTORE_FACTORY 135, PAIRED_HOST 136, MULTI_TIMER_SETTING 137, MULTI_TIMER_READ 138, LOCK_HOST 140, MESH_* 193-197, SET_DEVICE 225, SET_FLOWING_SWITCH 214, SET_BLE_SETTING 215, SET_MOTOR_SETTING 216, DIY_FUNCTION 253, COLORFUL_SYNC_LAMP_PENETRATE 255.

## Modes (MODE byte)
RGB: 128-134 static red/blue/green/cyan/yellow/purple/white, 135 3-colour jump, 136 7-colour jump, 137 3-colour gradient, 138 7-colour gradient, 139-145 single-colour gradients, 146-148 two-colour gradients, 149-156 strobes, 157 sunrise, 158 sunset, 159 current-colour strobe, 161 3-colour strobe, 162 7-colour breathe, 173/174 current-colour gradient/strobe, 175 random rhythm.
Mic/rhythm: 128 7-colour gradient, 129 mono gradient, 130 7-colour strobe, 131 7-colour flash.
CE (cold/warm): cool strobe 150, warm strobe 151, hot&cold jump 135, cool gradient 139, warm gradient 140, cool+warm gradient 137.
Lamp types (ON_OFF/BRIGHTNESS p1): RGB 1, W 2, CT 3, LASER 4, WCT 5, TWO_ILLUMINATION 6, TWO_LEATHER 7, SOS 9.

## Encryption (names containing `ELK-*`; only ON_OFF, MODE, BRIGHTNESS)
Plain frame gets `AA` header / `55` trailer, then 21 bytes are sent:
```
r[12] = random bytes
ks[i] = ((r[i]*27)&255) ^ ((r[(i+3)%12]+55)&255) ^ ((r[(i+7)%12]>>2)&255) ^ ((i*85)&255)   i=0..8
out[0..8]  = frame[i] ^ ks[i]
out[9..20] = r[i] ^ presetKey[i%16]
presetKey = 2A 7F C1 94 33 DE 45 E0 8B 11 5C A6 09 F2 7D B8
```
Replies carry header `00 01 02 03 04 05`, 1 id byte, 21 payload bytes.

## Device families (BleDeviceType)
WAY1 0, WAY2 1, COLORFUL 20-24, CABINET_MESH 25, SYMPHONY 30-32, TV_LIGHT 33, FLOWING 34, SKYLED 36, GLX_OC22 37, TWO_CH_CAR_LIGHT 38, COPPER_WIRE 40, COLORFUL_CAR 50, TWO_IN_ONE_CAR 60, TWO_WIRE_POINT 70/80, CURTAIN_* 90-95, FIRES 160/161, BROADCAST_WAY1-5 177-182, TWO_WIRE_EIGHT_FEATURE 193, CAMPING 194, XMAS 208, FAN_LED 224, STAIR 240, TWO_LINE_POINT 241, EAVE 242, MOTOR 243, FISH_TANK 244, BACKGROUND_LIGHT 245.
Broadcast/mesh variants send the same commands via BLE advertising (`BulbBroadcast`, `ElKBroadcast`, `MeshAdvertiseAchieve`) instead of GATT.

---
# Timers and Scene DIY (second pass; static analysis, unverified on hardware)
Sources: `BlePackagingDevice` (`setMultiTimingArray`, `getMultiTimingArray`, `parsingMultiTimingData`, `parsingTimingData`, `setSceneDIY`, `setEnhancedSceneDIY`, `setOD31SceneDIY`, `getSceneDIY`, `parsingSceneDIYData*`), `BleExtKt.modeFromTiming`, `ble/LEDTiming` (`parseInstruction`), `E1DIYAchieve`, `E1TimerAchieve`. All values hex unless noted. Plain frames are not encrypted for these commands (encryption only wraps ON_OFF/MODE/BRIGHTNESS).

## Clock
`7E 06 83 H M S WD 00 EF` (E1, LEN 6). H 0-23, M, S, **WD = Calendar.DAY_OF_WEEK-2 → Monday=0 … Saturday=5, Sunday=0xFF(-1)**. Send once after connect; timers run on the lamp's own RTC and are lost/wrong without it.

## Weekday/enable byte ("mask")
`mask = bit0..bit6 for isWeekOn_1..7 | 0x80 if enabled`. isWeekOn_1 is presumably Monday (consistent with WD above) — unverified. `0x00` weekdays + enabled = one-shot. App also keeps a client-side "repeat" flag (not sent).

## A. Multi-timer (6 slots) — the normal GATT timer API
Uses the **E1Timer frame** `7E CMD <params…> 00 EF` (no LEN byte!).

**Read request** (cmd 138 = 0x8A): `7E 8A 00 00 EF`
**Write** (cmd 137 = 0x89): `7E 89 <6 slots × 8 bytes> <N=06> 00 EF`  (params are 49 bytes: 48 slot bytes + timer count)

Slot (8 bytes, zero-filled = unused):
| # | field |
|---|---|
| 0 | mask (weekdays | 0x80 enabled) |
| 1 | hour |
| 2 | minute |
| 3 | function (0 = just "do nothing special"; see table) |
| 4,5,6 | instruction 1,2,3 |
| 7 | "lights" bitmap for multi-channel lamps, `FF` = n/a |

Function codes (`LEDTiming.Function.action`) and instruction bytes (`parseInstruction`):
| fn | name | instr1 | instr2 | instr3 |
|---|---|---|---|---|
| 0 | NO (plain on/off timer) | 0 | 0 | 0 |
| 1 | COLOR | R | G | B |
| 2 | MODE (effect id, e.g. 128-162) | mode | 0 | 0 |
| 3 | SCENE | scene id | 0 | 0 |
| 4 | MIC | value | 0 | 0 |
| 5 | LIGHT (brightness) | value | 0 | 0 |
| 6 | SPEED | value | 0 | 0 |
| 7 | COLD | pair.a | pair.b | 0 |
| 8 | WARM | pair.a | pair.b | 0 |
| 9 | EFFECT | effect id | 0 | 0 |
| 10 | SWITCH (on/off) | on(1)/off(0) | second | 0 |
Two-line-point lamps use fn 10 with instr1 = order number. (Single-value functions’ trailing zeroes are inferred; decompiler truncated that branch.)
Note: the slot's on/off is carried by fn=10/SWITCH; `timingType ACTION` is how the app labels these.

**Read reply (FFF4)**: slot *i* starts at `data[2+8i]` with the same field order (mask, hour, min, function, i1, i2, i3, lights); a slot is used iff `function != 0`; lights `FF` → none. So the reply is `<2-byte header> <6×8 slot bytes> …`. Wait ~300 ms after request (app delay `delayExecuteTimeForTimer`).
DXPOE lamps (`ELK-DXPOE*`) use a separate framing (`DxpoeTimingProtocol`, 6 slots, `DxpoeControlProtocol`). Fish-tank lamps use `FishTankReadbackProtocol` (cmd 130 readback, 10 favourites).

## B. Legacy two-timer (on/off), cmd 130 (0x82)
Read: the app sends two frames, `7E 07 82 FF FF FF 00 00 EF` and `7E 07 82 FF FF FF 01 00 EF` (the 4th parameter selects ON=0 / OFF=1).
Set: `7E 07 82 H M 00 T MASK EF` with **T = 0 for ON timer, 1 for OFF timer** (from `BulbBroadcast`, same field order as the reply).
Reply (9 bytes): `data[3]=H, data[4]=M` (FF = unset), `data[6]==0 → ON else OFF`, `data[7]=mask`.
Other: `SET_OFF_TIME` (118): sleep timer, params = seconds as 16-bit **little-endian** (low byte first). `LampAS` family: `55 07 C2 H M 00 T MASK FF`.

## C. Scene DIY ("custom colour sequence")
A scene = ordered colour nodes + mode + gradient + speed (+brightness on OD31). App limits: 50 nodes (MAX_SCENE_DIY_COUNT), 150 on OD31, UI up to 10 points; lamp reports its real capacity (default 15).

Mode (`ELKSceneDIYMode`): 0 static, 1 breathe, 2 strobe, 3 forward flow, 4 reverse flow, 5 closing flow, 6 opening flow, 7 forward chasing, 8 reverse chasing, 9 mono stacking, 10 multi-colour stacking.
Gradient (`ELKSceneDIYGradient`): 0 none, 1 dark→light→dark, 2 dark→light. Speed 0-100.

### C1. Classic scene DIY (default; E1DIY frames)
E1DIY frame = `7E CMD b2 b3 b4 b5 b6 b7 b8`, defaults FF, **b8 = EF** except colour frames where b8 = pair index. Sequence, written one frame at a time with ~20 ms (`delayExecuteDIYTimer`) spacing:
1. **START** (0x32): `7E 32 LEN_lo LEN_hi CS_hi CS_lo FF FF EF` — LEN = nodes×3 (little-endian); checksum = 16-bit sum of **all bytes of all DIY frames** (START with checksum zeroed, all COLOR frames, END) → written **big-endian** (hi, lo) — note the asymmetry.
2. **COLOR** (0x33) per pair of nodes, index k = 1.. : `7E 33 R1 G1 B1 R2 G2 B2 k` (odd last node: `R G B FF FF FF`; the final byte is k instead of EF).
3. **END** (0x34): `7E 34 MODE GRADIENT SPEED FF FF FF EF`.
Light-strip variants (`isSupportLightStripDIY`): first send E1 `7E 07 37 NODES_lo 00 SECTIONS 01 00 EF` (cmd 55), node count is then 16-bit.
**Read capacity**: `7E 07 36 FF FF FF FF 00 EF` (cmd 54) → reply: `data[7]==0x88` valid, `data[3]` = node count (cap 50/150). Light-strip: `7E 07 37 FF FF FF 00 FF EF`; reply valid when `data[7]==0x88 && data[6]==0`, count = `data[3] | data[4]<<8`.
**Monochrome flow/strobe** (shortcut using END): `7E 34 00 FM R G B SPD EF`, FM = 1 flow / 2 strobe, RGB pre-scaled by brightness/100.

### C2. Enhanced scene DIY (`MELK-OG*`, `MELK-OH*`; cmd 57 = 0x39), single 110-byte write
`7E 39 COUNT` then RGB565 little-endian per node, pad with FF up to offset 103, then `MODE GRADIENT SPEED NODES FF FF EF`.
RGB565 = `((R & 0xF8) << 8) | ((G & 0xFC) << 3) | (B >> 3)`, sent as (low byte, high byte).

### C3. OD31 scene DIY (cmd 64 = 0x40), single 417-byte write
`byte0 7E, 1 40, 2 COUNT`, RGB565 LE nodes from byte 3, FF pad to 403, `[403]=MODE [404]=GRADIENT [405]=SPEED [406]=BRIGHTNESS [407..415]=FF [416]=EF`. "Close/clear": colours 00, mode 0, gradient 0, speed 100, brightness 100.
(Large writes rely on the BLE library splitting at the MTU; app configures PACK_LENGTH 500.)

## Built-in scenes
`SET_SCENE` (0x31): `7E 07 31 SCENE 07 FF FF 00 EF` style (params `{scene, 7}` on FIRES/OC lamps).  `ELKSymphonyScene`/`ELKFIREOCScene` enums in AppConstant hold the ids.

## Still unknown
- Exact reply headers for multi-timer read (assumed 2 bytes before slot 0, from parser offsets).
- Weekday bit ↔ day mapping; "lights" byte semantics; behaviour when two slots overlap.
- Whether fn=0 slots with mask enabled switch the lamp on or off (UI encodes on/off through fn 10 SWITCH).
- Whether lamps require a START ack/delay >20 ms for long DIY lists (app uses a timer, no ack wait in this path).

---
# Profile: MELK-OA10 (user's LED chain)
How the app classifies it (`LPHelper.deviceTypeWithName`, `DeviceName`): name starts with `MELK-O` → **BleDeviceType SYMPHONY (30)** (addressable "symphony" chain; `…WCT/WCF` suffix would make it SYMPHONY_WCT, `P`/`Q` in name → ONE_DRAG_MORE). It is **not** `MELK-2CHOA10` (two-channel). Consequences found in code:
- GATT FFF0/FFF3/FFF4, **E1 9-byte frames** (`7E LEN CMD p0..p4 EF`), `appType=2, appVersion=1`.
- **Not encrypted** unless the advertised name contains the literal `ELK-*` (e.g. `MELK-*OA10`/`ELK-*…`). If the name you see in the scan list has a `*`, tick "encrypted" in the site.
- Scene DIY = **classic** (C1: 0x32/0x33/0x34 frames). Not Enhanced (`MELK-OG/OH`), not OD31 (`MELK-OD31`), not light-strip (`MELK-OF`). No protect code (`OA22` only), no phone-mic mode (`OA31` only).
- Effects use the **Symphony mode list** with sub-byte 6, not the RGB-mode list.

## OA10 command cheat-sheet (all E1 frames, hex)
| Action | Frame |
|---|---|
| Power on / off | `7E 07 04 FF 01 01 02 01 EF` / `7E 07 04 00 01 00 02 01 EF` |
| Brightness 0-100 | `7E 04 01 BRI 01 FF 02 01 EF` (lamp-type byte 01=RGB assumed) |
| RGB colour | `7E 07 05 03 R G B 10 EF` |
| Speed 0-100 | `7E 07 02 SPD FF FF FF 00 EF` |
| **Effect (Symphony mode)** | `7E 07 03 ID 06 FF FF 00 EF`, ID from `site/sy_modes.json` (234 modes: Basic 47, Curtain 20, Trans 20, Water, Flow, Tail, Run, RunBack, Other) |
| Mic rhythm (on-lamp mic) | `7E 07 03 ID 04 FF FF 00 EF`, ID 128-135 (energy/rhythm/spectrum/scroll ×2) |
| Built-in scene | `7E 07 31 SC 07 FF FF 00 EF`, SC from `ELKSymphonyScene` (1 sunrise … 28 warning, 100 running, 150/152 time machine, 154/155 meteor, 156 fireworks show) |
| **Number of LEDs** (10-1000) | `7E 07 21 LO HI 00 FF 00 EF` (cmd 33 SPILED_PARAM; N little-endian) |
| Colour order | `7E 07 81 a b c FF 00 EF`, R=1,G=2,B=3 (e.g. RGB = 01 02 03, GRB = 02 01 03) |
| Collapse (symmetric/mirror) mode | `7E 07 22 00|01 FF FF FF EF`-style: cmd 34, params `{v,FF,FF,FF}` → `7E 07 22 v FF FF FF 00 EF` |
| Sync code (pairing groups) | cmd 114: params 3 bytes |
| Clock, timers, scene DIY | see sections above (C1 classic scene DIY, multi-timer) |
Effect favourites ("collect mode", up to 50): `SymphonyCollectProtocol` (not yet decoded).
