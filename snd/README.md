# Game sounds

`design.py` makes every sound in `skin/sounds.js`. It needs Python 3 with numpy and scipy, and ffmpeg.

1. Download the instruments it uses into `snd/inst/` (each is a MIDI.js soundfont file), for example:
   `https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/marimba-mp3.js`
2. `cd snd && python3 design.py` renders them to `snd/out/*.mp3`.
3. Pack them into `skin/sounds.js` as base64 (see the history of this folder for the one-liner).

Instrument recordings: Fluid R3 GM soundfont by Frank Wen, CC BY 3.0, via the MIDI.js soundfonts by Benjamin Gleitzman.
