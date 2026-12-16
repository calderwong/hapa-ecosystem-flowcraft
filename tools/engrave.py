"""Refresh the existing app's journey sources without changing the data edition."""
import argparse
from pathlib import Path
import delivery, companion, journeys, origins, portable, public_state, versus_preview

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Update the local entry after edition checks')
    args = parser.parse_args()
    path = Path(__file__).resolve().parents[1]/'Hapa-Constellations'/'index.html'
    stored = path.read_text()
    original = delivery.expand(stored,path.parent)
    packed, extra = versus_preview.link(original, path.parent)
    updated = journeys.render(packed)
    # This renderer is deliberately presentation-only.
    for marker in (origins.KEY, origins.TAG, journeys.PRIMER_TAG, '<script id="shell" type="text/plain">'):
        if original.split(marker)[1].split('</script>')[0] != updated.split(marker)[1].split('</script>')[0]:
            raise ValueError('Source changed. Follow the edition workflow for '+marker)
    portable.guard(updated)
    size = len(updated.encode())
    if size > 25 * 1024**2:
        raise ValueError('Page exceeds offline cap')
    updated, members = delivery.split(updated)
    delivery.install(path.parent,members,args.write)
    editions = {path:(stored,updated)}
    agent_path = path.parent/'agent-data.html'
    if agent_path.exists():
        editions[agent_path] = (agent_path.read_text(), public_state.render_lab_context(public_state.render_agent_page(path.parent)).decode('utf-8'))

    for name in companion.ARCHIVES:
        source = path.parents[1]/('Hapa-Constellations-'+name+'.html')
        old = source.read_text()
        editions[source] = (old,companion.render(old,name))
    if extra and args.write:
        versus_preview.write_once(*extra)
    for target,(prior,edition) in editions.items():
        if prior == edition:
            print('Presentation current',target.name,len(edition.encode()))
        elif args.write:
            tmp = target.with_suffix('.html.rendering')
            with tmp.open('x',encoding='utf-8') as dst:
                dst.write(edition)
            tmp.replace(target)
            print('Updated',target.name,len(edition.encode()),'bytes')
        else:
            parser.error(target.name+' differs. Review source, then run with --write.')
if __name__ == '__main__':
    main()
