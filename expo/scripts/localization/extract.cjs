const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require(process.env.TYPESCRIPT_COMPILER || 'typescript');
const root = path.resolve(__dirname,'../..');
const out = process.env.LOCALIZATION_OUTPUT_DIR || path.join(root,'.localization-work');
fs.mkdirSync(out,{recursive:true});
const entries = new Map();
const dynamic=[];
const rawUx=[];
const smartKey = v => crypto.createHash('sha256').update(v).digest('hex').slice(0,20);
function add(value,context,type='static'){
 if(typeof value!=='string'||!value.trim()) return;
 if(type==='static' && (value==='en'||value==='es'||!/[a-zA-Z]/.test(value)||/^https?:|^mailto:|^tel:|^sms:|^sk-|^Bearer /i.test(value)||value.length>10000)) return;
 const key=type==='static'?'s-'+smartKey(value):context;
 if(!entries.has(key)) entries.set(key,{id:key,source:value,context,type});
}
function flat(x,p,ns){
 if(typeof x==='string') add(x,'j-'+ns+':'+p,'json');
 else if(Array.isArray(x)) x.forEach((v,i)=>flat(v,p? p+'.'+i:String(i),ns));
 else if(x&&typeof x==='object') Object.entries(x).forEach(([k,v])=>flat(v,p?p+'.'+k:k,ns));
}
for(const file of fs.readdirSync(path.join(root,'locales/en'))) if(file.endsWith('.json')) flat(JSON.parse(fs.readFileSync(path.join(root,'locales/en',file),'utf8')),'',file.slice(0,-5));
function scan(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory()) scan(p);else if(/\.(ts|tsx)$/.test(p)&&!f.name.includes('.test.')) parse(p);}}
function textNode(n){return n && (ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))?n.text:null;}
function spanishAncestor(n){for(let a=n.parent;a;a=a.parent){if(ts.isVariableDeclaration(a)||ts.isPropertyAssignment(a)){const x=a.name?.getText()??'';if(/(^|_)ES$|SPANISH|Spanish|^es$|SpanishLabels|labelEs$/i.test(x)&&!/^english/i.test(x)) return true;}}return false;}
function userField(n){for(let a=n.parent;a;a=a.parent){if(ts.isPropertyAssignment(a)){const k=a.name.getText().replace(/['"]/g,'');return /^(en|title|subtitle|name|description|content|body|label|actionLabel|text|prompt|question|answer|hint|message|example|explain|application|miniExercise|instruction|instructions|steps|summary|takeaway|tagline|supportLine|commonTriggers|whatItFeelsLike|helpfulStrategies|reflectionQuestions|whenToUse|helpText|affirmations|options|suggestions|labelEn)$/i.test(k);}if(ts.isCallExpression(a)||ts.isFunctionLike(a)) return false;}return false;}
function parse(p){
 const rel=path.relative(root,p).replaceAll('\\','/');
 if(rel==='constants/community.ts') return;
 const src=ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true,p.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const where=n=>rel+':'+(src.getLineAndCharacterOfPosition(n.getStart(src)).line+1);
 function literalOrArray(n,context){if(!n)return;const v=textNode(n);if(v!=null)add(v,context);else if(ts.isArrayLiteralExpression(n))n.elements.forEach(x=>literalOrArray(x,context));else dynamic.push({location:context,expression:n.getText(src).slice(0,120)});}
 function visit(n){
 if(ts.isCallExpression(n)){
  const name=n.expression.getText(src);
  if(['localizedText','localizedNeutral','translateCopy','translatePaywallCopy','localizedArray','localizedArrayProxy'].includes(name))literalOrArray(n.arguments[0],where(n));
  if(['localizedTemplate','translatePaywallTemplate'].includes(name)&&n.arguments[0]&&ts.isArrayLiteralExpression(n.arguments[0])) {const parts=n.arguments[0].elements.map(textNode);if(parts.every(v=>v!=null))add(parts.reduce((a,v,i)=>a+(i?'{{v'+(i-1)+'}}':'')+v,''),where(n));}
  if(name==='localizedField')literalOrArray(n.arguments[2],where(n));
  if(name==='localizedFields'&&n.arguments[1]&&ts.isObjectLiteralExpression(n.arguments[1])) for(const prop of n.arguments[1].properties) if(ts.isPropertyAssignment(prop)&&ts.isObjectLiteralExpression(prop.initializer)) for(const sub of prop.initializer.properties) if(ts.isPropertyAssignment(sub)&&sub.name.getText(src).replace(/['"]/g,'')==='en') literalOrArray(sub.initializer,where(sub));
 }
 if((ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))&&!spanishAncestor(n)&&userField(n)&&/^(data|services|components|app|constants)\//.test(rel)){
  const v=n.text;
  // Only UI/curriculum field values; skip routes, IDs, tokens, URLs and analytics.
  if(v.length>=2&&!/^[a-z0-9_-]+$/.test(v)&&!/^[/@#]|^[A-F0-9]{16,}$/.test(v)) add(v,where(n));
 }
 if(ts.isJsxText(n)&&n.text.trim()&&/[a-zA-Z]/.test(n.text)){const value=n.text.trim().replace(/\s+/g,' ');add(value,where(n));rawUx.push({location:where(n),text:value});}
 ts.forEachChild(n,visit);
 }
 visit(src);
}
for(const dir of ['app','components','data','services','constants','providers','hooks'])scan(path.join(root,dir));
const all=[...entries.values()];
fs.writeFileSync(path.join(out,'source.json'),JSON.stringify(all,null,2));
fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify({dynamic,rawUx},null,2));
console.log(JSON.stringify({json:all.filter(x=>x.type==='json').length,static:all.filter(x=>x.type==='static').length,characters:all.reduce((n,x)=>n+x.source.length,0),dynamic:dynamic.length,rawJsx:rawUx.length}));
