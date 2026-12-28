const ts=require('typescript'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const spec=require('./neutral-templates.json');
const sources=new Map(), misses=[];
function add(source,context){const id='s-'+crypto.createHash('sha256').update(source).digest('hex').slice(0,20); sources.set(id,{id,source,context,type:'static'});}
for(const row of spec){
 const rel=row.location.split(':')[0],f=path.join(root,rel),text=fs.readFileSync(f,'utf8');
 const ast=ts.createSourceFile(f,text,ts.ScriptTarget.Latest,true,rel.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);let match;
 function visit(n){if(ts.isCallExpression(n)&&n.expression.getText(ast)==='localizedText'&&n.arguments[0]?.getText(ast)===row.source){if(match)throw Error('duplicate '+row.location);match=n;}ts.forEachChild(n,visit);}
 visit(ast);if(!match){misses.push(row.location);continue;}
 const parts=row.pattern.split(/\{\{v\d+\}\}/);
 const indices=Array.from(row.pattern.matchAll(/\{\{v(\d+)\}\}/g),m=>Number(m[1]));
 if(indices.some((x,i)=>x!==i)||indices.length!==row.values.length)throw Error('invalid placeholders '+row.location);
 add(row.pattern,row.location);
 const replacement='localizedNeutral('+JSON.stringify(row.pattern)+', ['+row.values.join(', ')+'], '+match.arguments[0].getText(ast)+', '+match.arguments[1].getText(ast)+')';
 let next=text.slice(0,match.getStart(ast))+replacement+text.slice(match.end);
 if(!next.includes('import { localizedNeutral }'))next="import { localizedNeutral } from '@/lib/i18n/staticText';\n"+next;
 fs.writeFileSync(f,next);
}
if(misses.length){console.error(misses);process.exitCode=1;}
for(const s of ['Quick','Full','A grounding exercise may help before acting.','{{v0}} may help in those moments.','Latest','Average','a few hours','24 hours'])add(s,'conditional template fragment');
fs.writeFileSync(path.join(root,'.localization-work/neutral-sources.json'),JSON.stringify([...sources.values()],null,2));
console.log('Wired',spec.length-misses.length,'neutral templates',sources.size,'unique source strings');
