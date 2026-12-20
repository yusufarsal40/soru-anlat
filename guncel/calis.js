const {app,BrowserWindow,ipcMain,net,shell,safeStorage,session,powerSaveBlocker}=require('electron');
const path=require('path'),http=require('http'),crypto=require('crypto'),fs=require('fs'),os=require('os'),{Worker}=require('worker_threads');
module.exports=O=>{
const YENI=(d=>process.platform==='win32'&&/[^\x20-\x7e]/.test(d)&&process.env.ProgramData?path.join(process.env.ProgramData,'SoruAnlatici','ses3'):path.join(d,'ses3'))(app.getPath('userData'));let sesHata='';let sesD={durum:fs.existsSync(path.join(YENI,'tamam'))?'hazir':'yok'};
const OLLAMA=process.env.SORU_OLLAMA||'http://127.0.0.1:11434',OPENAI='https://api.openai.com/v1/responses';
const SESLER=app.isPackaged?path.join(process.resourcesPath,'sesler'):path.join(O.kok,'sesler');
const LINK={ollama:'https://ollama.com/download',openai:'https://platform.openai.com/api-keys'};
const gb=os.totalmem()/2**30;let ayar={saglayici:'yerel',model:gb>=15?'qwen3-vl:8b-instruct':'qwen3-vl:4b-instruct',oamodel:'gpt-6.1-terra',zorModel:'',anahtar:'',telefon:false,kod:'',dogal:false,dogalMod:'yuksek',dogalHiz:{}},win;
const dosya=()=>path.join(app.getPath('userData'),'ayar.json');const yaz=()=>fs.writeFileSync(dosya(),JSON.stringify(ayar));
const anahtar=()=>{try{return ayar.anahtar?safeStorage.decryptString(Buffer.from(ayar.anahtar,'base64')):''}catch{return''}};
const isler=new Map();
async function* satir(r){const d=new TextDecoder();let k='';for await(const p of r.body){k+=d.decode(p,{stream:true});let i;while((i=k.indexOf('\n'))>=0){yield k.slice(0,i).trim();k=k.slice(i+1)}}if(k.trim())yield k.trim()}
const oll=async(y,o)=>{try{return await net.fetch(OLLAMA+y,o)}catch(e){throw e?.name==='AbortError'?e:{code:'ollama_yok'}}};
const hataYap=x=>({hata:x?.name==='AbortError'?'cancelled':x?.code&&typeof x.code==='string'?x.code:'upstream_error',mesaj:String(x?.message||'')});
const guvenli=f=>async(e,...a)=>{if(e.senderFrame!==win?.webContents.mainFrame)return{hata:'izin'};try{return await f(e,...a)}catch(x){return hataYap(x)}};
const isle=f=>guvenli(async(e,id,x)=>{const c=new AbortController();isler.set(id,c);try{return await f(y=>e.sender.send('olay-'+id,y),c.signal,x)}finally{isler.delete(id)}});
ipcMain.handle('iptal',guvenli((e,id)=>{isler.get(id)?.abort()}));
ipcMain.handle('ac',guvenli((e,a)=>{if(LINK[a])shell.openExternal(LINK[a])}));
// Aynı 30B modelin iki adı var: hangisi inmişse o kullanılır, ikisi de yoksa yeni ad kalır.
const esAd=M=>{const E='qwen3-vl:30b',Y='qwen3-vl:30b-a3b-instruct',o=ayar.model;if((o===E||o===Y)&&!M.includes(o))ayar.model=M.includes(E)?E:Y;if(ayar.model!==o)yaz()};
const durum=async()=>{let ollama=false,var_=false,modeller=[];try{const j=await(await net.fetch(OLLAMA+'/api/tags',{signal:AbortSignal.timeout(3000)})).json();ollama=true;modeller=(j.models||[]).map(m=>String(m.name));esAd(modeller);var_=modeller.includes(ayar.model)}catch{}
  return{saglayici:ayar.saglayici,model:ayar.model,zorModel:ayar.zorModel,modeller,oamodel:ayar.oamodel,anahtarVar:!!anahtar(),ollama,modelVar:var_,gb:Math.round(gb),surum:O.surum.surum,notlar:O.surum.notlar,guncelleme:gunc,sesD,sesHata,dogal:dogal.durum(),telefon:ayar.telefon,adresler:sunucu?adresler():[],telHata}};
ipcMain.handle('durum',guvenli(durum));
ipcMain.handle('ayar',guvenli(async(e,a)=>{if(a.yeniKod)ayar.kod=crypto.randomBytes(12).toString('hex');if(typeof a.telefon==='boolean'){ayar.telefon=a.telefon;await sunucuAyarla()}if(['yerel','openai'].includes(a.saglayici))ayar.saglayici=a.saglayici;if(a.zorModel==='')ayar.zorModel='';for(const k of['model','oamodel','zorModel'])if(typeof a[k]==='string'&&/^[\w.:\/-]{1,80}$/.test(a[k]))ayar[k]=a[k];
  if(typeof a.anahtar==='string'){if(!a.anahtar)ayar.anahtar='';else{if(!safeStorage.isEncryptionAvailable())throw{code:'kasa'};ayar.anahtar=safeStorage.encryptString(a.anahtar.trim()).toString('base64')}}yaz()}));
ipcMain.handle('indir',isle(async(yolla,signal,x)=>{const ad=typeof x==='string'&&/^[\w.:\/-]{1,80}$/.test(x)?x:ayar.model;const r=await oll('/api/pull',{method:'POST',signal,body:JSON.stringify({model:ad,stream:true})});if(!r.ok)throw{code:'indirme'};
  let son=0;for await(const l of satir(r)){if(!l)continue;const j=JSON.parse(l);if(j.error)throw{code:'indirme',message:j.error};if(Date.now()-son>250||j.status==='success'){son=Date.now();yolla({durum:j.status,toplam:j.total||0,inen:j.completed||0})}}return{}}));
// Küçük modeller bazen aynı paragrafı sonsuza dek yazar. Döngünün başladığı yeri bulur, yoksa -1.
// Gerçek döngü: aynı parça art arda en az 4 kez gelir. Ders satırlarında her adım soruyu alıntılayıp aynı çizimi yineleyebilir; bunlar sayılmaz.
function dongu(t){if(t.length<900)return -1;const k=t.slice(-4000),u=k.slice(-110);if(!/[\p{L}\d]/u.test(u))return -1;
  const d=k.length-110-k.lastIndexOf(u,k.length-111);if(d>0&&d*4<=k.length){const p=k.slice(-d);if(k.slice(-4*d)===p.repeat(4))return t.length-3*d}
  const ders=t.includes('{"t":"'),say=(k,u)=>{let n=0,i=-1;while((i=k.indexOf(u,i+1))>=0)n++;return n};
  if(!ders)return say(k,u)>=4?t.indexOf(u)+u.length:-1;
  const c=t.slice(-12000).replace(/^\{"t":"(?:test|kart)"[^\n]*\n?/gm,'').replace(/"(?:soruda":\[|cizim":\{)[^\n]*?(?=\}\n|$)/gm,'').slice(-4000),v=c.slice(-110);return c.length>=900&&/[\p{L}\d]/u.test(v)&&say(c,v)>=4?(t.indexOf(v)>=0?t.indexOf(v)+v.length:t.length):-1}
let calisan=0;const sorCalis=async(yolla,signal,x)=>{const yerel=ayar.saglayici==='yerel';if(yerel){if(x.zor)dogal.kapat();else dogal.yerVer()}calisan++;try{return await sorIc(yolla,signal,x)}finally{calisan--;if(!x.kisa&&!x.zor&&!signal.aborted&&!calisan)dogal.onYukle()}};
// Doğal ses için ekran kartında yer açar: boşta duran yapay zekâ modelini bellekten indirir.
const yerAc=async()=>{if(calisan||ayar.saglayici!=='yerel')return false;try{const ps=async()=>((await(await net.fetch(OLLAMA+'/api/ps',{signal:AbortSignal.timeout(3000)})).json()).models||[]).map(m=>String(m.name)).filter(n=>n===ayar.model||n===ayar.zorModel);const L=await ps();if(!L.length||calisan)return false;for(const model of L)await net.fetch(OLLAMA+'/api/generate',{method:'POST',signal:AbortSignal.timeout(8000),body:JSON.stringify({model,keep_alive:0})}).then(r=>r.text());
  for(let i=0;i<16;i++){if(!(await ps()).length){await new Promise(r=>setTimeout(r,700));return!calisan}await new Promise(r=>setTimeout(r,500))}}catch{}return false};
const sorIc=async(yolla,signal,x,tekrar=0)=>{const ic=new AbortController();signal.addEventListener('abort',()=>ic.abort());if(signal.aborted)ic.abort();const dis=signal;signal=ic.signal;let bak=0;let t='',kesik=false,son=0,dus=0;const ver=p=>{t+=p;if(t.length-bak>300){bak=t.length;const d=dongu(t);if(d>=0){t=t.slice(0,d);ic.abort();throw{code:'dongu'}}}if(Date.now()-son>200){son=Date.now();yolla(t)}};
  const resim=(x.resimler||[]).map(b=>Buffer.from(b).toString('base64'));
  try{if(ayar.saglayici==='yerel'){
    const model=x.zor&&ayar.zorModel||ayar.model,melez=/^(qwen3\.[5-9]|gemma4|qwen4)/.test(model),dusunen=/thinking/.test(model)||melez&&x.zor;
    const iste=dusun=>oll('/api/chat',{method:'POST',signal,body:JSON.stringify({model,stream:true,keep_alive:'15m',...(dusun===undefined?{}:{think:dusun}),messages:[{role:'user',content:x.metin,...(resim.length?{images:resim}:{})}],options:{num_ctx:dusunen||x.zor?(gb>=44?32768:24576):16384,num_predict:dusunen?(gb>=44?22000:17000):x.kisa==='az'?500:x.kisa?3000:12000,temperature:(x.zor?.6:.3)+tekrar*.2,repeat_penalty:x.zor||tekrar?1.12:1.05,repeat_last_n:x.zor||tekrar?512:128}})});
    let r=await iste(melez?!!x.zor:undefined);if(r.status===400&&melez)r=await iste();
    if(r.status===404)throw{code:'model_yok'};if(!r.ok)throw{code:/memory/i.test(await r.text())?'bellek':'upstream_error'};
    for await(const l of satir(r)){if(!l)continue;const j=JSON.parse(l);if(j.error)throw{code:/memory/i.test(j.error)?'bellek':'upstream_error',message:j.error};if(j.message?.content)ver(j.message.content);else if(j.message?.thinking&&!t){dus+=j.message.thinking.length;if(Date.now()-son>1200){son=Date.now();yolla('…'+dus)}}if(j.done)kesik=j.done_reason==='length'}
  }else{const k=anahtar();if(!k)throw{code:'anahtar'};
    let r;try{r=await net.fetch(OPENAI,{method:'POST',signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+k},body:JSON.stringify({model:ayar.oamodel,store:false,stream:true,...(x.zor?{reasoning:{effort:'high'}}:{}),input:[{role:'user',content:[{type:'input_text',text:x.metin},...resim.map(b=>({type:'input_image',image_url:'data:image/jpeg;base64,'+b}))]}]})})}catch(e){throw e?.name==='AbortError'?e:{code:'internet'}}
    if(!r.ok)throw{code:{401:'anahtar',404:'oamodel',429:'rate_limited'}[r.status]||'upstream_error'};
    for await(const l of satir(r)){if(!l.startsWith('data:'))continue;const s=l.slice(5).trim();if(s==='[DONE]')break;const j=JSON.parse(s);if(j.type==='response.output_text.delta')ver(j.delta);else if(j.type==='response.incomplete')kesik=true;else if(j.type==='response.refusal.delta')throw{code:'refused'};else if(j.type==='response.failed'||j.type==='error')throw{code:'upstream_error'}}}
  }catch(e){if(e?.code==='dongu'&&!tekrar&&!dis.aborted)return sorIc(yolla,dis,x,1);if(t)yolla(t);throw e}
  if(!t.trim())throw{code:'empty_completion'};yolla(t);return{text:t,truncated:kesik}};
ipcMain.handle('sor',isle(sorCalis));
// --- otomatik güncelleme: GitHub'daki küçük kod dosyaları, sha256 ile doğrulanır ---
let gunc={durum:'yok'};const KAYNAK=(!app.isPackaged&&process.env.SORU_GUNCEL)||'https://raw.githubusercontent.com/yusufarsal40/soru-anlat/main/guncel/';
async function guncelle(){if(['iniyor','hazir'].includes(gunc.durum))return gunc;const al=async f=>{const r=await net.fetch(KAYNAK+f,{cache:'no-store',signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('http '+r.status);return Buffer.from(await r.arrayBuffer())};
  try{gunc={durum:'bakiyor'};const ham=await al('surum.json'),m=JSON.parse(ham);if(!/^\d+\.\d+\.\d+$/.test(m.surum))throw Error('surum');
    if(!O.yeni(m.surum,O.surum.surum))return gunc={durum:'guncel'};if(m.taban!==O.TABAN)return gunc={durum:'kurulum',surum:m.surum};
    try{if(JSON.parse(fs.readFileSync(path.join(O.G,'bozuk.json'))).surum===m.surum)return gunc={durum:'guncel'}}catch{}
    const L=Object.entries(m.dosyalar||{});if(!L.length||L.length>200||!m.dosyalar['calis.js'])throw Error('liste');gunc={durum:'iniyor',surum:m.surum};
    const gecici=path.join(O.G,'gecici'),hedef=path.join(O.G,m.surum);fs.rmSync(gecici,{recursive:true,force:true});
    for(const[f,h]of L){if(!/^[\w-]+(\.[\w-]+)*(\/[\w-]+(\.[\w-]+)*)*$/.test(f))throw Error('ad');let b=null;try{b=fs.readFileSync(path.join(O.dizin,f))}catch{}const oz=b=>crypto.createHash('sha256').update(b).digest('hex');if(!b||oz(b)!==h){b=await al(f);if(oz(b)!==h)throw Error('ozet '+f)}const y=path.join(gecici,f);fs.mkdirSync(path.dirname(y),{recursive:true});fs.writeFileSync(y,b)}
    fs.writeFileSync(path.join(gecici,'surum.json'),ham);fs.rmSync(hedef,{recursive:true,force:true});fs.renameSync(gecici,hedef);fs.writeFileSync(path.join(O.G,'etkin.json'),JSON.stringify({surum:m.surum,deneme:0}));
    for(const x of fs.readdirSync(O.G))if(/^\d/.test(x)&&x!==m.surum&&path.join(O.G,x)!==O.dizin)fs.rmSync(path.join(O.G,x),{recursive:true,force:true});
    return gunc={durum:'hazir',surum:m.surum,notlar:m.notlar}}catch(e){return gunc={durum:'hata',mesaj:String(e?.message||e)}}finally{try{win?.webContents.send('guncelleme',gunc)}catch{}}}
ipcMain.handle('guncelle',guvenli(guncelle));ipcMain.handle('yeniden',guvenli(()=>{app.relaunch();app.quit()}));
let isci=null,bek=new Map(),sn=0;
// Doğal ses (isteğe bağlı, ekran kartında). Kullanılamadığında aynı cinsten hafif ses çalar.
const test=!app.isPackaged&&process.env.SORU_DOGAL?JSON.parse(process.env.SORU_DOGAL):null;
const dogal=require('./dogal.js')({net,kok:app.getPath('userData'),acikMi:()=>ayar.dogal,modAl:m=>{if(m){ayar.dogalMod=m;yaz()}return ayar.dogalMod},hizlar:()=>ayar.dogalHiz||{},hizYaz:(m,h)=>{ayar.dogalHiz={...ayar.dogalHiz,[m]:h};yaz()},bildir:()=>win?.webContents.send('guncelleme',gunc),yerAc,uygKok:O.kok,guvenliYer:path.dirname(YENI),test});app.on('before-quit',()=>dogal.kapat());
ipcMain.handle('dogal',guvenli(async(e,i)=>{if(i==='yuksek'||i==='hafif'){if(ayar.dogalMod!==i&&!['iniyor','denetleniyor','hazirlaniyor'].includes(dogal.durum().durum)){ayar.dogalMod=i;yaz();dogal.modDegis()}return dogal.durum()}if(i==='ac'||i==='kapat'||i==='indir'){ayar.dogal=i!=='kapat';yaz();if(i==='kapat')dogal.kapat()}if(i==='ac')await dogal.islem('yeniden');if(['indir','dur','sil'].includes(i))await dogal.islem(i);return dogal.durum()}));
const HAFIF={dogal1:'kadin1',dogal2:'kadin5',dogal3:'erkek1',dogal4:'erkek2'};
const sesUret=async(metin,ses,dil,gecerli=()=>true)=>{if(HAFIF[ses]){const w=await dogal.ses(String(metin).slice(0,2000),ses,dil==='en'?'en':undefined,gecerli);if(!gecerli())throw{code:'cancelled'};if(w)return w;ses=HAFIF[ses]}return hafifSes(metin,ses,dil)};
const hafifSes=(metin,ses,dil)=>new Promise((ok,red)=>{if(!/^[a-z]+\d?$/.test(String(ses)))return red({code:'ses'});
  if(!isci){isci=new Worker(path.join(__dirname,'ses.js'),{workerData:{sesler:SESLER,kok:O.kok,yeni:YENI}});const dus=h=>{for(const b of bek.values())b.red({code:'ses',message:String(h)});bek.clear();isci=null};isci.on('error',dus);isci.on('exit',dus);isci.on('message',m=>{const b=bek.get(m.id);bek.delete(m.id);if('yeni'in m)sesHata=m.yeniHata||'';if(b)m.hata?b.red({code:'ses',message:m.hata}):b.ok(m.veri)})}
  const id=++sn;bek.set(id,{ok,red});isci.postMessage({id,metin:String(metin).slice(0,2000),ses,dil:dil==='en'?'en':undefined})});
// Sayfa başka bir şey çalmaya geçince sırada bekleyen eski cümleler atlanır.
let sesTur=0;ipcMain.handle('sesIptal',guvenli(()=>{sesTur++}));ipcMain.handle('ses',guvenli((e,m,s,d)=>{const t=sesTur;return sesUret(m,s,d,()=>t===sesTur)}));
// --- yeni doğal sesler: bir kez indirilir (129 MB), özeti doğrulanır ---
const SES_ADR=(!app.isPackaged&&process.env.SORU_SES)||'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2',SES_OZET='82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427';
async function sesIndir(){if(['iniyor','aciliyor','hazir'].includes(sesD.durum))return sesD;const a=YENI+'.indir';fs.mkdirSync(path.dirname(a),{recursive:true});sesD={durum:'iniyor',oran:0};const bildir=()=>{try{win?.webContents.send('guncelleme',gunc)}catch{}};
  try{const r=await net.fetch(SES_ADR);if(!r.ok)throw Error('http '+r.status);const top=+r.headers.get('content-length')||128774318,h=crypto.createHash('sha256'),f=fs.createWriteStream(a);let n=0,son=0;
    const yazHata=new Promise((_,red)=>f.on('error',red));yazHata.catch(()=>{});
    for await(const p of r.body){const b=Buffer.from(p);h.update(b);n+=b.length;if(!f.write(b))await Promise.race([new Promise(ok=>f.once('drain',ok)),yazHata]);if(Date.now()-son>700){son=Date.now();sesD.oran=n/top;bildir()}}
    await Promise.race([new Promise(ok=>f.end(ok)),yazHata]);if(h.digest('hex')!==SES_OZET)throw Error('ozet');sesD={durum:'aciliyor'};bildir();
    await new Promise((ok,red)=>{const w=new Worker(path.join(__dirname,'cozucu.js'),{workerData:{arsiv:a,hedef:YENI}});w.on('message',m=>m.hata?red(Error(m.hata)):ok());w.on('error',red)});sesD={durum:'hazir'}
  }catch(e){sesD={durum:'hata',mesaj:String(e?.message||e)}}finally{fs.rmSync(a,{force:true});bildir()}return sesD}
ipcMain.handle('sesIndir',guvenli(sesIndir));
// --- telefondan kullanım: aynı Wi-Fi ağındaki cihazlara, gizli kodlu adresten ---
let sunucu=null,telHata='';const PORT=8765,SAYFA=path.join(__dirname,'sayfa'),TUR={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const ozel=a=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
const adresler=()=>Object.entries(os.networkInterfaces()).flatMap(([ad,l])=>l.filter(x=>x.family==='IPv4'&&!x.internal&&ozel(x.address)).map(x=>({ip:x.address,sanal:/vethernet|docker|vmware|vmnet|virtualbox|wsl|bridge|utun|tap|^br-|^veth/i.test(ad)}))).sort((a,b)=>a.sanal-b.sanal||b.ip.startsWith('192')-a.ip.startsWith('192')).map(x=>`http://${x.ip}:${PORT}/${ayar.kod}/`);
const govde=(q,enCok)=>new Promise((ok,red)=>{let n=0;const p=[];q.on('data',d=>{n+=d.length;if(n>enCok*6)return q.destroy();if(n>enCok)p.length=0;else p.push(d)});q.on('close',()=>red({code:'cancelled'}));q.on('end',()=>{if(n>enCok)return red({code:'image_rejected'});try{ok(JSON.parse(Buffer.concat(p).toString()||'{}'))}catch{red({code:'invalid_request'})}});q.on('error',red)});
let aktif=0;
async function istek(q,r){
  const yol=decodeURIComponent(new URL(q.url,'http://x').pathname).split('/');const k=Buffer.from(yol[1]||''),g=Buffer.from(ayar.kod);
  const ic=(q.socket.remoteAddress||'').replace('::ffff:','');r.setHeader('X-Content-Type-Options','nosniff');r.setHeader('Referrer-Policy','no-referrer');r.setHeader('Cache-Control','no-store');
  if(!(ozel(ic)||ic==='127.0.0.1')||!g.length||k.length!==g.length||!crypto.timingSafeEqual(k,g)){r.writeHead(404);return r.end()}
  if(yol.length===2){r.writeHead(302,{Location:'/'+ayar.kod+'/'});return r.end()}
  const ne=yol.slice(2).join('/');
  if(q.method==='POST'&&ne.startsWith('api/')){
    if(!/^application\/json/.test(q.headers['content-type']||'')){r.writeHead(415);return r.end()}
    const is=ne.slice(4);
    if(is==='durum'){const d=await durum();r.setHeader('Content-Type','application/json');return r.end(JSON.stringify({uzak:true,saglayici:d.saglayici,model:d.model,anahtarVar:d.anahtarVar,ollama:d.ollama,modelVar:d.modelVar,sesD:d.sesD,sesHata:d.sesHata,dogal:{durum:d.dogal.durum,acik:d.dogal.acik,hiz:d.dogal.hiz,uyari:d.dogal.uyari}}))}
    if(is==='ses'){try{let acik=true;r.on('close',()=>acik=false);const b=await govde(q,2e4),v=await sesUret(b.metin,b.ses,b.dil,()=>acik);r.setHeader('Content-Type','audio/wav');return r.end(Buffer.from(v))}catch(e){r.writeHead(500,{'Content-Type':'application/json'});return r.end(JSON.stringify(hataYap(e)))}}
    if(is==='sor'){r.setHeader('Content-Type','application/x-ndjson');const c=new AbortController();r.on('close',()=>c.abort());const uyku=powerSaveBlocker.start('prevent-app-suspension');const say=++aktif;const nabiz=setInterval(()=>r.write('{}\n'),10000);
      try{if(say>2)throw{code:'rate_limited'};const b=await govde(q,2e7);const s=await sorCalis(t=>r.write(JSON.stringify({t})+'\n'),c.signal,{kisa:b.kisa==='az'?'az':!!b.kisa,zor:!!b.zor,metin:String(b.metin||'').slice(0,60000),resimler:(b.resimler||[]).slice(0,5).map(x=>Buffer.from(String(x),'base64'))});r.write(JSON.stringify({son:s})+'\n')}catch(e){r.write(JSON.stringify({son:hataYap(e)})+'\n')}finally{aktif--;clearInterval(nabiz);powerSaveBlocker.stop(uyku);r.end()}return}
  }
  const d=path.join(SAYFA,ne||'index.html');if(q.method!=='GET'||!d.startsWith(SAYFA+path.sep)||!TUR[path.extname(d)]){r.writeHead(404);return r.end()}
  fs.readFile(d,(e,v)=>{if(e){r.writeHead(404);return r.end()}r.setHeader('Content-Type',TUR[path.extname(d)]);r.end(v)})}
async function sunucuAyarla(){telHata='';if(sunucu&&!ayar.telefon){sunucu.closeAllConnections();sunucu.close();sunucu=null}
  if(ayar.telefon&&!sunucu){if(!ayar.kod)ayar.kod=crypto.randomBytes(12).toString('hex');await new Promise(ok=>{const s=http.createServer((q,r)=>istek(q,r).catch(()=>{try{r.writeHead(400)}catch{}r.end()}));s.once('error',e=>{telHata=e.code||'ag';ok()});s.listen(PORT,'0.0.0.0',()=>{sunucu=s;s.on('error',()=>{});ok()})})}}
function pencereAc(){win=new BrowserWindow({width:1280,height:860,minWidth:380,minHeight:560,title:'Soru Anlatıcı',autoHideMenuBar:true,backgroundColor:'#1f3fc4',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,autoplayPolicy:'no-user-gesture-required',backgroundThrottling:false}});
  win.webContents.once('did-finish-load',()=>setTimeout(()=>O.tamam(),5000));win.loadFile(path.join(__dirname,'sayfa','index.html'));win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault())}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{try{ayar={...ayar,...JSON.parse(fs.readFileSync(dosya(),'utf8'))}}catch{}
  if(ayar.zorModel==='qwen3-vl:30b-thinking'){ayar.zorModel='qwen3-vl:30b-a3b-thinking';yaz()}
  session.defaultSession.setPermissionRequestHandler((w,p,cb)=>cb(p==='fullscreen'));sunucuAyarla();pencereAc();setTimeout(()=>dogal.baslat(),6000);setTimeout(guncelle,4000);setTimeout(sesIndir,2500);setInterval(guncelle,6*36e5);app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)pencereAc()})});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
};
