"""Refresh the existing app's journey sources without changing the data edition."""
import argparse
from pathlib import Path
import journeys, origins, portable

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Update the local entry after edition checks')
    args = parser.parse_args()
    path = Path(__file__).resolve().parents[1]/'Hapa-Constellations'/'index.html'
    original = path.read_text()
    updated = journeys.render(original)
    # This renderer is deliberately presentation-only.
    for marker in (origins.KEY, origins.TAG, journeys.PRIMER_TAG, '<script id="shell" type="text/plain">'):
        if original.split(marker)[1].split('</script>')[0] != updated.split(marker)[1].split('</script>')[0]:
            raise ValueError('Source changed. Follow the edition workflow for '+marker)
    portable.guard(updated)
    size = len(updated.encode())
    if size > 25 * 1024**2:
        raise ValueError('Page exceeds offline cap')
    if updated == original:
        print('Presentation current',size)
    elif args.write:
        tmp = path.with_suffix('.html.rendering')
        with tmp.open('x',encoding='utf-8') as dst:
            dst.write(updated)
        tmp.replace(path)
        print('Updated entry only', size, 'bytes')
    else:
        parser.error('Presentation differs. Review source, then run with --write.')
if __name__ == '__main__':
    main()
