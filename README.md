# Tampermonkey script layout

This repository keeps the CaseNet userscript and supporting research materials organized by purpose.

## Repository structure

- `src/tampermonkey/` — maintainable userscript source parts grouped by feature.
- `src/deferred/` — retained Google Voice and older case-number batch code, excluded from the install bundle; see `docs/deferred-features.md`.
- `dist/` — generated build outputs intended for install/publish workflows.
- `scripts/` — utility scripts (including build tooling).
- `docs/` — requirements, analysis notes, and implementation documentation.
- `assets/images/` — project images and visual references.
- `data/network-captures/` — raw HAR/text captures used for parsing and debugging.
- `data/jotform-captures/` — captured Jotform DOM/table examples for visual/table changes.
- `data/reference/` — static reference artifacts used during development.
- `userscripts/standalone/` — independent helper userscripts outside the main bundle.

## Install or update

New users can open the [Install / Update ICBiNCn link](https://github.com/mscott1000/ICBiNCn/releases/latest/download/ICBiNCn.user.js), confirm in Tampermonkey, and refresh Case.net. Tampermonkey checks that release for future updates when update checks are enabled.

For one existing installation, first export a Tampermonkey backup that includes script storage. Replace the old script's contents in its existing Tampermonkey editor with the current `dist/ICBINCN.user.js.txt`, save, and refresh Case.net. Confirm that settings still work and exactly one ICBiNCn entry is enabled. Old paste-installed copies have a dated name and a higher numeric version, so the install link may create a separate entry. Pilot the migration before sharing the link widely.

## Publish the next release

1. Edit the source files, then increase `@version` in `src/tampermonkey/00-preamble.js` (for example, from `2.001` to `2.002`). Update the release entry in `AGENTS.md`. Keep the name, namespace, and update URLs unchanged.
2. Build and test:

   ```bash
   python scripts/build_tampermonkey.py --release-dir /tmp/icbincn-release
   node --check /tmp/icbincn-release/ICBiNCn.user.js
   node --test tests/*.test.cjs
   ```

3. Commit the source and regenerated `dist/ICBINCN.user.js.txt`. Open a PR and verify the approved release commit. Build again from the commit you will release.
4. Publish the two assets together. Replace `2.002` with the version you are releasing and run this from that approved, pushed commit:

   ```bash
   gh release create v2.002 /tmp/icbincn-release/ICBiNCn.{user,meta}.js \
     --target "$(git rev-parse HEAD)" --title "ICBiNCn 2.002" --generate-notes --latest
   ```

5. Open the install link in Chrome and check the version at the bottom right of the ICBiNCn home pane. To test automatic delivery, start with the previous URL-enabled version in a test profile and have Tampermonkey check for updates.

## Source map

The source parts are numbered so they concatenate in the correct order. The current breakdown mirrors the major functional areas of the original script, including storage, helpers, page detection, search automation, parsing, UI, and initialization.

## Design notes

- Codex repository navigation map: `docs/repository-map-for-codex.md`
- Case-number batch UI discovery checklist: `docs/case-number-batch-ui-requirements.md`
- Jotform visual-change data requirements: `docs/jotform-table-visual-change-instructions.md`

## Casey logo

`assets/images/ICBINCN Logo_Casey.png` is the original transparent PNG supplied on November 10, 2026. Its alpha channel is preserved in the active Help and tab-icon images (also referenced by the archived Jotform/Sheets integrations). The older opaque JPEG assets have been replaced; the original PNG is stored without re-encoding.

## Legacy Casey integrations

The obsolete Weekly Call Log and Jotform integrations are archived outside the active bundle in `src/legacy/casey-integrations/`. See its README for the retained sources, wiring, supporting data, and retooling notes.
