from argparse import ArgumentParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / 'src' / 'tampermonkey'
parser = ArgumentParser(description='Build the ICBiNCn userscript.')
parser.add_argument('--release-dir', type=Path, help='Also write the two GitHub release assets here.')
args = parser.parse_args()

# Only active modules are bundled. src/deferred/ is retained for future development.
parts = sorted(SOURCE_DIR.glob('*.js'))
if not parts:
    raise SystemExit(f'No source parts found in {SOURCE_DIR}')

# Keep the permanent user-provided introduction ahead of userscript metadata.
introduction = SOURCE_DIR / '00-introduction.js'
if not introduction.is_file() or parts[0] != introduction:
    raise SystemExit('The permanent 00-introduction.js header must exist and be the first source part')

bundle = '\n'.join(part.read_text().rstrip() for part in parts) + '\n'

output = ROOT / 'dist' / 'ICBINCN.user.js.txt'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(bundle)
print(f'Wrote {output.relative_to(ROOT)}')

if args.release_dir:
    # Keep the metadata at the top of the URL-installed script.
    preamble = parts[1]
    metadata, marker, body = preamble.read_text().partition('// ==/UserScript==')
    if preamble.name != '00-preamble.js' or not marker or not metadata.startswith('// ==UserScript=='):
        raise SystemExit('Missing userscript metadata in 00-preamble.js')
    metadata = metadata + marker + '\n'
    script = '\n'.join([metadata.rstrip(), introduction.read_text().rstrip(),
                        body.strip(), *(part.read_text().rstrip() for part in parts[2:])]) + '\n'
    args.release_dir.mkdir(parents=True, exist_ok=True)
    for filename, content in [('ICBiNCn.user.js', script), ('ICBiNCn.meta.js', metadata)]:
        asset = args.release_dir / filename
        asset.write_text(content)
        print(f'Wrote {asset}')
