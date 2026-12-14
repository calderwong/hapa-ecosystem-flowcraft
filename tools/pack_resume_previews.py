"""Produce the small display copies used by the offline Living Résumé.

Reads only the pinned, already published presentation assets. No original is
copied. New media needs a reviewed pin. Output is a versioned JSON resource.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import subprocess
import shutil
import origins

PACK = Path(__file__).with_name('journeys')/'resume-preview.json'
LIMIT = 1939000
SOURCES = {
    'assets/avatar-cast/nat-profile-background.mp4': (640,15,131),
    'assets/avatar-cast/blue-profile.mp4': (180,15,73),
    'assets/avatar-cast/red-profile.mp4': (180,15,73),
    'assets/avatar-cast/green-profile.mp4': (180,15,73),
    'assets/avatar-cast/blue.png': (460,0,6),
    'assets/avatar-cast/red.png': (460,0,6),
    'assets/avatar-cast/green.png': (460,0,6),
    'assets/hapa-skill-cards.jpg': (820,0,7)
}


def run(args):
    return subprocess.run(args, stdout=subprocess.PIPE, stdin=subprocess.DEVNULL,
                          stderr=subprocess.PIPE, check=True,timeout=60).stdout


def encode(tool,file,recipe):
    width,rate,quality=recipe
    command=[tool,'-hide_banner','-loglevel','error','-nostdin','-threads','2',
             '-protocol_whitelist','file,pipe','-i',str(file),'-an','-sn','-dn',
             '-map_metadata','-1','-map_chapters','-1','-threads','2']
    if rate:
        command += ['-vf',f'fps={rate},scale={width}:-2:flags=lanczos,setsar=1',
                    '-c:v','libx264','-preset','slow','-pix_fmt','yuv420p',
                    '-b:v',f'{quality}k','-maxrate',f'{quality+14}k','-bufsize',f'{quality*2}k',
                    '-g',str(2*rate),'-movflags','empty_moov+frag_keyframe+default_base_moof',
                    '-f','mp4']
    else:
        command += ['-vf',f'scale={width}:-2:flags=lanczos','-frames:v','1',
                    '-c:v','mjpeg','-q:v',str(quality),'-f','image2pipe']
    return run(command+['-fs',str(700000 if rate else 144000),'pipe:1'])


def check(pack,files):
    origins.require(set(pack['members'])==set(SOURCES) and
                    pack['schema']=='hapa.resume.previews/1','reviewed previews required')
    total=0
    for key,r in pack['members'].items():
        width,rate,quality=SOURCES[key]
        origins.require(r['source']==files[key]['blob'] and
                        r['recipe']==[width,rate,quality],'refresh preview '+key)
        raw=base64.b64decode(r['payload'],validate=True)
        origins.require(origins.sha(raw)==r['digest'] and
                        (raw[4:8]==b'ftyp' if rate else raw.startswith(bytes.fromhex('ffd8ff'))),'preview bytes '+key)
        total+=len(raw)
    origins.require(total<=LIMIT,'shared display budget')
    return total


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('checkout',type=Path)
    p.add_argument('revision')
    p.add_argument('--probe',action='store_true',help='encode only the short background in memory')
    args=p.parse_args()
    source=origins.capture(args.checkout,args.revision)
    tool=shutil.which('ffmpeg')
    origins.require(tool,'FFmpeg with libx264 and mjpeg required')
    encoders=run([tool,'-hide_banner','-encoders'])
    origins.require(b'libx264 ' in encoders and b'mjpeg ' in encoders,'expected codecs unavailable')
    version=run([tool,'-version']).decode().splitlines()[0].split(' Copyright')[0]
    old=origins.parse(PACK.read_bytes())['members'] if PACK.exists() else {}
    pack=dict(schema='hapa.resume.previews/1',members={})
    for key,params in SOURCES.items():
        source_blob=source['files'][key]['blob']
        item=old.get(key,{})
        if item.get('source')!=source_blob or item.get('recipe')!=list(params):
            result=encode(tool,args.checkout/key,params)
            origins.require(len(result)<(700000 if params[1] else 144000),'output would be incomplete')
            item=dict(source=source_blob,recipe=list(params),encoder=version,digest=origins.sha(result),
                      payload=base64.b64encode(result).decode())
        pack['members'][key]=item
        print(key,len(base64.b64decode(item['payload'])),flush=True)
        if args.probe:return
    total=check(pack,source['files'])
    buf=origins.encode(pack)
    origins.require(len(buf)<2621440,'packed preview budget')
    if not PACK.exists() or PACK.read_bytes()!=buf:
        PACK.write_bytes(buf)
    print('Presentation bytes',total,'sha256',origins.sha(buf))


if __name__=='__main__':
    main()
