"""Use the existing Versus Card frames once in the offline folder.

The close-up movie and its poster are independent. The small animated tile
has a third asset, bound to preview.digest. Never sample a replacement here.
"""
import base64
import hashlib
import re

LIMIT = 2 * 1024**2


def inspect(preview, value, folder):
    """Validate either format. Return (relative name, original bytes if inline)."""
    digest = preview['digest']
    if not re.fullmatch('[a-f0-9]{64}', digest):
        raise ValueError('Invalid Versus preview digest')
    ref = 'Clips/'+digest+'.jpg'
    if (folder/'Clips').is_symlink() or not (folder/'Clips').is_dir():
        raise ValueError('Expected an ordinary Clips directory')
    asset = folder/ref
    if value == ref:
        if asset.is_symlink() or not asset.is_file() or asset.stat().st_size > LIMIT:
            raise ValueError('Missing, linked or oversize Versus preview')
        data = asset.read_bytes()
    else:
        if value.startswith('Clips/') or len(value) > (LIMIT+2)//3*4:
            raise ValueError('Unexpected Versus preview reference')
        data = base64.b64decode(value, validate=True)
    if len(data) > LIMIT or data[:3] != b'\xff\xd8\xff' or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Versus preview does not match the selected take')
    return ref, None if value == ref else data


# Only the packaging differs. Play the original 136 positions, timings and
# progress bar. Keep the static poster until the sheet is ready.
_BEFORE = """   const bytes=Uint8Array.from(atob(mediaReels.board),c=>c.charCodeAt(0));
   boardSheet=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))"""
_AFTER = """   if(!/^[0-9a-f]{64}$/.test(preview.digest)||mediaReels.board!=='Clips/'+preview.digest+'.jpg')return;
   boardSheet=new Image();
   boardSheet.src=mediaReels.board"""
_READY = """  if(boardSheet.complete&&boardSheet.naturalWidth)el.classList.add('ready');
  else boardSheet.addEventListener('load',()=>el.classList.add('ready'),{once:true})"""


def link(page, folder):
    """Plan one lossless move. The caller writes the file before replacing HTML."""
    from journeys import once
    from map_view import media
    import json
    import origins
    sky = json.loads(page.split(origins.KEY)[1].split('</script>', 1)[0])['sky']
    start, reels, end = media(page)
    current = reels['board']
    ref, data = inspect(sky['clips']['closeup']['preview'], current, folder)
    if data is None:
        if _AFTER not in page or _READY not in page:
            raise ValueError('Linked sheet requires the matching Versus reader')
        return page, None
    sheet = once(page[start:end], json.dumps(current), json.dumps(ref))
    first = page.index('function runBoard(el){', end)
    last = page.index('function pausePreview(el)', first)
    player = once(page[first:last], _BEFORE, _AFTER)
    player = once(player, "'+boardSheet+'", "'+boardSheet.src+'")
    player = once(player, "  el.classList.add('ready')", _READY)
    return page[:start]+sheet+page[end:first]+player+page[last:], (folder/ref, data)


def write_once(asset, data):
    """A resumed pack can reuse the exact file, never overwrite a different one."""
    if asset.is_symlink():
        raise ValueError('Linked Versus preview target')
    if not asset.exists():
        with asset.open('xb') as out:
            out.write(data)
    if not asset.is_file() or asset.stat().st_size != len(data) or asset.read_bytes() != data:
        raise ValueError('Unexpected contents at the Versus preview target')
