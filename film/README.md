# BREATH film

The introduction page (`about/`) as a film: 58 seconds, vertical (1080 × 1920, 30 fps, H.264 + AAC), short enough for one Instagram Story.
There are two of it, **Korean and English**: the same pictures, timing and sound, with every word and every app screen in its language.
Nothing in the app or on the introduction page is changed by it; whatever the film needs from them is copied by script.

It is laid out like the page: a 3D picture on top, a heading under it, one line under that, and one thing coming apart into the next. Twelve pages:

| page | what it says | seconds |
|---|---|---|
| `what` | what BREATH is, the name in a ring that closes | 0–4 |
| `sos` | the SOS button, then the app's breathing circle | 4–8.7 |
| `today` | the real checklist and the 30-second check-in | 8.7–12.7 |
| `coach` | the coach, who answers by fixed rules | 12.7–17.3 |
| `journey` | the days filling up, a badge | 17.3–21.3 |
| `read` | short reads, the teen guide, the mini games | 21.3–26.7 |
| `vape` | My Vape: the character made from one's vape is the opponent; each vape-free stretch cracks it, at 30 days it falls apart | 26.7–34.7 |
| `slip` | after a slip you just start again | 34.7–38.7 |
| `help` | free counselling (1388, 1544-9030), one's reasons, the letter to oneself | 38.7–44 |
| `kept` | no real name or school; records stay on the device | 44–48 |
| `start` | pick a quit date, then one step a day | 48–52 |
| `try` | try it first, the address, 14 and up | 52–58 |

Rules it keeps: it must never make vaping look nice and never sound like an advertisement. No vape before the seventh page; no vapour, fruit, bottle, sparkle or
glow; no breathing-in sound; no "AI", community tab or vaping-count chips in the app screens. Words stand long enough to be read (11 Korean or 15 English
characters a second, plus 0.6 s) and keep clear of Instagram's own buttons (nothing above y 250 or below y 1500; y 1500–1580 is free for a link sticker).

The film is **rendered**, not recorded: every picture is a function of the film's time (`clock.js`, `timeline.js`), so every render comes out the same.

## Make the MP4

```
python3 film/tools/render.py all --jobs 4                 Korean  → film/out/BREATH-film.mp4
python3 film/tools/render.py all --jobs 4 --lang en       English → film/out/BREATH-film-en.mp4
```

A few minutes each. `--jobs 4` takes the pictures in four parts at the same time, each in its own headless Chrome. The command takes every picture
(`film/out/frames/`, in English `film/out/frames-en/`), makes the sound (`film/out/sound.wav`, the same in both languages), encodes both into the MP4 (WebCodecs)
and checks the result (plays it back and compares frames, reads the sound, asks macOS for its duration and codecs). `film/out/` is not committed.

Needs only what is on the Mac: Python 3 and Google Chrome.

Steps one at a time: `render.py frames`, `render.py sound`, `render.py mp4`, `render.py check`. One instrument alone: `render.py sound --mix cello --raw`.
A look at single moments: `render.py peek 1.5 7.2 14 --sheet film/out/peek.png`. In a browser: `film/index.html?t=12.5` (one moment),
`?lang=en` (the English film), `?play=1` (plays roughly), `?safe=1` (shows the area Instagram's buttons leave free).

The real app screens have to be there first (`film/shots/`, not committed): `python3 film/tools/shots.py light --phone --lang ko|en --port 9382 <names>`.

## The sound

A small piece for piano and a few strings, written note by note in `score.js` and played by `sound.js` from recordings of real instruments, with a handful of real
everyday sounds (a pencil tick, a page, a finger on a phone, a breaking tile, a piece of wood set down). Nothing is synthesised except the room they stand in.
All recordings are public domain (CC0); `samples/SOURCES.md` names them. To change the notes: edit `score.js`, run `render.py sound`; if it says that a recording is
missing, download it again and run `tools/samples.py <folder> --used film/out/used.json`.

## Files

| | |
|---|---|
| `timeline.js` | the film's time: how many beats each page has (one beat = 2/3 s). Pictures, words and music all read it |
| `scenes/10-pages.js` | the twelve pages: their words in both languages and which picture stands over them |
| `pages.js`, `world.js` | how a page looks (paper, words) and the one 3D stage behind all of them |
| `page3d.js` | the film's copy of the introduction page's 3D pictures, made by `tools/page3d_copy.py` from `js/stage*.js` and `js/about-lungs.js`. Edit the script, not this file |
| `objects.js` | what the film changes in those pictures (calmer, larger, a few pieces of its own) |
| `scenes/12-mark.js`, `20-phone.js`, `30-opponent.js`, `00-grain.js` | the name in the ring; the breathing circle, the phone and its cards; My Vape; the grain over every frame |
| `vape3d-film.js` | the film's copy of the app's 3D vape, made by `tools/vape3d_copy.py` from `js/vape3d.js`. Edit the script, not this file |
| `clock.js`, `engine.js`, `lib.js`, `parts.js` | the film's clock, the engine that draws one moment, small helpers, the app's pieces |
| `score.js`, `sound.js`, `samples/` | the notes, the player, the recordings |
| `tools/render.py` | renders, encodes, checks (`encode.html` and `mp4.js`: the encoder and a small MP4 writer; `check.html`: plays the MP4 back) |
| `tools/shots.py`, `tools/samples.py` | takes the real app screens; prepares the recordings |

`F.lang` is `'ko'` or `'en'`; `F.tr(ko, en)` picks a text or a number, `F.shot(name)` an app screen in that language.
