/** Extract interpolated UI templates and preserve runtime user values as placeholders. */
const ts=require('typescript'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'), work=path.join(root,'.localization-work');
const apply=process.argv.includes('--apply'), sources=new Map(), flagged=[];
let count=0,files=0;
function scan(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory())scan(p);else if(/\.(ts|tsx)$/.test(p)&&!f.name.includes('.test.'))parse(p);}}
function parse(p){
 const text=fs.readFileSync(p,'utf8'),file=ts.createSourceFile(p,text,ts.ScriptTarget.Latest,true,p.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const rel=path.relative(root,p),replacements=[];
 function visit(n){
  if(ts.isCallExpression(n)&&n.expression.getText(file)==='localizedText'&&n.arguments.length===2&&ts.isTemplateExpression(n.arguments[0])){
   const tmpl=n.arguments[0], loc=rel+':'+(file.getLineAndCharacterOfPosition(n.getStart(file)).line+1);
   const spans=[...tmpl.templateSpans], parts=[tmpl.head.text,...spans.map(s=>s.literal.text)];
   const expressions=spans.map(s=>s.expression.getText(file));
   // Conditional words or nested templates may encode English plural logic; review manually.
   if(expressions.some(e=>/[?]|\x60/.test(e))){flagged.push({location:loc,reason:'conditional/nested interpolation',source:tmpl.getText(file)});return;}
   const pattern=parts.reduce((a,v,i)=>a+(i?'{{v'+(i-1)+'}}':'')+v,'');
   if(!/[A-Za-z]/.test(parts.join(''))){flagged.push({location:loc,reason:'no static text'});return;}
   const id='s-'+crypto.createHash('sha256').update(pattern).digest('hex').slice(0,20);
   sources.set(id,{id,source:pattern,context:loc,type:'static'});
   const next='localizedTemplate('+JSON.stringify(parts)+', ['+expressions.join(', ')+'], '+n.arguments[1].getText(file)+')';
   replacements.push({start:n.getStart(file),end:n.end,value:next});
  } else ts.forEachChild(n,visit);
 }
 visit(file);
 if(replacements.length){count+=replacements.length;files++;
  if(apply){
   let next=text;for(const r of replacements.sort((a,b)=>b.start-a.start))next=next.slice(0,r.start)+r.value+next.slice(r.end);
   next="import { localizedTemplate } from '@/lib/i18n/staticText';\n"+next;
   fs.writeFileSync(p,next);
  }
 }
}
for(const d of ['app','components','services','data'])scan(path.join(root,d));
fs.writeFileSync(path.join(work,'templates.json'),JSON.stringify([...sources.values()],null,2));
fs.writeFileSync(path.join(work,'template-audit.json'),JSON.stringify(flagged,null,2));
console.log(JSON.stringify({apply,files,converted:count,uniquePatterns:sources.size,flagged:flagged.length}));
