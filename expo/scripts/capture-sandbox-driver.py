"""Host-side file handshake for disposable iOS simulator UI capture. No network."""
import argparse, hashlib, json, struct, subprocess, time, uuid
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--udid',required=True)
p.add_argument('--app-id',required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--locales',nargs='*',default=[])
p.add_argument('--wait-only',action='store_true')
args=p.parse_args()
routes=['/','/insights','/companion','/message-guard','/guided-regulation','/learn','/scenario-simulator','/check-in','/journal','/daily-rituals']
def read(path):
 try:return json.loads(path.read_text())
 except (OSError,json.JSONDecodeError):return {}
def run(*a,timeout=90):
 return subprocess.run(a,check=True,timeout=timeout,capture_output=True,text=True).stdout.strip()
def find_controller(timeout=600,newer=0):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  try:
   root=Path(run('xcrun','simctl','get_app_container',args.udid,args.app_id,'data',timeout=30))
   for marker in root.rglob('bpd-simulator-capture/boot.json'):
    if read(marker).get('date',0)>newer and read(marker.parent/'status.json').get('ready'):
     print('App filesystem controller ready',marker.parent,flush=True);return marker.parent
  except (OSError,subprocess.SubprocessError):pass
  time.sleep(4)
 raise RuntimeError('No ready app filesystem marker before timeout')
def command(directory,locale,screen):
 token=uuid.uuid4().hex
 tmp=directory/'command.tmp'
 tmp.write_text(json.dumps({'token':token,'locale':locale,'screen':screen}))
 tmp.replace(directory/'command.json')
 end=time.monotonic()+65
 while time.monotonic()<end:
  response=read(directory/'response.json')
  if response.get('token')==token:return response
  error=read(directory/'error.json')
  if error.get('token')==token:raise RuntimeError(error)
  time.sleep(.4)
 raise RuntimeError(f'No response for {locale}/{screen}; status={read(directory/"status.json")}; error={read(directory/"error.json")}')
directory=find_controller()
if args.wait_only:raise SystemExit(0)
args.out.mkdir(parents=True,exist_ok=True)
hashes={hashlib.sha256(f.read_bytes()).hexdigest():str(f) for f in args.out.glob('*/*.png')}
for locale in args.locales:
 for i,route in enumerate(routes,1):
  screen=f'{i:02}'
  response=command(directory,locale,screen)
  if response.get('restart'):
   old=read(directory/'boot.json').get('date',0)
   print('Restarting to apply RTL layout',locale,flush=True)
   run('xcrun','simctl','terminate',args.udid,args.app_id)
   time.sleep(2)
   if args.app_id=='host.exp.Exponent':
    run('xcrun','simctl','openurl',args.udid,'exp://127.0.0.1:8081')
   else:run('xcrun','simctl','launch',args.udid,args.app_id)
   directory=find_controller(newer=old)
   response=command(directory,locale,screen)
  assert response.get('locale')==locale and response.get('path')==route and response.get('rtl')==(locale in ['ar','he']),response
  dest=args.out/locale/f'{screen}.png';dest.parent.mkdir(parents=True,exist_ok=True)
  run('xcrun','simctl','io',args.udid,'screenshot',str(dest))
  b=dest.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(1206,2622) and len(b)>10000,dest
  h=hashlib.sha256(b).hexdigest()
  assert h not in hashes,(str(dest),hashes.get(h))
  hashes[h]=str(dest)
  print('CAPTURED',locale,screen,route,flush=True)
print('Saved',len(hashes),'unique native app screenshots',flush=True)
