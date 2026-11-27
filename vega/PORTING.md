# Porting Wholphin to Vega OS (Fire TV Stick, Vega OS 2.x)

Wholphin is a Kotlin / Jetpack Compose Android TV app. Vega OS does not run
APKs: apps are React Native for Vega packages (`.vpkg`) built with the Vega SDK.
So this is a rewrite in TypeScript + React Native 0.83, keeping Wholphin's
features, layout ideas and D-pad navigation. The Android app in `app/` stays
untouched as the reference implementation (and so upstream changes can still be
merged). The Vega app lives in `vega/`.

## License

Wholphin is **GPL-2.0 (version 2 only)**, per `LICENSE` and `CONTRIBUTING.md`.
A port that translates its code, strings, icons and layouts is a derivative
work, so:

- `vega/` is licensed GPL-2.0, with the original `LICENSE` copied in and
  upstream credit kept in the README and on an in-app About / License screen
  (Wholphin already has one, `ui/components/LicenseInfo.kt`).
- Translated files carry a notice that they are derived from Wholphin and
  were changed.
- Anyone you give the `.vpkg` to must be able to get the source (this public
  fork covers that).
- Dependencies must be GPL-2.0 compatible if you ever distribute builds.
  `@jellyfin/sdk` is MPL-2.0, which explicitly allows combination with GPL-2.0.
  **Shaka Player and hls.js are Apache-2.0, which is not GPL-2.0-only
  compatible**, so the plan avoids them (see Playback). Purely personal use
  on your own stick is not restricted by the GPL either way.
- The Amazon `@amazon-devices/*` SDK packages are the platform's own system
  libraries; the same situation as the existing Fire OS build on the Amazon
  Appstore.

## What can be reused

| From Wholphin | Reuse |
| --- | --- |
| Feature set, screen list (`ui/nav/Destination.kt`), home row model (`data/model/HomeRowConfig.kt`) | Directly, as the spec |
| Jellyfin API usage (which endpoints, filters, fields) | Re-expressed with the official TypeScript SDK `@jellyfin/sdk`, which mirrors the Kotlin SDK Wholphin uses |
| Playback logic: playback-info negotiation, progress reporting, resume, next-up, skip-back-on-resume, D-pad seek acceleration | Ported as plain TS modules with unit tests |
| Device profile (`services/DeviceProfileService.kt`) | Rewritten for Vega's decoders, same structure |
| 674 strings + ~45 translations (`res/values*/strings.xml`) | Converted by script to JSON for i18n |
| Color themes (`ui/theme/colors/*`) | Converted to TS theme objects |
| Font Awesome font and vector icons | Copied / converted to SVG |
| Kotlin UI code, Hilt, Room, DataStore, ExoPlayer, MPV, WorkManager, Android TV provider | Not reusable. Replaced by React Native components, AsyncStorage, the Vega W3C media player, and nothing (TV provider has no Vega equivalent yet) |

Amazon's `vega-video-sample` (MIT-0) is the reference for the player surface,
focus handling and project setup; MIT-0 code can be used under GPL-2.0.

## Architecture (vega/)

- `src/api/` Jellyfin client wrapper (auth, Quick Connect, items, playback info, reporting)
- `src/state/` server/user session, preferences (AsyncStorage)
- `src/playback/` device profile, stream URL building, progress reporter, seek logic
- `src/focus/` D-pad helpers (focusable card, rows, drawer, back handling)
- `src/screens/` Setup, Home, Library, Detail (movie / series / season), Search, Player, Settings
- `src/i18n/`, `src/theme/` generated from Wholphin resources

## Playback

The Vega W3C `VideoPlayer` plays progressive files natively. Adaptive HLS/DASH
needs an MSE player (Shaka), which has the license problem above, so:

1. **Direct play** (`/Videos/{id}/stream?static=true`) when the device profile says
   the container + codecs are supported (H.264/HEVC/AV1?/VP9, AAC/AC3/EAC3, MP4/MKV to be confirmed on the stick).
2. **Progressive transcode** (Jellyfin transcoding profile with `Protocol=http`,
   MP4/TS) otherwise. Seeking restarts the stream with `StartTimeTicks`.
3. Optional later: an HLS path via Shaka behind a build flag, for personal builds only.

Subtitles: text subtitles from Jellyfin as WebVTT text tracks on the player;
image subtitles (PGS) are burned in by the server.

## Steps

1. **Scaffold** — Vega RN 0.83 project, TS, Jest, manifest. ✅
2. **Connect** — add server, login with password or Quick Connect, pick user, remember sessions. ✅
3. **Home** — Continue Watching, Next Up (combined option), Latest per library, nav drawer. ✅
4. **Browse** — library grid with sort, movie and series details, seasons, episodes, favorites. ✅ (filters later)
5. **Play** — player surface, direct play / transcode, resume, progress + stop reporting, D-pad seek, OSD, audio + subtitle choice, next episode autoplay. ✅ written, needs testing on the stick
6. **Search**. ✅
7. **Settings** — playback prefs, themes, account. ✅ (home row customization and language picker later)
8. **Later** — trickplay, chapters, skip intro/credits (media segments), collections/playlists, Live TV & DVR, music, Seerr, PIN-protected profiles, screensaver.

Each step is a commit on the `vega-port` branch.

## Building and installing (needs your machine)

The Vega SDK runs on **macOS or Linux only; Windows and WSL are not supported**,
and it can't be installed in the cloud environment I'm working in. So I write
the code and check it with TypeScript and unit tests here, and the `.vpkg` build
and install happens on a Mac or Linux machine (a Ubuntu VM on Windows works):

```sh
curl -fsSL https://sdk-installer.vega.labcollab.net/get_vvm.sh | bash && source ~/vega/env
cd vega && npm install && npm run build:app
# Fire TV Stick: Settings > My Fire TV > About > press select 7 times on the device name,
# then Developer options > Developer Mode, note the 6-digit code
vega devmode login
vega devmode enable-device --code <code>
npm run app:install   # vega device install-app --dir .
npm run app:launch    # vega device launch-app
```

Developer mode needs a (free) Amazon Developer account.

Note: the manifest targets OS 2.0 (`[os.version] target = "2.0"`) because the
current Vega SDK (2.0.x) only accepts 1.2 and 2.0 as targets; apps built for 2.0
run on Vega OS 2.1.
