"""Split the checked edition for on-demand playback and reassemble it for legacy editors.

Only the delivery representation changes. The edition and source clip metadata stay intact.
The binary blocks use a data-only CSS envelope so a double-clicked file can read
them without a server, script injection, relaxing browser security or a second build.
"""
import base64
import gzip
import hashlib
import io
import json
import re
import zlib
from pathlib import Path

MARK = '<script id="hapa-records" type="application/octet-stream">'
KEY = '<script id="atlas-data" type="application/json">'
SIZE = 8 * 1024**2
CHUNK = 65536
MEMBER = re.compile(r'(Blocks|Clips)/([a-f0-9]{64})\.(css|jpg|mp4)')


def require(condition, why):
    if not condition:
        raise ValueError(why)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def encode(b):
    return base64.b64encode(b).decode('ascii')


def unpack(b):
    return base64.b64decode(b, validate=True)


def compact(d):
    return json.dumps(d, ensure_ascii=False, separators=(',', ':'))


def wrap(b):
    require(0 < len(b) <= SIZE, 'optional media budget')
    h = sha(b)
    raw = encode(b)
    css = ''.join('--b%d:"%s";' % (i//CHUNK,raw[i:i+CHUNK]) for i in range(0,len(raw),CHUNK))
    return ('#hp-'+h+'{'+css+'}\n').encode('ascii')


def envelope(b):
    css = wrap(b)
    return {'block':sha(b), 'size':len(b), 'integrity':'sha256-'+encode(hashlib.sha256(css).digest())}, css


def compressed(body):
    stream = io.BytesIO()
    with gzip.GzipFile(fileobj=stream, mode='wb', compresslevel=6, mtime=0) as file:
        file.write(body)
    return stream.getvalue()


def inflate(b):
    d = zlib.decompressobj(16 + zlib.MAX_WBITS)
    text = d.decompress(b, SIZE+1)
    require(len(text) <= SIZE and d.eof and not d.unused_data, 'invalid preview budget')
    return text.decode('utf8')


def read(folder, name, pending=None):
    require(MEMBER.fullmatch(name), 'unsafe delivery name')
    if pending is not None and name in pending:
        return pending[name]
    path = Path(folder)/name
    require(not path.is_symlink() and not path.parent.is_symlink() and path.is_file(),
            'missing or linked delivery member '+name)
    require(path.stat().st_size <= SIZE*2, 'oversize delivery member')
    return path.read_bytes()


def materialize(ref, folder, pending):
    h = ref['block']
    require(isinstance(h,str) and re.fullmatch('[a-f0-9]{64}',h), 'invalid block ID')
    css = read(folder,'Blocks/'+h+'.css',pending)
    raw = unpack(b''.join(re.findall(rb'--b[0-9]+:"([a-zA-Z0-9+/=]+)";',css)))
    require(envelope(raw) == (ref,css), 'corrupt delivery block '+h)
    return raw


def transform(text, writing, folder=None, pending=None):
    members = {}
    def make(body):
        ref, css = envelope(body)
        members['Blocks/'+ref['block']+'.css'] = css
        return ref

    start = text.index(MARK) + len(MARK)
    stop = text.index('</script>',start)
    records = text[start:stop]
    require(records.startswith('{') != writing, 'unexpected delivery edition')
    payload = (compact(make(unpack(records))) if writing
               else encode(materialize(json.loads(records),folder,pending)))
    edits = [(start,stop,payload)]

    def literal(token):
        require(text.count(token)==1, 'ambiguous edition '+token)
        pos = text.index(token)+len(token)
        value, end = json.JSONDecoder().raw_decode(text,pos)
        return pos,end,value

    _,_,meta = literal(KEY)
    # Legacy editors keep one canonical packet. Only the distributable
    # needs these independently addressable, derived display members.
    if 'const sheetBlocks=' in text:
        a,b,blocks = literal('const sheetBlocks=')
        if writing:
            import sheet_projection
            require(blocks is None, 'unexpected sheet references')
            import origins
            with gzip.GzipFile(fileobj=io.BytesIO(unpack(records))) as source:
                body = source.read(origins.BUDGET+1)
            require(len(body)<=origins.BUDGET and sha(body)==meta['sky']['origins']['digest'],
                    'unverified projection source')
            packet = origins.parse(body)
            blocks = {k: make(compressed(compact(v).encode('utf8')))
                      for k,v in sheet_projection.compile_sheet(packet).items()}
            require(blocks['sheet']['size'] <= 256*1024, 'character sheet projection budget')
            edits.append((a,b,compact(blocks)))
        else:
            require(set(blocks)=={'sheet','catalog'}, 'missing display block')
            for ref in blocks.values():
                materialize(ref,folder,pending)
            edits.append((a,b,'null'))

    a,b,preview = literal('const presentation=')
    value = (compact(make(compressed(text[a:b].encode('utf8')))) if writing
             else inflate(materialize(preview,folder,pending)))
    edits.append((a,b,value))
    a,b,score = literal('const fiddle=')
    audio = unpack(score['audio']) if writing else materialize(score['audio'],folder,pending)
    require(sha(audio)==score['encodedSha256'],'incorrect soundtrack')
    score['audio'] = make(audio) if writing else encode(audio)
    edits.append((a,b,compact(score)))
    a,b,reels = literal('const mediaReels=')
    for key,clip in meta['sky']['clips'].items():
        if clip.get('delivery')=='relative':
            continue
        for table,digest,ext in [('assets','digest','.mp4'),('poster','posterDigest','.jpg')]:
            # These tiny fallback thumbnails are consumed as data URLs by the sandboxed sheet.
            if table=='poster' and clip.get('classification')=='verified':
                continue
            member = 'Clips/'+clip[digest]+ext
            require(MEMBER.fullmatch(member),'invalid clip name')
            source = reels[table][key]
            if writing:
                data = unpack(source)
                members[member] = data
                reels[table][key] = member
            else:
                require(source==member,'incorrect clip path '+key)
                data = read(folder,member,pending)
                reels[table][key] = encode(data)
            require(sha(data)==clip[digest],'changed '+table+' '+key)
    edits.append((a,b,compact(reels)))
    for a,b,new in sorted(edits,reverse=True):
        text = text[:a]+new+text[b:]
    return text,members


def expand(text, folder, pending=None):
    if MARK+'{' not in text:
        return text
    return transform(text,False,folder,pending)[0]


def split(text):
    if 'const atlasDelivery=' not in text:
        return text,{}
    page, members = transform(text,True)
    require(sum(map(len,members.values())) <= 24*1024**2, 'delivery budget')
    require(expand(page,None,members)==text, 'delivery changed source bytes')
    require(len(compressed(page.encode('utf8'))) <= 3_000_000, 'sky exceeds 3 MB compressed')
    return page,members


def changes(folder, members):
    for name, body in members.items():
        target = folder/name
        require(not target.is_symlink() and not target.parent.is_symlink(), 'linked asset')
        if target.exists():
            require(read(folder,name)==body, 'changed asset '+name)
        else:
            yield name,body


def install(folder,members,write):
    for name,body in changes(folder,members):
        require(write,'missing delivery member '+name)
        target = folder/name
        target.parent.mkdir(exist_ok=True)
        with target.open('xb') as dst:
            dst.write(body)
        require(read(folder,name)==body,'delivery write failed')


def stage(folder,files):
    key = folder.name+'/index.html'
    page, members = split(files[key].decode('utf8'))
    files[key] = page.encode('utf8')
    for name,body in changes(folder,members):
        files[folder.name+'/'+name] = body
