"""Resumable exact-ID launch-copy fallback and independent QA; no customer data."""
import json,concurrent.futures,pathlib,sys,time
import batch,launch_copy as lc
D=lc.D
source=json.loads((D/'sources.json').read_text())
requests=[json.loads(r) for r in (D/'input.jsonl').read_text().splitlines()]
stage=sys.argv[1]
folder=D/stage;folder.mkdir(exist_ok=True)
def valid(k,v):
 return isinstance(v,str) and bool(v.strip()) and batch.placeholders(v)==batch.placeholders(source[k]) and not (k=='m_subtitle' and len(v)>30 or k=='m_promotional_text' and len(v)>170 or k=='m_keywords' and len(v.encode())>100 or k=='m_description' and len(v)>4000)
def run(req):
 id_=req['custom_id']; dest=folder/(id_+'.json')
 if dest.exists():return id_,True
 b=req['body']; lang=id_.rsplit('-',1)[0]; fields=json.loads(b['messages'][1]['content'])
 if stage=='review':
  prior=json.loads((D/'direct'/(id_+'.json')).read_text())['translations']
  b['messages'][0]['content']='Independently copyedit these '+batch.LANGUAGES[lang]+' drafts against original English. '+b['messages'][0]['content']+' Correct nuance, awkwardness, incomplete translation, psychological health terminology and safety language. Respect limits; no mechanical truncation.'
  b['messages'][1]['content']=json.dumps({k:{'source':v,'draft':prior.get(k,'')} for k,v in fields.items()},ensure_ascii=False)
 for n in range(3):
  try:
   r=batch.req('POST','/chat/completions',b); c=r['choices'][0]; vals=json.loads(c['message']['content'])['translations']; assert c['finish_reason']=='stop' and set(vals)==set(fields)
   bad=[k for k,v in vals.items() if not valid(k,v)]
   if bad:
    # Preserve all valid strings; repair only the offending fields with explicit sizes.
    for k in bad:
     v=vals[k]
     limit={'m_subtitle':(30,'characters'),'m_promotional_text':(170,'characters'),'m_keywords':(100,'UTF-8 bytes'),'m_description':(4000,'characters')}.get(k)
     fix={'model':batch.MODEL,'reasoning_effort':'none','max_completion_tokens':2200,'messages':[{'role':'system','content':'You are a native '+batch.LANGUAGES[lang]+' localization expert. Return JSON with one key translation. Preserve meaning and exact placeholders. Keep health claims modest. If character/byte limit applies use a short natural paraphrase, not truncation.'},{'role':'user','content':json.dumps({'source':fields[k],'draft':v,'limit':limit,'draft_length':len(v),'draft_utf8_bytes':len(v.encode()),'note':'For keywords use fewer and shorter relevant words, preferably at most 70 UTF-8 bytes. For Hindi, use at most 20 Unicode characters total (e.g. BPD,DBT,मन,भावना); abbreviations permitted.'},ensure_ascii=False)}],'response_format':{'type':'json_object'}}
     for attempt in range(3):
      rr=batch.req('POST','/chat/completions',fix); candidate=json.loads(rr['choices'][0]['message']['content'])['translation']
      for u in ('prompt_tokens','completion_tokens'):r['usage'][u]+=rr['usage'][u]
      if valid(k,candidate):vals[k]=candidate;break
     if not valid(k,vals[k]) and stage=='review' and k=='m_keywords' and valid(k,prior[k]): vals[k]=prior[k]
     if not valid(k,vals[k]):print(id_,k,'invalid after repair',flush=True)
    bad=[k for k,v in vals.items() if not valid(k,v)]
    if not bad:
     batch.dump(dest,{'translations':vals,'usage':r['usage']});return id_,True
    b['messages'].append({'role':'assistant','content':json.dumps({'translations':vals},ensure_ascii=False)})
    b['messages'].append({'role':'user','content':'Correct invalid fields '+', '.join(bad)+' for exact placeholders and stated length limits. Return all fields.'})
    continue
   batch.dump(dest,{'translations':vals,'usage':r['usage']});return id_,True
  except Exception as e:
   print(id_,type(e).__name__,str(e)[:180],flush=True);time.sleep(n*2)
 print(id_,'failed',flush=True);return id_,False
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
 for i,(id_,ok) in enumerate(pool.map(run,requests)):
  if (i+1)%7==0:print(stage,i+1,'/',len(requests),flush=True)
paths=list(folder.glob('*.json'))
print('completed',len(paths),'of',len(requests),flush=True)
assert len(paths)==len(requests)
catalogs={k:{} for k in batch.LANGUAGES}; usage={'prompt_tokens':0,'completion_tokens':0}
for p in paths:
 r=json.loads(p.read_text());catalogs[p.stem.rsplit('-',1)[0]].update(r['translations'])
 for k in usage:usage[k]+=r['usage'].get(k,0)
assert all(set(v)==set(source) for v in catalogs.values())
batch.dump(D/(stage+'-catalogs.json'),catalogs);batch.dump(D/(stage+'-usage.json'),usage)
print(usage)
