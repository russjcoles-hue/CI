# The CI Game

A board game for continuous improvement, built to run as a phone app.

Open the site on your phone, then add it to your home screen:

- **iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** menu → Install app

It works offline once it's been opened.

## Android app

There's also an Android app, which keeps itself up to date:
[download the latest APK](https://github.com/russjcoles-hue/ci/releases/latest/download/CI-Game.apk).

Every change to the game builds a new APK and publishes it as a release (`.github/workflows/android.yml`).
The app's version is the newest entry in the in-game patch notes plus the build number, e.g. 0.4.7.
When the app opens it checks the latest release and offers the update.

The app is a small WebView wrapper in `android/`: the game ships inside it, fonts included, so it works with no signal.
The signing key in `android/` is fixed so each build installs over the last one.

This is the generic version, with no company content. It's built from the main CI Game source by `build_app.py`.
