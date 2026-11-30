# Casey winter skin

The saved winter skin was activated on 2026-11-30 through `assets/casey-name-search/skins/active.json`. The Original skin remains available. To switch back, set `skin` to `original` in that file, then run the asset builder and userscript builder.

- `index.html`: Original/Winter switch, play/pause, and actual-size/2× inspection across the three pass positions.
- `standalone.html`: self-contained offline preview with both skins embedded. Open in a browser.
- `build-winter-skin.cjs`: deterministic canvas assembly using the original 18-frame sprite, original body-bob values, generated hat accessory, and a snow ground layer. Requires Playwright and Chromium; no original files are overwritten.
- `../../assets/casey-name-search/skins/original.json`: records the existing approved animation as Original, with its original asset hashes.
- `../../assets/casey-name-search/skins/winter/`: separate preview assets and manifest. Original body pixels below the accessory region remain byte-identical in every frame; the frame count, pose sequence, frame timing, and scrolling period are unchanged.

The placement adjustment lifts the figure/ground/caption layer by 10 rendered screen pixels, accounting for UI scale. Only figure captions change to `1/3 - Criminal`, `2/3 - Traffic/Municipal`, and `3/3 - Municourt`. Status-bar messages are untouched.

The hat was generated as a separate accessory using the existing Casey artwork as its style reference. The figure was not redrawn. The selected skin is embedded by the asset builder; the hat source and preview files are not bundled.
