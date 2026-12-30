"""Retry missing/invalid draft entries only, with conservatively bounded spend."""
import concurrent.futures as cf, json, math, pathlib, threading
import batch
W=batch.WORK
def main():
    entries=json.loads((W/'source.json').read_text()); drafts=json.loads((W/'drafts.json').read_text())
    tasks=[]
    for lang,name in batch.LANGUAGES.items():
        missing=[e for e in entries if e['id'] not in drafts[lang]]
        for i in range(0,len(missing),40):
            part=missing[i:i+40];tasks.append((lang,name,part))
    if not tasks:print('No repairs needed');return
    cap=sum(max(600,math.ceil(sum(len(e['source']) for e in t[2])*.85+len(t[2])*10+250)) for t in tasks)
    chars=sum(sum(len(e['source'])+len(e['context']) for e in t[2])+len(batch.PROMPT) for t in tasks)
    estimate=cap*4.5/1e6+chars*.9*.75/1e6
    if estimate>10:raise ValueError(f'Repair estimate exceeds $10 stage cap: {estimate:.2f}')
    print(f'{len(tasks)} repair requests; conservative estimate USD {estimate:.2f}',flush=True)
    quota_exhausted=threading.Event()
    def run(task):
        lang,name,part=task
        if quota_exhausted.is_set():return lang,{}, {},'Billing quota exhausted; skipped'
        body={'model':batch.MODEL,'reasoning_effort':'none','max_completion_tokens':max(600,math.ceil(sum(len(e['source']) for e in part)*.85+len(part)*10+250)),'messages':[{'role':'system','content':batch.PROMPT.format(language=name)+' IMPORTANT: copy every placeholder exactly; preserve both opening and closing braces.'},{'role':'user','content':json.dumps([{'text':e['source'],'context':e['context']} for e in part],ensure_ascii=False)}],'response_format':{'type':'json_object'}}
        try:
            response=batch.req('POST','/chat/completions',body)
        except RuntimeError as error:
            if any(s in str(error) for s in ('credit_balance_exhausted','billing_hard_limit_reached','insufficient_quota')): quota_exhausted.set()
            raise
        choice=response['choices'][0]
        if choice['finish_reason']!='stop':return lang,{},response.get('usage',{}),'truncated'
        vals=json.loads(choice['message']['content'])['translations']
        if len(vals)!=len(part):return lang,{},response.get('usage',{}),'count mismatch'
        corrected={e['id']:v for e,v in zip(part,vals) if isinstance(v,str) and v.strip() and batch.placeholders(v)==batch.placeholders(e['source'])}
        return lang,corrected,response.get('usage',{}),None
    usage={'prompt_tokens':0,'completion_tokens':0};errors=[]
    done=0
    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        for task,future in [(t,ex.submit(run,t)) for t in tasks]:
            try:
                lang,corrected,u,error=future.result(); drafts[lang].update(corrected)
                for k in usage:usage[k]+=u.get(k,0)
                if error:errors.append({'lang':lang,'error':error})
            except Exception as e:errors.append({'lang':task[0],'error':str(e)})
            done+=1
            if done%20==0:
                batch.dump(W/'drafts.json',drafts)
                print(f'Repair progress {done}/{len(tasks)}',flush=True)
    batch.dump(W/'drafts.json',drafts)
    report={'usage':usage,'errors':errors,'remaining':{lang:len(entries)-len(c) for lang,c in drafts.items()}}
    batch.dump(W/'repair-report.json',report);print(json.dumps(report))
if __name__=='__main__':main()
