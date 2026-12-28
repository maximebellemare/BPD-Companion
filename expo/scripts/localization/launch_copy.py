"""Translate and review supplemental on-device copy plus store/ad drafts, within prior budget."""
import argparse, json, os, pathlib, uuid, math
import batch
W=batch.WORK; D=W/'launch-copy'; D.mkdir(exist_ok=True)
ROOT=batch.ROOT
def sources():
 original={x['id']:x for x in json.loads((W/'source.json').read_text())}
 neutral={x['id']:x for x in json.loads((W/'neutral-sources.json').read_text()) if x['id'] not in original}
 marketing=json.loads((ROOT/'metadata/international/source.json').read_text())
 return neutral,marketing
def spent():
 import review_ids
 base=review_ids.prior_cost()
 r=json.loads((W/'id-review/resolved-report.json').read_text())['usage']
 return base+r['prompt_tokens']*.75/1e6+r['completion_tokens']*4.5/1e6
def prepare():
 neutral,marketing=sources(); fields={k:v['source'] for k,v in neutral.items()}
 fields.update({'m_'+k:v for k,v in marketing.items()})
 batch.dump(D/'sources.json',fields)
 lines=[];mapping={};cost=0
 for lang,name in batch.LANGUAGES.items():
  items=list(fields.items())
  groups=[items[i:i+32] for i in range(0,len(items),32)]
  for i,part in enumerate(groups):
   payload=dict(part); ids=list(payload)
   prompt=('Translate user-owned BPD Companion mobile UI and marketing drafts into '+name+'. '
   'Maintain exact IDs and all {{v0}}-style placeholders, product names, meaning, count-neutral syntax, and paragraph breaks. '
   'For metadata m_subtitle max 30 characters, m_promotional_text max 170, m_keywords max 100 UTF-8 bytes, comma separated, m_description maximum 4000 characters; localize keywords naturally rather than mechanically. '
   'Keep health claims modest; the app is educational and self-reflection only, not emergency service, diagnosis or treatment. No added efficacy promises, pricing, trial or access claims. Keep Duolingo unchanged where mentioned; no implication of affiliation. For short screenshot and image headlines preserve compact phrasing.')
   schema={'type':'object','properties':{'translations':{'type':'object','properties':{k:{'type':'string'} for k in ids},'required':ids,'additionalProperties':False}},'required':['translations'],'additionalProperties':False}
   out=max(1300,math.ceil(sum(len(v) for v in payload.values())*1.1+len(ids)*30+500))
   cost+=out*4.5/1e6+(len(json.dumps(payload,ensure_ascii=False))*.9+len(prompt)+len(ids)*30)*.75/1e6
   id_=f'{lang}-{i:03d}';mapping[id_]=ids
   body={'model':batch.MODEL,'reasoning_effort':'none','max_completion_tokens':out,'messages':[{'role':'system','content':prompt},{'role':'user','content':json.dumps(payload,ensure_ascii=False)}],'response_format':{'type':'json_schema','json_schema':{'name':'localized_copy','strict':True,'schema':schema}}}
   lines.append({'custom_id':id_,'method':'POST','url':'/v1/chat/completions','body':body})
 (D/'input.jsonl').write_text('\n'.join(json.dumps(x,ensure_ascii=False) for x in lines)+'\n')
 batch.dump(D/'mapping.json',mapping);batch.dump(D/'estimate.json',{'requests':len(lines),'new_ui':len(neutral),'marketing_fields':len(marketing),'standard_bound_estimate':round(cost,2),'previous_standard_usage_estimate':round(spent(),2)})
 print((D/'estimate.json').read_text())
def submit():
 est=json.loads((D/'estimate.json').read_text());assert est['standard_bound_estimate']+est['previous_standard_usage_estimate']<100
 assert not (D/'job.json').exists()
 boundary='bpd'+uuid.uuid4().hex
 prefix=f'--{boundary}\r\nContent-Disposition: form-data; name="purpose"\r\n\r\nbatch\r\n--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="bpd-launch-copy.jsonl"\r\nContent-Type: application/jsonl\r\n\r\n'
 upload=batch.req('POST','/files',prefix.encode()+(D/'input.jsonl').read_bytes()+f'\r\n--{boundary}--\r\n'.encode(),'multipart/form-data; boundary='+boundary)
 j=batch.req('POST','/batches',{'input_file_id':upload['id'],'endpoint':'/v1/chat/completions','completion_window':'24h','metadata':{'project':'BPD Companion','stage':'neutral UI and launch copy'}})
 batch.dump(D/'job.json',{'id':j['id'],'status':j['status']});print(j['id'],j['status'])
def status():
 j=json.loads((D/'job.json').read_text());r=batch.req('GET','/batches/'+j['id']);print(r['status'],r['request_counts']);return r
def collect():
 r=status()
 if r['status']!='completed':return
 source=json.loads((D/'sources.json').read_text());mapping=json.loads((D/'mapping.json').read_text());catalogs={k:{} for k in batch.LANGUAGES}
 raw=batch.req('GET','/files/'+r['output_file_id']+'/content',raw=True);(D/'output.jsonl').write_bytes(raw)
 issues=[];usage={'prompt_tokens':0,'completion_tokens':0}
 for line in raw.splitlines():
  try:
   x=json.loads(line);k=x['custom_id'];lang=k.rsplit('-',1)[0];b=x['response']['body'];c=b['choices'][0]
   for f in usage:usage[f]+=b.get('usage',{}).get(f,0)
   if c['finish_reason']!='stop':raise ValueError('truncation')
   data=json.loads(c['message']['content'])['translations'];assert set(data)==set(mapping[k])
   for id_,v in data.items():
    if not v.strip() or batch.placeholders(v)!=batch.placeholders(source[id_]):issues.append((lang,id_,'placeholder/empty'));continue
    if id_=='m_subtitle' and len(v)>30 or id_=='m_promotional_text' and len(v)>170 or id_=='m_keywords' and len(v.encode())>100 or id_=='m_description' and len(v)>4000:issues.append((lang,id_,'length'));continue
    catalogs[lang][id_]=v
  except Exception as e:issues.append((k,str(e)))
 batch.dump(D/'drafts.json',catalogs);batch.dump(D/'report.json',{'issues':issues,'missing':{k:len(source)-len(v) for k,v in catalogs.items()},'usage':usage})
 print('issues',len(issues),'missing',sum(len(source)-len(v) for v in catalogs.values()),'usage',usage)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['prepare','submit','status','collect']);globals()[p.parse_args().action]()
