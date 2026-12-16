"""Style the two portable reader archives, keeping the original records intact."""
from pathlib import Path
import re
import portable

ARCHIVES = ('Demos', 'Quests')
OPEN = '<!-- atlas-reader -->'
CLOSE = '<!-- /atlas-reader -->'


def rosette():
    leaf = ('<path d="M0 -72Q-37 -32 0 -14Q37 -32 0 -72M0 -48L-7 -34L0 -23L7 -34Z"/>')
    return ('<circle r="76"/><circle r="67" stroke-dasharray="1 4"/>' +
            ''.join(f'<g transform="rotate({i * 30})">{leaf}</g>' for i in range(12)) +
            '<path d="M0 -20L14 0L0 20L-14 0Z" fill="#f6cf8d"/>')


def emblem(demos):
    marks = ''.join(f'<path transform="rotate({i * 5})" d="M0 -166V-{149 if not i%3 else 159}"/>'
                    for i in range(72))
    stars = ''.join(f'<g transform="rotate({i * 360 / 7:.4f})"><path d="M-7 -140L0 -149L7 -140L0 -131Z" '
                    f'fill="{tone}"/><circle cy="-140" r="12"/></g>' for i, tone in
                    enumerate(['#bf92fc','#9796ff','#7cc7fd','#6debc6','#ffda8a','#f99b63','#ed697e']))
    arc = '<path d="M-210 0Q-120 -76 0 0T210 0M-210 0Q-120 76 0 0T210 0"/>'
    back = ''.join(f'<g transform="rotate({i*22.5})">{arc}</g>' for i in range(8))
    if demos:
        plates = []
        for angle,tone,y in [(-22,'#b9adf6',3),(22,'#66dbe7',3),(0,'#f8d692',-14)]:
            plates.append(f'<g transform="rotate({angle} 0 121) translate(0 {y})" stroke="{tone}">'
                          '<rect x="-54" y="-78" width="108" height="166" rx="7" fill="url(#glass)"/>'
                          '<path d="M-44 -60L-35 -69H35L44 -60V70L35 79H-35L-44 70Z M-26 -56H26M-26 65H26"/>'
                          f'<g transform="scale(.67)" stroke-width="1.6">{rosette()}</g></g>')
        scene = ''.join(plates)
    else:
        side = '<path d="M0 76Q-40 50 -115 61L-109 -13Q-57 -22 0 16Z" fill="url(#glass)"/>'
        side += '<path d="M0 82Q-43 59 -124 69L-116 -8 M0 87Q-36 68 -130 75"/>'
        side += ''.join(f'<path d="M-94 {i}Q-47 {i-5} -14 {i+13}"/>' for i in range(1,44,10))
        scene = side+'<g transform="scale(-1 1)">'+side+'</g>'
        scene += f'<g transform="translate(0 -41) scale(.76)" stroke="#98e0ed" stroke-width="1.65">{rosette()}</g>'
        scene += '<path d="M-44 -29L0 13L39 -40 M0 -42V8" stroke="#fff4d2"/>'
    return f"""<svg viewBox="-220 -180 440 360" aria-hidden="true" fill="none" stroke="currentColor">
      <defs><radialGradient id="glass"><stop stop-color="#244d60"/><stop offset="1" stop-color="#0b1428"/></radialGradient>
      <radialGradient id="halo"><stop stop-color="#ffe5ae" stop-opacity=".73"/><stop offset="1" stop-color="#66dfe9" stop-opacity="0"/></radialGradient></defs>
      <circle r="170" stroke="none" fill="url(#halo)"/><g stroke="#96deff" opacity=".27">{back}</g>
      <g class="h-disk"><g opacity=".53">{marks}<circle r="169"/><circle r="154"/><circle r="140"/><circle r="122"/></g>
      {stars}</g>{scene}</svg>"""


def front(demos):
    plate = 'Demos' if demos else 'Quests'
    home = 'Hapa-Constellations/index.html'
    peer = ('Quests','Copy review') if demos else ('Demos','Demos')
    title = 'Tarot <i>demos</i>' if demos else 'First <i>visit</i>'
    line = 'Demo selection' if demos else 'Writing review'
    if demos:
        intro = ('See one action and its result, small enough to follow on a Tarot Card. '
                 'Open a featured clip or browse the shot list to see how we chose each demonstration. '
                 'The counts describe filming decisions, including older records.')
        jump = '<a href="#watch">Browse action demos ↓</a>'
    else:
        intro = ('Would a newcomer know when to use each tool? Compare the earlier descriptions with the revisions '
                 'and follow the links to the atlas. These totals count the original writing assignments. '
                 'The star map shows which tools are distinct today.')
        jump = '<a href="#first-visit">Compare descriptions ↓</a>'
    return f"""{OPEN}</head><body>
<header class="h-mast"><a href="{home}#sky" aria-label="Hapa star map"><svg viewBox="-80 -80 160 160" stroke-width="3" fill="none" stroke="currentColor" aria-hidden="true">{rosette()}</svg>HAPA</a>
<a href="{home}#index">Directory ↗</a><a href="Hapa-Constellations-{peer[0]}.html">{peer[1]} ↗</a></header>
<main><div class="h-glossary" data-archive="{plate}"><div class="h-copy">
<span class="h-edition">{line} &nbsp; / &nbsp; <time datetime="2026-12-12">12 Dec 2026</time></span><h1>{title}</h1>
<p class="intro">{intro}</p>{jump}<a href="{home}#guide/examples/6">Seven tools in action ↗</a>
</div>{emblem(demos)}</div>
{CLOSE}"""


def render(text, plate):
    if plate not in ARCHIVES:
        raise ValueError('Unknown archive')
    demos = plate == 'Demos'
    styles = Path(__file__).with_name('journeys').joinpath('appendix.css').read_text()
    if '</' in styles or text.count('<style>') != 1 or text.count('<div class="score">') != 1:
        raise ValueError('Unexpected companion template')
    prefix, body = text.split('<div class="score">')
    if prefix.count('<h1>') != 1 or prefix.count('<header') != 1:
        raise ValueError('Unexpected archive cover')
    if OPEN not in prefix and ('<h1>Tarot demos</h1>' if demos else '<h1>First visit</h1>') not in prefix:
        raise ValueError('Review the archive cover first')
    prefix = prefix.partition('</style>')[0] + '</style>'
    body = '<div class="score">'+body
    if not demos:
        if '<head>' not in prefix:
            prefix = prefix.replace('<html lang="en">','<html lang="en"><head>')
        body = body.replace('<nav>','<nav id="first-visit" aria-label="Filter copy reviews">')
        if '</main>' not in body:
            body = body.replace('<script>','</main><script>')
        content, close, end = body.rpartition('</script>')
        if not close or re.sub(r'</(?:body|html)>|\s+', '', end):
            raise ValueError('New content after archive reader')
        body = content+close+'</body></html>\n'
    result = prefix+'<style id="h-archives">\n'+styles+'</style>'+front(demos)+body
    for pattern in (r'<article\b.*?</article>', r'<script>.*?</script>', r'<div class="score">.*?</div>',
                    r'<section\b.*?</section>'):
        if re.findall(pattern, result, re.S) != re.findall(pattern, text, re.S):
            raise ValueError('Archive evidence changed')
    portable.guard(result)
    return result
