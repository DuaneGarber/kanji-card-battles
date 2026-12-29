# Brushfall

A run-based kanji deckbuilder for the browser. Play kanji parts, fuse them into real kanji to attack,
learn new kanji along the way, and beat bosses that are kanji you still have to learn.

**Play:** download or clone this repo and open `index.html` in a browser. There is nothing to install or build.

## How a run works

- **Three-part kanji** cost no ink and hit much harder. A label says when your cards hide one, but not which. After two turns
  without one, the draw helps a little (`helpTriple` in `js/engine.js`).
- **The kanji on the sheet can grow**: add 心 to 音 and it becomes 意. This also costs no ink. The sheet clears each turn.
- **The inkstone** holds parts you can use every turn. You start with 日 and 口 and earn up to two more from elites.
- **Rewards are whole kanji.** You get the parts you lack, and that kanji deals more damage for the rest of the run.

Difficulty per chapter is `TUNE` in `js/engine.js`.

## How the kanji are checked

`tools/build_data.py` writes `js/data.js` from the open datasets in `sources/`. A fusion is accepted only if:

1. KanjiVG's stroke groups for those parts use every stroke of the kanji exactly once, and
2. the cjkvi-ids structure data gives the same parts.

A kanji can grow into another only if both datasets show it as a whole piece of the bigger one.

Every reading and meaning must appear in KANJIDIC2, and every example word in JMdict.
Six recipes needed a look by hand, listed as `REV` in `tools/build_data.py`. For 争 告 先 単 与 the two datasets
only name a piece differently. 飛 has no official parts, so its cards are stroke groups, and the game says so.

| Command | What it does |
| --- | --- |
| `python3 tools/build_data.py -v` | Rebuild `js/data.js` and print every recipe |
| `python3 tools/build_data.py -g` | Rebuild and print every way a kanji can grow |
| `node test/check.js` | Recheck the finished data file against the sources |
| `node test/sim.js 300 0.6 n4` | A bot plays 300 runs with N4 bosses, to check balance |

Bosses come from the set picked on the title screen: N5 (18 kanji), N4 (90), N3 (124) or N3 picks, a hand-made set of 29.
A boss whose question you miss comes back in a later run. Quiz answers that are too close in meaning are kept apart by
`NEAR` and `ALIKE` in `js/engine.js`, and `test/check.js` checks every set's questions.

To change the picks or the known kanji, edit `sources/levels.json` (and `sources/bosses.json`, `sources/words.txt`, `sources/words2.txt`).
New kanji also need fresh source slices: see `tools/vendor_sources.py`.

## Sources and licenses

- Stroke drawings and part groups: [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0. `js/data.js` and `sources/kanjivg.json` are adapted from it and stay under that license.
- Structure data: [cjkvi-ids](https://github.com/cjkvi/cjkvi-ids), derived from the CHISE project (GPLv2). Used only for checking.
- Readings, meanings, words: [KANJIDIC2 and JMdict](https://www.edrdg.org/edrdg/licence.html), © EDRDG, CC BY-SA.
