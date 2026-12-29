// Draft marketing artwork from verified simulator screenshots; never manufactures app UI.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>{const ix=arg.indexOf('='); if(ix<2)throw Error('Use --key=value');return [arg.slice(2,ix),arg.slice(ix+1)]}));
const raw=args.raw, out=args.out, metadata=args.metadata??'metadata/international', icon=args.icon??'assets/images/icon.png';
const locales=(args.locales??'es,fr').split(',');
if(!raw||!out||new Set(locales).size!==locales.length||locales.some(l=>!/^[a-z]{2}(-[A-Za-z]{4})?$/.test(l)))throw Error('Required: --raw, --out, valid --locales');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=b=>createHash('sha256').update(b).digest('hex');
const data=b=>'data:image/png;base64,'+b.toString('base64');
const pngSize=b=>{if(b.length<24||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Expected PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)]};
const logo=await fs.readFile(icon);pngSize(logo);
const h=escape;
const common=`
*{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden}
body{font-family:"Noto Sans","Noto Sans CJK JP","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans Devanagari","Noto Sans Thai",Arial,sans-serif;color:#22213c;background:#fff;}
[lang=ja]{font-family:"Noto Sans CJK JP",sans-serif}[lang=ko]{font-family:"Noto Sans CJK KR",sans-serif}[lang=zh-Hans]{font-family:"Noto Sans CJK SC",sans-serif}[lang=zh-Hant]{font-family:"Noto Sans CJK TC",sans-serif}
.canvas{width:100%;height:100%;position:relative;overflow:hidden;background:radial-gradient(ellipse at 82% 70%,#d8d1fb 0%,transparent 48%),linear-gradient(155deg,#fff 10%,#f5f2ff 55%,#e5ddff 100%)}
.brand{display:flex;align-items:center;justify-content:center;gap:18px;font-weight:750;letter-spacing:-.025em;direction:ltr}.brand img{border-radius:23%;box-shadow:0 8px 30px #3426741a}
.fit{overflow-wrap:anywhere;word-break:normal;line-height:1.2;overflow:hidden;letter-spacing:-.025em}
[dir=rtl] .fit{letter-spacing:0;line-height:1.35}
.phone{background:#232033;padding:13px;border-radius:68px;box-shadow:0 30px 80px #3c276b40,0 3px 12px #1c15362d;overflow:hidden;direction:ltr}.phone img{width:100%;height:100%;display:block;border-radius:55px;object-fit:contain;background:#fff}
.store .brand{position:absolute;top:92px;left:80px;right:80px;font-size:45px}.store .brand img{width:74px;height:74px}.store h1{position:absolute;top:228px;height:458px;left:79px;right:79px;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:100px;color:#282043}
.store .phone{position:absolute;top:760px;left:50%;transform:translateX(-50%);width:920px;height:2013px;border-radius:86px;padding:18px}.store .phone img{border-radius:70px}
.ad .brand{position:absolute;top:46px;left:64px;right:64px;font-size:30px}.ad .brand img{width:48px;height:48px}.ad h1{position:absolute;top:112px;left:55px;right:55px;height:215px;margin:0;text-align:center;display:flex;align-items:center;justify-content:center;color:#2d254a;font-size:67px;font-weight:800}
.ad .sub{position:absolute;top:336px;left:77px;right:77px;height:145px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:31px;color:#4b4563}
.ad .body{position:absolute;top:510px;left:55px;right:55px;height:655px;display:flex;gap:38px;align-items:center}
.ad .phone{width:303px;height:658px;flex:none;padding:8px;border-radius:37px}.ad .phone img{border-radius:29px}.features{flex:1;display:flex;flex-direction:column;gap:24px;min-width:0}
.feature{display:flex;gap:15px;align-items:center;background:#ffffffba;border:1px solid #cbc1ee;border-radius:25px;min-height:96px;padding:20px;box-shadow:0 5px 15px #45347808}
.tick{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;background:#e6defd;color:#6944bf;font-size:24px;font-weight:bold}
.feature .fit{font-size:31px;font-weight:720;height:82px;display:flex;align-items:center;flex:1;min-width:0}
.cta{position:absolute;left:55px;right:55px;top:1192px;height:97px;border-radius:28px;background:#704bc8;color:white;display:flex;align-items:center;justify-content:center;font-size:37px;font-weight:760;padding:12px 24px;text-align:center}
.watermark{position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:17px;color:#5b5078}
`;
const brand='<div class="brand"><img src="'+data(logo)+'" alt=""><span>BPD Companion</span></div>';
const phone=(b)=>'<div class="phone"><img src="'+data(b)+'" alt="Actual app capture"></div>';
const doc=(locale,kind,markup)=>'<!doctype html><html lang="'+h(locale)+'" dir="'+(/^(ar|he)$/.test(locale)?'rtl':'ltr')+'"><meta charset="utf-8"><style>'+common+'</style><body><main class="canvas '+kind+'">'+markup+'</main></body></html>';
const test=args['layout-test']==='true';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const records=[];
async function render(locale,name,width,height,markup,kind){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  try {
    await page.setContent(doc(locale,kind,markup),{waitUntil:'load'});
    await page.evaluate(()=>document.fonts.ready);
    const errors=await page.evaluate(()=>{
      const fail=[];
      for(const node of document.querySelectorAll('.fit')){
        // Measure inline text using a child, then reduce font until the entire child fits.
        const container=node; const span=document.createElement('span');
        span.style.display='block';span.style.width='100%';span.textContent=container.textContent;container.replaceChildren(span);
        let font=parseFloat(getComputedStyle(container).fontSize), min=font*0.64;
        while((span.scrollHeight>container.clientHeight||span.scrollWidth>container.clientWidth)&&font>min){font-=1;container.style.fontSize=font+'px'}
        if(span.scrollHeight>container.clientHeight||span.scrollWidth>container.clientWidth)fail.push(span.textContent);
      }
      for(const i of document.images)if(!i.complete||!i.naturalWidth)fail.push('Image missing');
      return fail;
    });
    if(errors.length)throw Error('Layout failure '+locale+' '+name+': '+errors.join('; '));
    // Keep the tested 1320 x 2868 layout, but export at the exact Apple medium Dynamic Island size.
    const target=kind==='store'?{width:1206,height:2622}:{width,height};
    if(kind==='store'){
      await page.evaluate(({width,height,target})=>{
        const canvas=document.querySelector('.canvas');
        Object.assign(canvas.style,{width:width+'px',height:height+'px',transformOrigin:'top left',transform:'scale('+target.width/width+','+target.height/height+')'});
      },{width,height,target});
      await page.setViewportSize(target);
    }
    const result=await page.screenshot({type:'png',animations:'disabled'});
    const size=pngSize(result);if(size[0]!==target.width||size[1]!==target.height)throw Error('Unexpected output dimensions');
    const dir=path.join(out,locale,kind);await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,name+'.png'),result);
    return sha(result);
  }finally{await page.close()}
}
try{
for(const locale of locales){
  const input=JSON.parse(await fs.readFile(path.join(metadata,locale+'.json'),'utf8'));const t=input.copy;
  if(input.app_locale!==locale)throw Error('Locale mismatch '+locale);
  const get=(k)=>{const v=t[k];if(typeof v!=='string'||!v.trim())throw Error('Missing key '+locale+' '+k);return h(v)};
  const captures=[];const hashes=new Set();
  for(let i=1;i<=10;i++){const num=String(i).padStart(2,'0');const b=await fs.readFile(path.join(raw,locale,num+'.png'));const [w,ht]=pngSize(b);if(w<1000||ht/w<2.0||ht/w>2.35||(!test&&b.length<10000))throw Error('Invalid native capture '+locale+'/'+num);const hash=sha(b);if(!test&&hashes.has(hash))throw Error('Duplicate native capture '+locale+'/'+num);hashes.add(hash);captures.push({num,b,hash});}
  for(const c of captures){
    const markup=brand+'<h1 class="fit">'+get('screenshot_'+c.num)+'</h1>'+phone(c.b)+(test?'<div class="watermark">TEST PATTERN — NOT FOR PUBLICATION</div>':'');
    const outputHash=await render(locale,c.num,1320,2868,markup,'store');
    records.push({locale,appleLocale:input.app_store_locale,kind:'store',name:c.num,sourceHash:c.hash,outputHash});
  }
  const feature=[1,2,3].map(i=>'<div class="feature"><span class="tick">✓</span><div class="fit">'+get('ad_image_feature_'+i)+'</div></div>').join('');
  const markup=brand+'<h1 class="fit">'+get('ad_image_alternative_hook')+'</h1><div class="sub fit">'+get('ad_image_subtitle')+'</div><div class="body">'+phone(captures[0].b)+'<div class="features">'+feature+'</div></div><div class="cta fit">'+get('ad_image_cta')+'</div>'+(test?'<div class="watermark">TEST PATTERN — NOT FOR PUBLICATION</div>':'');
  const outputHash=await render(locale,'meta-feed',1080,1350,markup,'ad');
  records.push({locale,appleLocale:input.app_store_locale,kind:'ad',name:'meta-feed',sourceHash:captures[0].hash,outputHash});
  console.log('Rendered',locale);
}
await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify({status:test?'LAYOUT TEST ONLY – DO NOT PUBLISH':'DRAFT – manual screenshot, native-language and policy review required',records},null,2));
}finally{await browser.close()}
