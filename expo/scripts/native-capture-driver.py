"""Loopback-only, disposable native screenshot capture driver. No account or production data."""
import argparse
import hashlib
import json
import os
import struct
import subprocess
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit

p=argparse.ArgumentParser()
p.add_argument('--udid',required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--locales',nargs='+',required=True)
p.add_argument('--control',type=Path,required=True)
p.add_argument('--pilot-count',type=int,default=20)
args=p.parse_args()
assert len(set(args.locales))==len(args.locales)
args.control.mkdir(parents=True,exist_ok=True)
args.out.mkdir(parents=True,exist_ok=True)
queue=[{'locale':locale,'screen':f'{i:02}','token':f'{locale}:{i:02}'} for locale in args.locales for i in range(1,11)]
paths=['/','/insights','/companion','/message-guard','/guided-regulation','/learn','/scenario-simulator','/check-in','/journal','/daily-rituals']
hashes={}
lock=Lock()
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*parts):
  pass
 def send(self,data,status=200):
  b=json.dumps(data).encode()
  self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_GET(self):
  if urlsplit(self.path).path!='/next':return self.send({},404)
  (args.control/'connected').touch()
  with lock:
   if not (args.control/'active').exists() or not queue:return self.send({})
   return self.send(queue[0])
 def do_POST(self):
  data=json.loads(self.rfile.read(int(self.headers.get('Content-Length','0'))))
  path=urlsplit(self.path).path
  if path=='/error':
   print('APP ERROR',data.get('message'),flush=True)
   (args.control/'last-error').write_text(str(data.get('message')))
   return self.send({})
  with lock:
   if not queue or data.get('token')!=queue[0]['token']:return self.send({'error':'unexpected token'},409)
   c=queue[0]
   if path=='/restart':
    print('RTL reload needed:',c['locale'],flush=True)
    (args.control/'restart').write_text(c['locale']);(args.control/'active').unlink(missing_ok=True)
    return self.send({})
   if path!='/ready':return self.send({},404)
   if data.get('locale')!=c['locale'] or data.get('path')!=paths[int(c['screen'])-1] or data.get('rtl')!=(c['locale'] in ['ar','he']):
    print('Invalid capture acknowledgement',data,flush=True);return self.send({'error':'invalid language/path'},409)
   dest=args.out/c['locale']/f"{c['screen']}.png";dest.parent.mkdir(parents=True,exist_ok=True)
   subprocess.run(['xcrun','simctl','io',args.udid,'screenshot',str(dest)],check=True,timeout=50)
   b=dest.read_bytes()
   if b[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',b[16:24])!=(1206,2622) or len(b)<10000:
    print('Invalid PNG',dest,flush=True);return self.send({'error':'invalid image'},409)
   h=hashlib.sha256(b).hexdigest()
   if h in hashes:
    print('Duplicate screenshot',dest,hashes[h],flush=True);return self.send({'error':'duplicate image'},409)
   hashes[h]=str(dest)
   print('CAPTURED',c['token'],flush=True)
   queue.pop(0)
   (args.control/'progress').write_text(str(len(hashes)))
   if len(hashes)==args.pilot_count:
    (args.control/'active').unlink(missing_ok=True)
    (args.control/'pilot-ready').touch()
   if not queue:(args.control/'done').touch()
   return self.send({'ok':True})
server=ThreadingHTTPServer(('127.0.0.1',8765),Handler)
print('Native capture driver listening, paused until manually activated',flush=True)
server.serve_forever()
