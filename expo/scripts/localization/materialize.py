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
    loaders=[]
    keys={e['source']:key for key,e in expected.items() if e['type']=='static'}
    dest=ROOT/'locales/generated';dest.mkdir(parents=True,exist_ok=True)
    (dest/'static-keys.json').write_text(json.dumps(keys,ensure_ascii=False,separators=(',',':'))+'\n')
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
            if e['type']=='static':static[key]=catalog[key]
            else:
                namespace,p=key[2:].split(':',1);update(ns[namespace],p.split('.'),catalog[key])
        dest=ROOT/'locales/generated'/lang;dest.mkdir(parents=True,exist_ok=True)
        for name,val in [('resources',ns),('static',static)]: (dest/(name+'.json')).write_text(json.dumps(val,ensure_ascii=False,indent=2)+'\n')
        loaders.append(f"  '{lang}': () => ({{ resources: require('@/locales/generated/{lang}/resources.json'), static: require('@/locales/generated/{lang}/static.json') }}),")
    header = """// Generated from explicitly reviewed catalogs; release list remains independent.
export type GeneratedLocale = {
  resources: Record<string, Record<string, unknown>>;
  static: Record<string, string>;
};
const loaders: Record<string, () => GeneratedLocale> = {
"""
    footer = """};
const cache = new Map<string, GeneratedLocale>();
export function loadGeneratedLocale(language: string): GeneratedLocale | undefined {
  if (!Object.prototype.hasOwnProperty.call(loaders, language)) return undefined;
  const cached = cache.get(language);
  if (cached) return cached;
  const locale = loaders[language]();
  cache.set(language, locale);
  return locale;
}
let keys: Record<string, string> | undefined;
export function getGeneratedStatic(language: string, english: string): string | undefined {
  const locale = loadGeneratedLocale(language);
  if (!locale) return undefined;
  const dictionary = keys ?? (keys = require('@/locales/generated/static-keys.json'));
  if (!Object.prototype.hasOwnProperty.call(dictionary, english)) return undefined;
  return locale.static[dictionary[english]];
}
"""
    (ROOT/'lib/i18n/generatedResources.ts').write_text(header+'\n'.join(loaders)+'\n'+footer)
    print('Materialized',len(a.locale),'reviewed locales. No release settings changed.')
if __name__=='__main__':main()
