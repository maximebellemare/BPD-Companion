"""Integrate machine-reviewed supplemental UI and create unpublished marketing drafts."""
import json, pathlib, sys
import batch, launch_copy
W=batch.WORK
D=launch_copy.D
catalog=json.loads((D/'review-catalogs.json').read_text())
source=json.loads((W/'source.json').read_text())
orig={x['id']:x for x in source}
extra={x['id']:x for x in json.loads((W/'neutral-sources.json').read_text()) if x['id'] not in orig}
reviewed=json.loads((W/'machine-reviewed.json').read_text())
store={'es':'es-MX','fr':'fr-FR','de':'de-DE','pt':'pt-BR','it':'it','ja':'ja','ko':'ko','zh-Hant':'zh-Hant','nl':'nl-NL','sv':'sv','nb':'no','da':'da','fi':'fi','pl':'pl','tr':'tr','ar':'ar-SA','cs':'cs','he':'he','ro':'ro','el':'el','hu':'hu','th':'th','vi':'vi','id':'id','ms':'ms','hi':'hi','uk':'uk','zh-Hans':'zh-Hans'}
assert len(extra)==66 or len(extra)==0
for lang,c in catalog.items():
 assert set(c)==set(json.loads((D/'sources.json').read_text()))
 for k in extra:reviewed[lang][k]=c[k]
 marketing={k[2:]:v for k,v in c.items() if k.startswith('m_')}
 batch.dump(batch.ROOT/'metadata/international'/f'{lang}.json',{'app_locale':lang,'app_store_locale':store[lang],'status':'machine-reviewed draft; human and device QA required; not published','copy':marketing})
batch.dump(W/'source.json',source+list(extra.values()))
batch.dump(W/'machine-reviewed.json',reviewed)
print('Supplemental strings:',len(extra),'marketing languages:',len(catalog))
