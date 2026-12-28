/** Convert raw JSX labels to localized text without changing their compiled English value. */
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const input = JSON.parse(fs.readFileSync(path.join(root,'.localization-work/source.json'),'utf8'));
const available = new Set(input.filter(e=>e.type==='static').map(e=>e.source));
const apply = process.argv.includes('--apply');
let changes=0,files=0,unconverted=[];
function englishValue(raw){
  const result=ts.transpileModule('const x = <Text>'+raw+'</Text>;', {compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText;
  const tree=ts.createSourceFile('out.js',result,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  let value=null;
  function visit(n){if(ts.isPropertyAssignment(n)&&n.name.getText(tree)==='children'&&ts.isStringLiteral(n.initializer))value=n.initializer.text;ts.forEachChild(n,visit);}
  visit(tree);return value;
}
function scan(dir){
 for(const f of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,f.name);
  if(f.isDirectory())scan(p);else if(f.name.endsWith('.tsx'))processFile(p);
 }
}
function processFile(p){
 const text=fs.readFileSync(p,'utf8');
 const file=ts.createSourceFile(p,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const replacements=[];
 function visit(n){
  if(ts.isJsxText(n)&&n.text.trim()&&/[a-zA-Z]/.test(n.text)){
   const lookup=n.text.trim().replace(/\s+/g,' ');
   const raw=text.slice(n.pos,n.end);
   if(!available.has(lookup)){unconverted.push({file:path.relative(root,p),text:lookup});return;}
   const value=englishValue(raw);
   if(value==null){unconverted.push({file:path.relative(root,p),text:lookup});return;}
   // Preserve JSX compiler whitespace and entity behavior, rather than using trim() as the English text.
   replacements.push({start:n.pos,end:n.end,value:'<StaticCopy english={'+JSON.stringify(value)+'} lookup={'+JSON.stringify(lookup)+'} />'});
  }
  ts.forEachChild(n,visit);
 }
 visit(file);
 if(!replacements.length)return;
 files++;changes+=replacements.length;
 if(apply){
  let output=text;
  for(const r of replacements.sort((a,b)=>b.start-a.start))output=output.slice(0,r.start)+r.value+output.slice(r.end);
  output="import StaticCopy from '@/components/StaticCopy';\n"+output;
  fs.writeFileSync(p,output);
 }
}
for(const dir of ['app','components'])scan(path.join(root,dir));
console.log(JSON.stringify({apply,files,changes,unconverted:unconverted.length}));
fs.writeFileSync(path.join(root,'.localization-work/jsx-wiring-audit.json'),JSON.stringify(unconverted,null,2));
