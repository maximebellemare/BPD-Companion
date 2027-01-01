"""Offline Android native screenshot harness. Requires root-enabled disposable emulator."""
import argparse, hashlib, json, struct, subprocess, time, uuid, tempfile
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--out',type=Path,required=True)
p.add_argument('--locales',nargs='+',required=True)
args=p.parse_args()
APP='app.bpdcompanion.screenshotqa'
ROOT=f'/data/user/0/{APP}/files/bpd-simulator-capture'
ROUTES=['/','/insights','/companion','/message-guard','/guided-regulation','/learn','/scenario-simulator','/check-in']
def adb(*a,timeout=90):
 return subprocess.run(['adb',*a],check=True,timeout=timeout,capture_output=True).stdout
def read(name):
 try:return json.loads(adb('shell','cat',f'{ROOT}/{name}',timeout=15))
 except (OSError,subprocess.SubprocessError,json.JSONDecodeError):return {}
def ready(newer=0):
 end=time.monotonic()+240
 while time.monotonic()<end:
  if read('boot.json').get('date',0)>newer and read('status.json').get('ready'):
   print('Android capture controller ready',flush=True);return
  time.sleep(2)
 raise RuntimeError(f'No ready controller: {read("status.json")} {read("error.json")}')
def issue(locale,screen):
 token=uuid.uuid4().hex
 with tempfile.TemporaryDirectory() as d:
  f=Path(d)/'command.json'
  f.write_text(json.dumps({'token':token,'locale':locale,'screen':screen}))
  adb('push',str(f),f'{ROOT}/command.tmp')
  adb('shell','mv',f'{ROOT}/command.tmp',f'{ROOT}/command.json')
 end=time.monotonic()+80
 while time.monotonic()<end:
  response=read('response.json')
  if response.get('token')==token:return response
  error=read('error.json')
  if error.get('token')==token:raise RuntimeError(error)
  time.sleep(.5)
 raise RuntimeError(f'No response for {locale}/{screen}; {read("status.json")} {read("error.json")}')
def launch():
 adb('shell','monkey','-p',APP,'-c','android.intent.category.LAUNCHER','1')
assert len(set(args.locales))==len(args.locales)
assert 'uid=0(root)' in adb('shell','id').decode()
ready()
args.out.mkdir(parents=True,exist_ok=True)
hashes={hashlib.sha256(f.read_bytes()).hexdigest():str(f) for f in args.out.glob('*/*.png')}
manifest=[]
for locale in args.locales:
 for i,route in enumerate(ROUTES,1):
  screen=f'{i:02}'
  response=issue(locale,screen)
  if response.get('restart'):
   old=read('boot.json').get('date',0)
   adb('shell','am','force-stop',APP)
   launch();ready(newer=old)
   response=issue(locale,screen)
  assert response.get('locale')==locale and response.get('path')==route and response.get('rtl')==(locale in ['ar','he']),response
  b=adb('exec-out','screencap','-p')
  assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(1080,1920) and len(b)>10000,(locale,screen)
  h=hashlib.sha256(b).hexdigest()
  assert h not in hashes,(locale,screen,hashes.get(h))
  dest=args.out/locale/f'{screen}.png'
  dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
  hashes[h]=str(dest)
  manifest.append({'locale':locale,'screen':screen,'route':route,'sha256':h,'size':len(b),'rtl':response['rtl']})
  print('CAPTURED',locale,screen,route,flush=True)
(args.out/'capture-manifest.json').write_text(json.dumps(manifest,indent=2))
print('Saved',len(manifest),'verified native Android screenshots; visual review required.',flush=True)
