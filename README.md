# The CI Game

A board game for continuous improvement, built to run as a phone app.

Open the site on your phone, then add it to your home screen:

- **iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** menu → Install app

It works offline once it's been opened.

## Android app

There's also an Android app, which keeps itself up to date:
[download the latest APK](https://github.com/russjcoles-hue/ci/releases/latest/download/CI-Game.apk).
The same game also comes as one self-contained HTML file that works from disk with no internet:
[download the latest HTML](https://github.com/russjcoles-hue/CI/releases/latest/download/CI-Game.html).
It's built from exactly the same files as the app (`android/single_html.py`), so the two always match.

Every change to the game builds a new APK and publishes it as a release (`.github/workflows/android.yml`).
The app's version is the newest entry in the in-game patch notes plus the build number, e.g. 0.4.7.
When the app opens it checks the latest release and offers the update.

The app is a small WebView wrapper in `android/`: the game ships inside it, fonts included, so it works with no signal.
The signing key in `android/` is fixed so each build installs over the last one.

## 3D art

The characters, counters, dice, tray, money, board squares, the improvement scenes on every board's process squares and the main menu's rooms are rendered 3D art, in `skin/3d`.
They're modelled in code and rendered in Blender by the scripts in `tools/ci3d`, which has its own README.
`skin/ch3d.js` stacks and colours the character layers, so every option in the character maker works with any colours.

## Chess Coach

A second app in the same repo, in `chess/`: a chess course for complete beginners (32 lessons), practice puzzles, game reviews with a rating and profile, Mate watch,
and a computer opponent at four levels with coach helpers. Play it at
[russjcoles-hue.github.io/CI/chess](https://russjcoles-hue.github.io/CI/chess/), or get the Android app from its
newest `chess-v…` release on the [releases page](https://github.com/russjcoles-hue/CI/releases).

- `chess/js/engine.js` has the rules and the computer; `lessons.js` and `puzzles.js` hold the course;
  `notes.js` holds the patch notes (the newest entry sets the app's version).
- `node chess/tests/engine.test.js` checks the rules against known move counts, and
  `node chess/tests/content.test.js` checks every lesson position and puzzle.
- Both Android apps come from the one project in `android/` as two flavours (`ci` and `chess`).
  Chess Coach releases are tagged `chess-v…` and never marked latest, so they don't get mixed up with the CI Game's.

This is the generic version, with no company content. It's built from the main CI Game source by `build_app.py`.
