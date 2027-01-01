# BREATH film

A 38-second vertical film (1080 × 1920, 30 fps, H.264 + AAC) that introduces BREATH: what it is, its features and "My Vape", to keep
and to show people. There are two of it, **Korean and English**: the same film, the same timing and sound, with every text and every app
screen in its language. It is made from the app itself — the real 3D vape (a film copy of `js/vape3d.js`), real screens of the app, the
app's fonts and colours — and its sound is synthesised from scratch (`sound.js`, with every cue in `score.js`), in the family of
phantom.land's interface sounds but none of theirs. Nothing in the app or the about page is changed by it.

The story, on a 120 BPM grid: the logo on the sea rings → "전자담배, 끊고 싶어요?" → "BREATH랑 같이 끊어 봐요." over the real home screen →
나의 vape (everything there is to choose from: all 7 types, 54 flavours, 56 colours, 24 two-tones and 17 patterns; then the one character it
lands on, a tank of grape liquid in pink-to-violet two-tone; then the fight: every vape-free day lands a hit, D-30 / 300 → D-12 / 127) → SOS breathing (the one quiet
moment) → the daily check-in → the coach → "읽고, 풀고, 도움받고." → the 30-day grid to D-DAY → K.O. → the logo again, with
gwanhyeon.kr/breath/about/ and "만 14세부터 쓸 수 있어요". The storyboard lives outside the repository; the scene files say what each part does.

The film is **rendered**, not recorded: `index.html` can draw any moment, on its own clock (`clock.js`), so every render comes out
the same, however slow the computer is.

## Make the MP4

```
python3 film/tools/render.py all --jobs 3                 Korean  → film/out/BREATH-film.mp4
python3 film/tools/render.py all --jobs 3 --lang en       English → film/out/BREATH-film-en.mp4
```

`--jobs 3` takes the pictures in three parts at the same time, each in its own Chrome. The command takes every picture (`film/out/frames/`, in English
`film/out/frames-en/`), makes the sound (`film/out/sound.wav`, the same in both languages), encodes both into the MP4 in a headless Chrome (WebCodecs), and checks the result (plays it back and compares frames, reads the sound,
asks macOS for its duration and codecs). `film/out/` is not committed.

Needs only what is on the Mac: Python 3 and Google Chrome. The script starts its own local web server and its own headless Chrome.

Steps one at a time: `render.py frames`, `render.py sound`, `render.py mp4`, `render.py check`. `sound --mix sfx` and `mp4 --mix sfx`
make a second version with the sound effects only (no pad, no pulse): `film/out/BREATH-film-sfx.mp4`.
A look at single moments: `render.py peek 1.5 7.2 14 --sheet film/out/peek.png`. In a browser: `film/index.html?t=12.5` (one moment),
`?lang=en` (the English film), `?play=1` (plays roughly), `?safe=1` (shows the area Instagram's buttons leave free), `?only=<scene ids>`.

Two kinds of pictures have to be there first (`film/shots/` is not committed). The stills of the My Vape part, every type, pattern and flavour:
`python3 film/tools/wall.py` → `film/shots/wall/`, about two minutes. The real app screens in `film/shots/` come from `python3 film/tools/shots.py dark` and `… light`, with `--lang en` for the English ones (demo records,
390 × 844 at 3×, the day set to 1 January 2027, the vape is the character the film designs).

## Two languages in the scenes

`F.lang` is `'ko'` or `'en'`; `F.tr(ko, en)` picks a text or a number, `F.shot(name)` an app screen in that language. Timing and motion are the same; only
texts, screens and what depends on their size have two values. `FILM.shift` (set in `index.html`) starts the scenes of `30-…`, `40-…` and `50-…` four
seconds later than the numbers written in them (the My Vape part grew by four seconds).

## Files

| | |
|---|---|
| `index.html` | the film page: loads the clock, the fonts, the 3D vape, the helpers, the scenes and the score |
| `vape3d-film.js` | the film's copy of the app's `js/vape3d.js` (made by a script from it): no vapour, no sparks, a softer floor ring and flash, quick fruit swaps, the fruit can shrink away, the camera can be held still, liquid that fills its tank and moves, clean rounded bodies. Edit `tools/vape3d_copy.py`, not this file |
| `clock.js` | the film's clock: time, animation frames, timers and random numbers only move when the renderer says so |
| `engine.js` | the timeline: scenes, sound cues, motion blur, getting ready, one frame at a time |
| `lib.js`, `fx.js`, `parts.js` | helpers: easing, keyframes, text, rolling numbers; rings, tunnels, the login screen's row sweep, screens in 3D; the app's pieces (3D vape, the film's character `PARTS.HERO`, SOS circle, HP line, days) |
| `scenes/` | `00-grain.js` (the grain over every frame), `10-open.js` (S01–S03), `20-myvape.js` (S04–S08), `30-sos-checkin.js` (S09–S10), `40-coach-more.js` (S11–S12), `50-finale.js` (S13–S15) |
| `score.js` | every sound cue of the film, the pulse and the pad's movement |
| `sound.js` | every sound, made in an OfflineAudioContext, mixed to about −14 LUFS |
| `tools/render.py` | renders, encodes, checks |
| `tools/encode.html`, `tools/mp4.js` | the encoder (H.264 High, BT.709 limited range, AAC 192 kb/s) and a small MP4 writer (index first, edit list for the AAC priming) |
| `tools/check.html` | plays the MP4 back in Chrome and compares it with the pictures |
| `tools/shots.py` | takes the real app screens |
| `tools/wall.py`, `wall.html`, `wall.js` | photograph every vape type, pattern and flavour from the 3D, for the My Vape part |
| `tools/vape3d_copy.py` | makes `vape3d-film.js` from the app's `js/vape3d.js` |

In the film the 3D vape never lets out vapour and never stands beside an e-liquid bottle (`vape3d-film.js`, `parts.js`), whatever the app does.
The letters "AI", the community tab and home's vaping-count chips never show in the film's crops of the app screens.
