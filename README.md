# LotusLamp X / MELK-OA10 – BLE protocol & web controller

Reverse-engineered Bluetooth LE protocol of the **LotusLamp X** app (`com.szelk.ledlamppro`, v5.22.07), with a single-file **Web Bluetooth** controller focused on the **MELK-OA10** LED chain.

**Live site:** https://wotzlaff.github.io/lotus-lamp-web/

## Contents

| Path | Description |
|------|-------------|
| `site/` | Static website: `index.html` (one page with hash-routed sections: start, controller, effects, protocol, app, so the Bluetooth connection survives navigation); `router.js`, `control.js`, `effects.js`, `common.js`, `style.css`; `sy_modes.json` is the effect list |
| `PROTOCOL.md` | Protocol documentation: GATT, frame formats, commands, encryption, timers, scene DIY, MELK-OA10 cheat sheet |
| `HANDOFF.md` | Working notes: how the analysis was done, known gaps, next steps |

## Quick facts

- GATT service `0000fff0-…`, write `0000fff3-…`, notify `0000fff4-…`
- Basic frame: `7E LEN CMD p0 p1 p2 p3 p4 EF`, e.g. power on `7E 07 04 FF 01 01 02 01 EF`
- MELK-OA10 is classified as a Symphony (addressable) device; frames are unencrypted unless the advertised name contains a literal `*`

See [`PROTOCOL.md`](PROTOCOL.md) for details.

## Usage

Open the live site in **Chrome or Edge** (Web Bluetooth; needs https or `localhost`), click Connect, and choose the lamp. To run locally: `cd site && python3 -m http.server`.

## Status

Not yet verified on hardware. Known uncertainties (brightness lamp-type byte, timer weekday mapping, reply formats) are listed in `PROTOCOL.md` and `HANDOFF.md`. Reports of working or failing frames are welcome.

## Deployment

`.github/workflows/pages.yml` publishes `site/` to GitHub Pages on every push to `main`.

## Disclaimer

Unofficial, independent interoperability research; not affiliated with the app's vendor. The app binaries and decompiled sources are intentionally not included.
