import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const locales = read('lib/i18n/qaLanguages.json').filter(x=>x!=='en');
assert.equal(locales.length,28);
const keys=read('locales/generated/learning-final/keys.json');
assert.equal(Object.keys(keys).length,304);
const ids=Object.values(keys).sort();
const existing=read('locales/generated/static-keys.json');
const source=fs.readFileSync('data/learn/insightsLibrary.ts','utf8').split('const SPANISH_INSIGHT_COPY_BY_ID')[0];
const literals=[...source.matchAll(/^\s*(title|explanation|scenario|suggestedToolLabel):\s*('(?:\\.|[^'\\])*'),/gm)].map(m=>({field:m[1],value:Function('return '+m[2])()}));
assert.equal(literals.length,440,'All 110 daily insights have four visible text fields');
const placeholders=s=>(s.match(/\{\{[^}]*\}\}/g)||[]).sort();
let count=0;
for(const locale of locales){
  const addendum=read('locales/generated/learning-final/'+locale+'.json');
  const dictionary=read('locales/generated/'+locale+'/static.json');
  assert.deepEqual(Object.keys(addendum).sort(),ids,locale+': all reviewed addendum IDs');
  for(const [en,id] of Object.entries(keys)){
    const value=addendum[id];
    assert.ok(typeof value==='string'&&value.trim(),locale+': missing '+id);
    assert.deepEqual(placeholders(value),placeholders(en),locale+': placeholders '+id);
    assert.notEqual(value.trim(),en.trim(),locale+': English fallback '+id);
    count++;
  }
  for(const item of literals){
    const en=item.value;
    const translated=dictionary[existing[en]] ?? addendum[keys[en]];
    assert.ok(typeof translated==='string'&&translated.trim(),locale+': daily insight '+item.field+' '+en.slice(0,40));
    if(item.field==='explanation'||item.field==='scenario')assert.notEqual(translated.trim(),en.trim(),locale+': English daily insight');
  }
}
console.log('PASS: '+count+' reviewed addendum entries; all 110 daily insight records checked across '+locales.length+' languages.');
