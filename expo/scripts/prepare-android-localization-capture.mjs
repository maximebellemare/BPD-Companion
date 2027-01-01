/**
 * CI-only simulator capture overlay. Never commit the generated changes or ship this build.
 * No real backend, subscription, tracking, account, or application identity.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
assert.equal(process.env.CI, 'true');
assert.equal(process.env.GITHUB_REF_NAME, 'android-localization-screenshot-qa');
assert.equal(process.env.BPD_CAPTURE_ONLY, '1');
assert(process.cwd().endsWith('/expo'));
const write=(p,s)=>fs.writeFileSync(p,s);
const patch=(p,a,b)=>{let s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Expected exactly one match in '+p);write(p,s.replace(a,b));};
for(const k of Object.keys(process.env))assert(!/^EXPO_PUBLIC_|^META_CLIENT_TOKEN$/.test(k)||!process.env[k],'Production configuration present: '+k);
for(const f of fs.readdirSync('.'))if(/^\.env($|\.)/.test(f)&&f!=='.env.example')throw Error('Unexpected environment file: '+f);
write('app.config.ts',`import app from './app.json';
import QA_LANGUAGES from './lib/i18n/qaLanguages.json';
export default () => {
 if(process.env.BPD_CAPTURE_ONLY !== '1' || process.env.CI !== 'true') throw Error('Simulator capture config only');
 const c=app.expo as any;
 const plugins=(c.plugins??[]).filter((p:any)=>!['singular-react-native','react-native-fbsdk-next','@react-native-firebase/app','@react-native-firebase/analytics'].includes(typeof p==='string'?p:p[0]));
 return {...c, name:'BPD Companion', slug:'bpd-companion-screenshot-qa', owner:undefined, scheme:'bpd-capture',
 runtimeVersion:undefined, updates:{enabled:false}, extra:{router:{},localizationQA:true},
 ios:{...c.ios,bundleIdentifier:'app.bpdcompanion.screenshotqa',infoPlist:{...c.ios.infoPlist,FIREBASE_ANALYTICS_COLLECTION_DEACTIVATED:true,FirebaseAppDelegateProxyEnabled:false}},
 android:{...c.android,package:'app.bpdcompanion.screenshotqa',googleServicesFile:undefined,permissions:[],blockedPermissions:['android.permission.INTERNET','com.google.android.gms.permission.AD_ID']},
 plugins:[...plugins,'./plugins/with-android-locale-resource-qualifiers.cjs',['expo-localization',{supportedLocales:QA_LANGUAGES,supportsRTL:true}]]};
};
`);
write('lib/capture-network-guard.ts',`/* Only generated in disposable CI checkout. No remote JS requests. */
const oldFetch=globalThis.fetch;
globalThis.fetch=((input:any,init:any)=> {
 const url=typeof input==='string'?input:input?.url??String(input);
 if(/^https?:\\/\\//i.test(url) && !/^https?:\\/\\/(?:127\\.0\\.0\\.1|localhost):(?:8081|8765)(?:\\/|$)/i.test(url)) return Promise.reject(new Error('Remote requests disabled for capture'));
 return oldFetch(input,init);
}) as typeof fetch;
export {};
`);
patch('app/_layout.tsx','import "@/lib/productionConsole";','import "@/lib/capture-network-guard";\nimport "@/lib/productionConsole";');
patch('app/_layout.tsx','import RouteGate from "@/components/RouteGate";','import RouteGate from "@/components/CaptureRouteGate";');
patch('app/_layout.tsx','void initializeSingular();','// No production analytics in capture simulator.');
patch('app/_layout.tsx','{NotificationManagerLazy && (','{false && NotificationManagerLazy && (');
write('components/CaptureRouteGate.tsx',`import {useEffect,useRef} from 'react';
import {useRouter,usePathname,useRootNavigationState} from 'expo-router';
import {I18nManager} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as FS from 'expo-file-system/legacy';
import {useLocalization} from '@/providers/LocalizationProvider';
import {i18n} from '@/lib/i18n';
import {normalizeLanguageTag,isRtlLanguage} from '@/lib/i18n/languages';
const directory=FS.documentDirectory+'bpd-simulator-capture/';
const routes:Record<string,[string,string]>={'01':['/(tabs)/(home)','/'],'02':['/(tabs)/insights','/insights'],'03':['/(tabs)/companion','/companion'],'04':['/message-guard','/message-guard'],'05':['/guided-regulation','/guided-regulation'],'06':['/(tabs)/learn','/learn'],'07':['/scenario-simulator','/scenario-simulator'],'08':['/check-in','/check-in'],'09':['/(tabs)/journal','/journal'],'10':['/daily-rituals','/daily-rituals']};
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const write=async(name:string,data:any)=>FS.writeAsStringAsync(directory+name,JSON.stringify(data));
export default function CaptureRouteGate(){
 const router=useRouter(),pathname=usePathname(),root=useRootNavigationState();
 const {isReady,setLanguage}=useLocalization();
 const pathRef=useRef(pathname),readyRef=useRef(false),rootRef=useRef(false),started=useRef(false);
 pathRef.current=pathname;readyRef.current=isReady;rootRef.current=!!root?.key;
 useEffect(()=>{
  void SplashScreen.hideAsync();
  if(started.current)return;started.current=true;
  void(async()=>{
   await FS.makeDirectoryAsync(directory,{intermediates:true});
   await write('boot.json',{date:Date.now(),language:i18n.language});
   let last='';
   while(true){
    try{
     if(!readyRef.current){await write('status.json',{ready:false,root:rootRef.current,path:pathRef.current});await pause(1000);continue;}
     await write('status.json',{ready:true,root:rootRef.current,path:pathRef.current,language:i18n.language});
     const file=await FS.getInfoAsync(directory+'command.json');
     if(!file.exists){await pause(350);continue;}
     const cmd=JSON.parse(await FS.readAsStringAsync(directory+'command.json'));
     if(!cmd.token||last===cmd.token){await pause(350);continue;}
     const locale=normalizeLanguageTag(cmd.locale),route=routes[cmd.screen];
     if(!locale||!route)throw Error('Invalid capture command');
     last=cmd.token;
     await setLanguage(locale);
     if(i18n.language!==locale)throw Error('Capture locale mismatch: '+i18n.language);
     if(I18nManager.isRTL!==isRtlLanguage(locale)){
      await write('response.json',{token:cmd.token,restart:true,locale});await pause(1000);continue;
     }
     router.replace(route[0] as never);
     for(let i=0;i<60&&pathRef.current!==route[1];i++)await pause(250);
     if(pathRef.current!==route[1])throw Error('Route did not resolve: '+pathRef.current+' expected '+route[1]);
     await pause(2300);
     await write('response.json',{token:cmd.token,locale:i18n.language,path:pathRef.current,rtl:I18nManager.isRTL});
    }catch(e){await write('error.json',{message:String(e),token:last}).catch(()=>{});await pause(1500);}
   }
  })().catch(e=>console.warn('Capture filesystem error',e));
 },[router,setLanguage]);
 return null;
}
`);
patch('services/subscription/purchasesService.ts', "export function isExpoGoPurchases(): boolean {\n  return Constants.appOwnership === 'expo';\n}", "export function isExpoGoPurchases(): boolean {\n  return true; // Existing offline preview mode in disposable CI checkout only.\n}");
patch('app/(tabs)/(home)/index.tsx','hasSeenTodayTutorial()','Promise.resolve(true)');
// Capture the authentic Learning Paths tab, not the separate daily-insight widget whose content locales still need review.
patch('app/(tabs)/learn/index.tsx',"useState<ActiveTab>('explore')", "useState<ActiveTab>('paths')");
patch('providers/LocalizationProvider.tsx',"if (directionChanged) Alert.alert('BPD Companion', RESTART_COPY[usable]);","// CI harness restarts the emulator when switching direction.");
patch('providers/LocalizationProvider.tsx',"Alert.alert('BPD Companion', RESTART_COPY[selectableLanguage]);","// CI harness restarts the emulator when switching direction.");
// The preview controller changes only locale/route. Actual visual screens render from the app source.
write('app/capture-preview.tsx',`import React,{useEffect,useRef} from 'react';
import {View,Text} from 'react-native';
import {useRouter,useLocalSearchParams} from 'expo-router';
import {useLocalization} from '@/providers/LocalizationProvider';
import {i18n} from '@/lib/i18n';
import {normalizeLanguageTag} from '@/lib/i18n/languages';
const routes:Record<string,string>={'01':'/(tabs)/(home)','02':'/(tabs)/insights','03':'/(tabs)/companion','04':'/message-guard','05':'/guided-regulation','06':'/(tabs)/learn','07':'/scenario-simulator','08':'/check-in','09':'/(tabs)/journal','10':'/daily-rituals'};
export default function CapturePreview(){
 const {lang,screen}=useLocalSearchParams<{lang?:string;screen?:string}>();
 const {isReady,setLanguage}=useLocalization();const router=useRouter();const token=useRef('');
 useEffect(()=>{
  const locale=normalizeLanguageTag(lang),target=routes[screen??''];
  if(!isReady||!locale||!target)return;
  const next=locale+':'+screen;if(token.current===next)return;token.current=next;
  void setLanguage(locale).then(()=>{
   if(i18n.language!==locale)throw Error('Capture locale mismatch');
   router.replace(target as never);
  });
 },[isReady,lang,screen,setLanguage,router]);
 return <View style={{flex:1,backgroundColor:'#fff',justifyContent:'center',alignItems:'center'}}><Text testID="capture-transition">CAPTURE TRANSITION • NOT A STORE SCREEN</Text></View>;
}
`);
console.log('Prepared separate simulator identity, offline preview, original screen routes and language controller. No release build.');
