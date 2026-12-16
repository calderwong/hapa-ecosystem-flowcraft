"""Make the contributor edition portable without trimming the map or its source labels."""
import html
import re
from pathlib import PurePosixPath
from urllib.parse import unquote, urlsplit

REPO = 'calderwong/hapa-ecosystem-flowcraft'
ROOT = 'https://calderwong.github.io/hapa-ecosystem-flowcraft/'
SITE = ROOT + 'Hapa-Constellations/'
# Only substitute an independently matched GitHub file for the same repository and suffix.
# Other owner file receipts remain legible by name without a machine locator.
PUBLISHED = {
    '1328170781': ('hapa-living-resume', 'scripts/verify-discovery.mjs',
                   'b711f665ad212d7a717c8488324484846e5b8bca'),
    '1305223888': ('hapa-language', 'data/wikidict/source-catalog.json', 'main'),
    '1258891345': ('hapa-worldbuilding-wiki', 'hapa-node.json', 'main'),
    '1305251223': ('hapa-subscriber-app', 'app.js', 'main'),
}


def receipt(label, link, row=None):
    if link is None:
        return [label, None]
    if re.fullmatch(r'#star/[a-z0-9_.-]+', link):
        return [label, link]
    ref = urlsplit(link)
    if ref.scheme == 'https' and not ref.username and not ref.password and ref.hostname == 'github.com':
        return [label, link]
    if ref.scheme == 'http' and ref.hostname in ('127.0.0.1', 'localhost') and label.startswith('Board · '):
        return [label + ' · owner access', None]
    if ref.scheme != 'file':
        raise ValueError('Review the source of this receipt before publishing')
    path = unquote(ref.path)
    name = PurePosixPath(path).name
    if row:
        target = PUBLISHED.get(str(row.get('githubId')))
        if target:
            repo, suffix, tip = target
            if row.get('repo') == 'calderwong/'+repo and path.endswith('/'+suffix):
                return [label, 'https://github.com/calderwong/'+repo+'/blob/'+tip+'/'+suffix]
    if label == 'Open local edition':
        label = 'Local edition'
    if name and name not in label:
        label += ' · ' + name
    return [label+' · owner file', None]


def sky(data):
    for k in ('nodes', 'annotations', 'inventory'):
        for n in data[k]:
            n['receipts'] = [receipt(label, url, n) for label, url in n.get('receipts', [])]
            if str(n.get('githubId')) == '1477367327':
                if n.get('repo') != REPO:
                    raise ValueError('The atlas repository identity has changed')
                n['visibility'] = 'public'
                n['lookup'] = re.sub(r' · private$', ' · public', n['lookup'])
    data['sources']['scope'] = ('Public Constellations map. Counts are in coverage. Project links '
                                'describe the source snapshot. Access to other repositories varies.')
    return data


def demo_list(text):
    def local(match):
        label, url = receipt(html.unescape(match[2]), html.unescape(match[1]))
        if url is not None:
            raise ValueError('Unrecognized local demo link')
        return '<span class="source-note">'+html.escape(label)+'</span>'
    text = re.sub(r'<a href="((?:file|http):[^"]*)">([^<]+?) ↗</a>', local, text)
    if 'class="source-note"' in text and '.source-note{' not in text:
        text = text.replace('</style>', '.source-note{display:block;overflow-wrap:anywhere;margin:.4em 0;color:#bcc9dd}\n</style>', 1)
    guard(text)
    return text


def guard(text):
    # No active connection to the visitor's device, even in a folded panel or download.
    # profile:// is a Living Résumé identifier, not file://.
    if re.search(r'(?i)(?<![a-z])file://|/(?:Users|home|Volumes)/|'
                 r'(?:https?|wss?)://(?:localhost\b|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[::1\])', text):
        raise ValueError('Nonportable address in published edition')


def page(text, packet):
    from projection import serialize
    import origins
    head, rest = text.split(origins.KEY)
    raw, tail = rest.split('</script>', 1)
    meta = origins.parse(raw)
    sky(meta['sky'])
    # A missing URL is an attributed reference, not a control that fails when clicked.
    tail = tail.replace('([label,url])=>offsite(url,label)',
                        '([label,url])=>url?offsite(url,label):'
                        "'<span class=\"atlas-reference\">'+esc(label)+'</span>'")
    tail = tail.replace('Private atlas', 'Hapa Constellations').replace(
        'A guide to the apps and their connections · Private edition',
        'A guide to the apps and their connections').replace(
        'Private edition &nbsp; / &nbsp; 12 December 2026',
        'Project directory &nbsp; / &nbsp; 12 December 2026')
    # The full offline payload streams after this shell. draw() replaces it without a timer.
    first = '<main id="app">'
    if head.count(first) != 1:
        raise ValueError('Missing atlas entry point')
    before, rest = head.split(first)
    end = rest.index('</main>')
    if rest[:end] and 'class="atlas-load"' not in rest[:end]:
        raise ValueError('Unexpected content in the atlas entry point')
    head = before + first + packet + rest[end:]
    if 'property="og:title"' not in head:
        head = head.replace('<title>Hapa · Ecosystem</title>',
            '<title>Hapa Constellations · Explore the ecosystem</title>\n'
            '<meta property="og:title" content="Hapa Constellations">\n'
            '<meta property="og:description" content="Explore the star map and see Hapa tools in action through seven animated journeys and looping Tarot Cards.">\n'
            '<meta property="og:image" content="'+ROOT+'docs/constellations.jpg">\n'
            '<meta name="theme-color" content="#080f1c">\n'
            '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%2216%22 fill=%22%23080f1c%22/%3E%3Cpath d=%22M16 2Q17 15 30 16Q17 17 16 30Q15 17 2 16Q15 15 16 2%22 fill=%22%23e8c98f%22/%3E%3C/svg%3E">\n'
            '<meta property="og:image:alt" content="The Hapa star map with seven constellations of tools around a human figure.">')
    result = head + origins.KEY + serialize(meta) + '</script>' + tail
    guard(result)
    return result


def guide(text):
    if text.startswith('# Hapa · Seven constellations\n'):
        start = '**Owner-private design atlas'
        if start in text:
            i = text.index(start)
            j = text.index('\n\n', i)
            text = text[:i]+(
                '**[Open the live star map]('+SITE+'#sky) · [GitHub repository](https://github.com/'+REPO+')**\n\n'
                'Choose a Chakra, then select a star to see a tool in use. '
                'For offline use, extract the repository and open [index.html](index.html). '
                'Keep the Clips and Blocks folders and both neighboring HTML pages in place. '
                'The December 12 map draws on the December 11 repository snapshot. '
                'Some source files and boards require access from their owners.'
            )+text[j:]
        text = text.replace('The private atlas includes', 'The atlas includes')
    return text
