"""Materialize reviewed catalogs; never auto-enable a locale from a draft."""
import json,pathlib,re,argparse
ROOT=pathlib.Path(__file__).resolve().parents[2]
WORK=ROOT/'.localization-work'
def placeholders(s):
    return sorted(re.findall(r'\{\{[^{}]+\}\}|%\d*\$?[sdf]|\$\{[^{}]+\}',s))
def update(x,p,value):
    if not p:return value
    head,*tail=p
    if isinstance(x,list):x[int(head)]=update(x[int(head)],tail,value)
    else:x[head]=update(x[head],tail,value)
    return x
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--reviewed',required=True,type=pathlib.Path,help='Explicitly reviewed catalog export, not drafts.json')
    parser.add_argument('--locale',required=True,action='append')
    a=parser.parse_args()
    if a.reviewed.name=='drafts.json':raise ValueError('Unreviewed drafts cannot be materialized directly')
    sources=json.loads((WORK/'source.json').read_text())
    reviewed=json.loads(a.reviewed.read_text())
    expected={x['id']:x for x in sources}
    imports=[]; bundles=[]; statics=[]
    for lang in a.locale:
        if not re.fullmatch(r'[a-z]{2}(?:-[A-Za-z]{4})?',lang) or lang=='en':raise ValueError('Invalid locale '+lang)
        catalog=reviewed[lang]
        missing=set(expected)-set(catalog)
        if missing:raise ValueError(f'{lang} has {len(missing)} missing entries')
        for key,e in expected.items():
            value=catalog[key]
            if not isinstance(value,str) or not value.strip() or placeholders(value)!=placeholders(e['source']):raise ValueError(f'Invalid {lang}: {key}')
        ns={f.stem:json.loads(f.read_text()) for f in sorted((ROOT/'locales/en').glob('*.json'))}
        static={}
        for key,e in expected.items():
            if e['type']=='static':static[e['source']]=catalog[key]
            else:
                namespace,p=key[2:].split(':',1);update(ns[namespace],p.split('.'),catalog[key])
        dest=ROOT/'locales/generated'/lang;dest.mkdir(parents=True,exist_ok=True)
        for name,val in [('resources',ns),('static',static)]: (dest/(name+'.json')).write_text(json.dumps(val,ensure_ascii=False,indent=2)+'\n')
        var=lang.replace('-','_')
        imports.extend([f"import {var}Resources from '@/locales/generated/{lang}/resources.json';",f"import {var}Static from '@/locales/generated/{lang}/static.json';"])
        bundles.append(f"  '{lang}': {var}Resources,");statics.append(f"  '{lang}': {var}Static,")
    (ROOT/'lib/i18n/generatedResources.ts').write_text('// Generated from explicitly reviewed catalogs; release list remains independent.\n'+'\n'.join(imports)+'\nexport const generatedResources: Record<string, Record<string, Record<string, unknown>>> = {\n'+'\n'.join(bundles)+'\n};\nexport const staticTranslations: Record<string, Record<string, string>> = {\n'+'\n'.join(statics)+'\n};\n')
    print('Materialized',len(a.locale),'reviewed locales. No release settings changed.')
if __name__=='__main__':main()
