// "Doğal ses": VoxCPM2'yi ekran kartında ayrı bir programla çalıştırır. İsteğe bağlıdır; kapalıyken hiçbir şey indirmez.
// Sorun çıkarsa (kart yok, bellek dolu, yavaş) null döner ve calis.js hafif sesi kullanır.
const os=require('os'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process'),{Worker}=require('worker_threads');
const {dogalMetin}=require('./okunus.js');
const HF='https://huggingface.co/';
const D_={
  exe:{ad:'dogal-2.exe',adr:'https://raw.githubusercontent.com/yusufarsal40/soru-anlat/main/motor/dogal-win-x64-2.exe.bz2',boy:10265370,oz:'102b38c45860a743ab40e0379819010eef0b004141dcfe265be23d084aa25989',bz:true},
  temiz:{ad:'dpdfnet2_48khz_hr.onnx',adr:'https://raw.githubusercontent.com/yusufarsal40/soru-anlat/main/motor/dpdfnet2_48khz_hr.onnx',boy:10596848,oz:'0b399f8a58dc4d70d8cd97541f5c39869406145193b957d00a03b66070944928'},
  q8:{ad:'VoxCPM2-BaseLM-Q8_0.gguf',adr:HF+'DennisHuang648/VoxCPM2-GGUF/resolve/169f64d8b98bbaab1761e4ca3a83e6af653456cc/VoxCPM2-BaseLM-Q8_0.gguf',boy:1727309920,oz:'0113177abd11303503bf0b705e1613ec5f0a8508cc74a7dfd0f99312b962a962'},
  f16:{ad:'VoxCPM2-Acoustic-F16.gguf',adr:HF+'DennisHuang648/VoxCPM2-GGUF/resolve/169f64d8b98bbaab1761e4ca3a83e6af653456cc/VoxCPM2-Acoustic-F16.gguf',boy:1825096352,oz:'5bde898488ad635ff55d24da53543768fa33d5e5cdc538ce190e5ef831038e85'},
  q4:{ad:'VoxCPM2-BaseLM-Q4_K-protected.gguf',adr:HF+'coolthor/VoxCPM2-Q4_K_M-GGUF/resolve/81cf28c7f44484c5774008bac2d38e5d5f95d3c0/VoxCPM2-BaseLM-Q4_K-protected.gguf',boy:1049683680,oz:'86b880fc4999f2d80b3dcfb7d46e0c6c53df1d4bd23e30cc491ae2631de91fcb'}};
const KUCUK='Acoustic-Q8.gguf'; // f16 dosyasından bu bilgisayarda üretilir, ayrıca inmez
// 6/3'ten azı denendi: cümleler bozuluyor, inilmemeli.
// yer: ekran kartında gereken boş bellek (MB), kart: gereken toplam. adim: ses adımı / CFG adımı, yavasAdim: kart yetişemezse.
const MOD={
  yuksek:{lm:'q8',ses:D_.f16.ad,yer:4600,kart:7500,adim:'10',yavasAdim:'6/3',uzun:170},
  hafif:{lm:'q4',ses:KUCUK,yer:3000,kart:3500,adim:'6/3',yavasAdim:'6/3',uzun:110}};
module.exports=({net,kok,acikMi,modAl,hizlar,hizYaz,bildir,yerAc,uygKok,guvenliYer,test})=>{
  const D=path.join(kok,'dogal'),y=f=>path.join(D,f),uygun=process.platform==='win32'&&process.arch==='x64'||!!test,komut=test?.komut||[y(D_.exe.ad)],EK=test?.ek||[],mod=()=>modAl()==='hafif'?'hafif':'yuksek',M=()=>MOD[mod()],var_=f=>fs.existsSync(y(f));
  const CPU=os.cpus().length,RAM=os.totalmem()/2**30,modelVar=(m=mod())=>test?.hazir||var_(D_[MOD[m].lm].ad)&&var_(MOD[m].ses),tamam=()=>modelVar()&&(test?.hazir||var_(D_.exe.ad)&&var_(D_.temiz.ad));
  // Seçili mod için inecek dosyalar
  const eksik=(m=mod())=>[D_.exe,D_.temiz,D_[MOD[m].lm],...(m==='hafif'&&var_(KUCUK)?[]:[D_.f16])].filter(f=>!var_(f.ad)),boyu=m=>eksik(m).reduce((a,f)=>a+f.boy,0);
  let d={durum:!uygun?'desteklenmiyor':tamam()?'hazir':'yok'},kes=null,TOP=0,kartB=null;
  const de=x=>{d=x;try{bildir()}catch{}return d};
  // --- indirme: yarıda kalırsa kaldığı yerden sürer, özeti tutmazsa silinir ---
  async function al(f,once,c){const h=y(f.ad);if(fs.existsSync(h))return;const g=h+'.indir';let n=0;try{n=fs.statSync(g).size}catch{}if(n>f.boy){fs.rmSync(g);n=0}
    if(n<f.boy){const r=await net.fetch(f.adr,{signal:c.signal,headers:n?{Range:`bytes=${n}-`}:{}});if(!r.ok)throw Error('http '+r.status);if(n&&r.status!==206)n=0;const a=fs.createWriteStream(g,{flags:n?'a':'w'}),hata=new Promise((_,red)=>a.on('error',red));hata.catch(()=>{});let son=0;
      try{for await(const p of r.body){const b=Buffer.from(p);n+=b.length;if(n>f.boy)throw Error('boyut');if(!a.write(b))await Promise.race([new Promise(ok=>a.once('drain',ok)),hata]);if(Date.now()-son>700){son=Date.now();de({durum:'iniyor',oran:(once+n)/TOP})}}}finally{await Promise.race([new Promise(ok=>a.end(ok)),hata]).catch(()=>{})}}
    de({durum:'denetleniyor'});const oz=crypto.createHash('sha256');for await(const b of fs.createReadStream(g,{highWaterMark:4<<20}))oz.update(b);if(oz.digest('hex')!==f.oz){fs.rmSync(g,{force:true});throw Error('ozet')}
    if(!f.bz)return fs.renameSync(g,h);await new Promise((ok,red)=>{const w=new Worker("const{workerData:w,parentPort:p}=require('worker_threads'),fs=require('fs');fs.writeFileSync(w.h+'.yeni',require(w.b).decode(fs.readFileSync(w.g)));fs.renameSync(w.h+'.yeni',w.h);p.postMessage(1)",{eval:true,workerData:{g,h,b:path.join(__dirname,'bz2.js')}});w.on('message',ok);w.on('error',red)});fs.rmSync(g,{force:true})}
  const kartBak=()=>new Promise(ok=>{let s='';const p=spawn(komut[0],[...komut.slice(1),'--bak','x'],{windowsHide:true,stdio:['ignore','pipe','ignore']}),z=setTimeout(()=>p.kill(),20000);p.stdout.on('data',b=>s+=b);p.on('error',()=>{});p.on('close',()=>{clearTimeout(z);const m=s.match(/^KART (\d+) (\d+) (.+)$/m);ok(m?{bos:+m[1],top:+m[2],ad:m[3].trim()}:null)})});
  // Ekran kartı yetmezse hafif mod işlemcide çalışır; bunun için güçlü işlemci ve RAM gerekir.
  const islemciUygun=CPU>=8&&RAM>=14,uygunMu=k=>({yuksek:!!k&&k.top>=MOD.yuksek.kart,hafif:!!k&&k.top>=MOD.hafif.kart||islemciUygun});
  const uretKucuk=()=>new Promise((ok,red)=>{const g=y(KUCUK+'.yeni');let s='';const p=spawn(komut[0],[...komut.slice(1),'--kucult',y(D_.f16.ad),g,'q8','q8'],{windowsHide:true,stdio:['ignore','pipe','ignore']}),z=setTimeout(()=>p.kill(),6e5);p.stdout.on('data',b=>s+=b);p.on('error',red);p.on('close',()=>{clearTimeout(z);if(!/^TAMAM/m.test(s)){fs.rmSync(g,{force:true});return red(Error('kucult'))}try{fs.renameSync(g,y(KUCUK));ok()}catch(e){red(e)}})});
  async function indir(){if(!uygun||['iniyor','denetleniyor'].includes(d.durum)||tamam())return de({durum:tamam()?'hazir':d.durum});const c=kes=new AbortController();TOP=boyu();de({durum:'iniyor',oran:0});try{fs.mkdirSync(D,{recursive:true});let o=0;if(!var_(D_.exe.ad)){await al(D_.exe,0,c);o=D_.exe.boy}for(const e of['dogal-1.exe','tamam'])fs.rmSync(y(e),{force:true});const k=kartB=await kartBak();let secilen=mod(),not='';const uy=uygunMu(k);if(!uy[secilen]){if(secilen==='yuksek'&&uy.hafif){secilen='hafif';not='inis';modAl('hafif');TOP=boyu()+o}else{if(!modelVar('hafif')&&!modelVar('yuksek'))try{fs.rmSync(D,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{}return de({durum:'kart_zayif',kart:k?.ad||'',top:k?.top||0})}}
      const L=eksik(secilen),uretim=secilen==='hafif'&&!var_(KUCUK)?11e8:0;try{const s=fs.statfsSync(D),kalan=L.reduce((a,f)=>{let v=0;try{v=fs.statSync(y(f.ad+'.indir')).size}catch{}return a+f.boy-v},0);if(s.bavail*s.bsize<kalan+uretim+5e8)return de({durum:'disk'})}catch{}
      for(const f of L){await al(f,o,c);o+=f.boy}
      if(secilen==='hafif'&&!var_(KUCUK)){de({durum:'hazirlaniyor'});await uretKucuk();if(!var_(D_.q8.ad))fs.rmSync(y(D_.f16.ad),{force:true})}
      return de({durum:'hazir',kart:k?.ad,not})}catch(e){return de(c.signal.aborted?{durum:'yok',yarim:true}:{durum:'hata',mesaj:String(e?.message||e).slice(0,80)})}finally{kes=null}}
  // --- motor ---
  let m=null,bekle=0,kuyruk=Promise.resolve(),bos=null,no=0,olcu=[],adim='',uyari='',dar=false,acikMod='';const ONB=path.join(kok,'dogal-ses');
  const uyar=u=>{if(u!==uyari){uyari=u;try{bildir()}catch{}}};
  function kapat(){clearTimeout(bos);const x=m;m=null;if(x){x.bilerek=true;try{x.p.kill()}catch{}x.dus('bilerek')}}
  // Hafif mod kartta yer bulamazsa değil, kart yoksa ya da çok küçükse işlemciye geçer.
  async function ac(){if(m)return m.hazir;acikMod=mod();adim=M().adim;let cpu=false;if(acikMod==='hafif'){kartB??=await kartBak();cpu=!kartB||kartB.top<MOD.hafif.kart}d.cpu=cpu;const o={is:new Map(),tampon:[],n:0,ses:null};m=o;const p=o.p=spawn(komut[0],[...komut.slice(1),y(D_[M().lm].ad),y(M().ses),...(cpu?['--cpu']:['--en-az',String(M().yer)]),...EK],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    let ok,red;o.hazir=new Promise((a,b)=>{ok=a;red=b});o.hazir.catch(()=>{});const z=setTimeout(()=>{o.dus('gec');try{p.kill()}catch{}},90000);
    o.dus=h=>{clearTimeout(z);red(Error(h));for(const i of o.is.values())i.red(Error(h));o.is.clear();if(m===o)m=null};p.on('error',()=>o.dus('acilmadi'));p.on('close',()=>o.dus('kapandi'));p.stdin.on('error',()=>{});
    const satir=s=>{const[t,...a]=s.split(' ');if(t==='HAZIR'){clearTimeout(z);d.kart=a.join(' ');ok()}else if(t==='YOK')o.dus(['bellek','model'].includes(a[0])?a[0]:'kart');else if(t==='SES')o.ses={id:a[0],hz:+a[1],kalan:+a[2],p:[]};else if(t==='HATA'){o.is.get(a[0])?.red(Error(a.slice(1).join(' ')));o.is.delete(a[0])}};
    let k=Buffer.alloc(0);p.stdout.on('data',b=>{while(b.length){if(o.ses){const x=b.subarray(0,o.ses.kalan);o.ses.p.push(x);o.ses.kalan-=x.length;b=b.subarray(x.length);if(!o.ses.kalan){const s=o.ses;o.ses=null;o.is.get(s.id)?.ok({hz:s.hz,v:Buffer.concat(s.p)});o.is.delete(s.id)}}else{const i=b.indexOf(10);if(i<0){k=Buffer.concat([k,b]);break}const s=Buffer.concat([k,b.subarray(0,i)]).toString('utf8').trim();k=Buffer.alloc(0);b=b.subarray(i+1);satir(s)}}});return o.hazir}
  const is=(ref,tohum,metin)=>new Promise((ok,red)=>{const o=m;if(!o)return red(Error('kapandi'));const id='s'+(++no),z=setTimeout(()=>{red(Error('gec'));kapat()},120000);o.is.set(id,{ok:x=>{clearTimeout(z);ok(x)},red:x=>{clearTimeout(z);red(x)}});o.p.stdin.write([id,ref,tohum,adim,metin.replace(/[\t\r\n]+/g,' ')].join('\t')+'\n')});
  // Baştaki/sondaki sessizliği kısaltır, parçaları birleştirir.
  function birlestir(P){const hz=P[0].hz,L=[];let n=0;for(const{v,son}of P){const s=new Int16Array(v.buffer.slice(v.byteOffset,v.byteOffset+v.length-v.length%2));let a=0,b=s.length;while(a<b&&Math.abs(s[a])<300)a++;while(b>a&&Math.abs(s[b-1])<300)b--;a=Math.max(0,a-hz*.02|0);b=Math.min(s.length,b+(hz*.06|0));const c=Buffer.from(s.buffer,a*2,(b-a)*2),z=Buffer.alloc((hz*son|0)*2);L.push(c,z);n+=c.length+z.length}
    const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+n,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(hz,24);h.writeUInt32LE(hz*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(n,40);return Buffer.concat([h,...L])}
  // Motoru açar ve ısıtır. Kart doluysa yapay zekâ modelinden yer ister, bir kez daha dener.
  async function hazirla(ses){if(m)return m.hazir;try{await ac()}catch(e){if(e.message==='kart'&&mod()==='hafif'&&islemciUygun&&kartB){kartB=null;await ac()}else{if(e.message!=='bellek')throw e;dar=true;if(!await yerAc?.())throw e;await ac()}}const O=path.join(__dirname,'dogal',ses+'.wav');await is(O,11,'Merhaba.');if(!hizlar()[acikMod]){const t0=Date.now(),r=await is(O,11,'Hazırım, birlikte çalışmaya başlayabiliriz.');hizKoy((Date.now()-t0)/1000/(r.v.length/2/r.hz))}olcu=[];bosKur()}
  const hizKoy=o=>{const h=Math.round(10/o)/10,e=hizlar()[acikMod];if(!e||Math.abs(h-e)/e>.15){hizYaz(acikMod,h);try{bildir()}catch{}}};
  const bosKur=()=>{clearTimeout(bos);bos=setTimeout(kapat,4*60000);bos.unref?.()};
  const sirala=f=>{const s=kuyruk.then(()=>Date.now()<bekle?null:f()).catch(e=>{const n=e.message;if(n==='bilerek')return null;if(n==='bellek'||n==='model'||n==='kart'){bekle=Date.now()+(n==='bellek'?45000:36e5);uyar(n)}else{if(Date.now()>bekle)bekle=Date.now()+20000;uyar('hata')}return null});kuyruk=s;return s};
  // --- gürültü giderme: olmazsa ham ses çalar. Kütüphane Windows'ta Türkçe harfli yolu açamadığı için model gerekirse güvenli klasöre kopyalanır. ---
  let tw=null,tn=0,tKotu=false;const tb=new Map();
  function temizle(v,hz){return new Promise(ok=>{if(tKotu)return ok(v);try{if(!tw){let f=test?.temiz||y(D_.temiz.ad);if(!fs.existsSync(f))return ok(v);if(process.platform==='win32'&&/[^\x20-\x7e]/.test(f)){const g=path.join(guvenliYer,D_.temiz.ad);if(!fs.existsSync(g)||fs.statSync(g).size!==D_.temiz.boy){fs.mkdirSync(guvenliYer,{recursive:true});fs.copyFileSync(f,g)}f=g}
      const w=tw=new Worker(path.join(__dirname,'temiz.js'),{workerData:{kok:uygKok,model:f}});const dus=()=>{if(tw===w)tw=null;tKotu=true;for(const b of tb.values())b(null);tb.clear()};w.on('error',dus);w.on('exit',dus);w.on('message',m=>{const b=tb.get(m.id);tb.delete(m.id);b?.(m.hata?null:Buffer.from(m.v))});w.unref()}
      const id=++tn,z=setTimeout(()=>{tb.delete(id);ok(v)},30000);tb.set(id,r=>{clearTimeout(z);ok(r||v)});tw.postMessage({id,v,hz})}catch{tKotu=true;ok(v)}})}
  async function uret(metin,ses,dil,gecerli=()=>true){const T=dogalMetin(metin,dil,M().uzun);if(!T.length)return null;const a=path.join(ONB,crypto.createHash('sha1').update(['2',mod(),ses,dil,metin].join('|')).digest('hex')+'.wav');try{const v=fs.readFileSync(a);fs.utimes(a,new Date(),new Date(),()=>{});return v}catch{}if(!gecerli())throw Error('bilerek');
    await hazirla(ses);clearTimeout(bos);const P=[];
    for(const t of T){let t0=Date.now(),r=await is(path.join(__dirname,'dogal',ses+'.wav'),11,t.metin),sn=r.v.length/2/r.hz;const hizi=t.metin.length/sn;
      // Çok kısa ya da çok uzun çıktıysa kelime atlamış ya da takılmıştır: bir kez başka tohumla dener.
      if(t.metin.length>24&&(hizi>27||hizi<7)){t0=Date.now();r=await is(path.join(__dirname,'dogal',ses+'.wav'),12,t.metin);sn=r.v.length/2/r.hz}
      if(sn<.15)throw Error('bos');P.push({...r,son:t.son});olcu.push((Date.now()-t0)/1000/sn);if(olcu.length>6)olcu.shift()}
    bosKur();const o=olcu.reduce((x,v)=>x+v,0)/olcu.length;if(olcu.length>2)hizKoy(o);uyar('');
    // Konuşmadan yavaş üretiyorsa önce ayrıntıyı azaltır, yetmezse on dakika hafif sese döner.
    if(olcu.length>=3&&o>.9&&!test?.yavasOlur){if(adim!==M().yavasAdim){adim=M().yavasAdim;olcu=[]}else if(o<2.4){}else{bekle=Date.now()+6e5;kapat();uyar('yavas')}}
    return{P,a}}
  // Temizleme sıranın dışında yapılır: o sırada kart sonraki cümleye başlar.
  const bitir=async r=>{if(!r||!r.P)return r;const P=await Promise.all(r.P.map(async p=>({...p,v:await temizle(p.v,p.hz)}))),w=birlestir(P);sakla(r.a,w);return w};
  // Üretilen cümleler diskte kalır: ders yeniden dinlenirse kart hiç çalışmaz. En yeni 400 cümle tutulur.
  function sakla(a,w){try{fs.mkdirSync(ONB,{recursive:true});fs.writeFileSync(a,w);if(Math.random()<.1){const L=fs.readdirSync(ONB).map(f=>{const p=path.join(ONB,f);return[p,fs.statSync(p).mtimeMs]}).sort((x,z)=>z[1]-x[1]);for(const[p]of L.slice(400))fs.rmSync(p,{force:true})}}catch{}}
  return{durum:()=>({...d,durum:['hazir','yok'].includes(d.durum)?(tamam()?'hazir':'yok'):d.durum,acik:!!acikMi(),uyari,calisiyor:!!m,boy:TOP,mod:mod(),hiz:hizlar()[mod()],inecek:{yuksek:boyu('yuksek'),hafif:boyu('hafif')}}),kapat,
    // Motor yenilendiğinde yalnızca küçük dosya kendiliğinden iner.
    baslat(){if(uygun&&!test&&acikMi()&&modelVar()&&!tamam())indir()},
    modDegis(){kapat();bekle=0;uyar('');d={durum:tamam()?'hazir':'yok'}},
    hazir:()=>tamam()&&!!acikMi(),
    onYukle(){if(tamam()&&acikMi()&&!m)sirala(()=>hazirla('dogal1'))},
    // Kartta ikisine birden yer yoksa yapay zekâ çalışmadan önce ses modeli çekilir.
    yerVer(){if(dar)kapat()},
    // null: doğal ses şu an kullanılamıyor, çağıran hafif sese geçsin.
    ses:(metin,ses,dil,gecerli)=>{if(!tamam()||['iniyor','denetleniyor','hazirlaniyor'].includes(d.durum)||!acikMi()||Date.now()<bekle)return Promise.resolve(null);return sirala(()=>uret(metin,ses,dil,gecerli)).then(bitir)},
    async islem(i){if(i==='indir'){indir();return d}if(i==='dur')kes?.abort();if(i==='sil'){kes?.abort();kapat();await new Promise(r=>setTimeout(r,400));for(const x of[D,ONB])fs.rmSync(x,{recursive:true,force:true,maxRetries:5,retryDelay:300});de({durum:'yok'})}if(i==='yeniden'){bekle=0;uyar('')}return d}}};
