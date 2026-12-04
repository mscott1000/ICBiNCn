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

bundle = '\n'.join(part.read_text().rstrip() for part in parts) + '\n'
metadata, marker, _ = bundle.partition('// ==/UserScript==')
if parts[0].name != '00-preamble.js' or not marker or not metadata.startswith('// ==UserScript==\n'):
    raise SystemExit('The bundle must start with the userscript metadata from 00-preamble.js')
metadata += marker + '\n'

output = ROOT / 'dist' / 'ICBINCN.user.js.txt'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(bundle)
print(f'Wrote {output.relative_to(ROOT)}')

if args.release_dir:
    args.release_dir.mkdir(parents=True, exist_ok=True)
    for filename, content in [('ICBiNCn.user.js', bundle), ('ICBiNCn.meta.js', metadata)]:
        asset = args.release_dir / filename
        asset.write_text(content)
        print(f'Wrote {asset}')
