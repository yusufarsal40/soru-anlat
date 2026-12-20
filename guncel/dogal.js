// "Doğal ses": VoxCPM2'yi ekran kartında ayrı bir programla çalıştırır. İsteğe bağlıdır; kapalıyken hiçbir şey indirmez.
// Sorun çıkarsa (kart yok, bellek dolu, yavaş) null döner ve calis.js hafif sesi kullanır.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process'),{Worker}=require('worker_threads');
const {dogalMetin}=require('./okunus.js');
const HF='https://huggingface.co/DennisHuang648/VoxCPM2-GGUF/resolve/169f64d8b98bbaab1761e4ca3a83e6af653456cc/';
const DOSYA=[
  {ad:'dogal-1.exe',adr:'https://raw.githubusercontent.com/yusufarsal40/soru-anlat/main/motor/dogal-win-x64-1.exe.bz2',boy:10265487,oz:'479cffb57cac35fd6fec86028209a52534045539fd555467dc6842229f468ea4',bz:true},
  {ad:'VoxCPM2-BaseLM-Q8_0.gguf',boy:1727309920,oz:'0113177abd11303503bf0b705e1613ec5f0a8508cc74a7dfd0f99312b962a962'},
  {ad:'VoxCPM2-Acoustic-F16.gguf',boy:1825096352,oz:'5bde898488ad635ff55d24da53543768fa33d5e5cdc538ce190e5ef831038e85'}];
const BELLEK=5500; // MB: modelin ekran kartında istediği boş yer (pay dahil)
module.exports=({net,kok,acikMi,bildir,yerAc,test})=>{
  const D=path.join(kok,'dogal'),y=f=>path.join(D,f),uygun=process.platform==='win32'&&process.arch==='x64'||!!test,komut=test?.komut||[y('dogal-1.exe')],EK=test?.ek||[],TOP=DOSYA.reduce((a,x)=>a+x.boy,0);
  const tamam=()=>test?.hazir||fs.existsSync(y('tamam'));let d={durum:!uygun?'desteklenmiyor':tamam()?'hazir':'yok'},kes=null;
  const de=x=>{d=x;try{bildir()}catch{}return d};
  // --- indirme: yarıda kalırsa kaldığı yerden sürer, özeti tutmazsa silinir ---
  async function al(f,once,c){const h=y(f.ad);if(fs.existsSync(h))return;const g=h+'.indir';let n=0;try{n=fs.statSync(g).size}catch{}if(n>f.boy){fs.rmSync(g);n=0}
    if(n<f.boy){const r=await net.fetch(f.adr||HF+f.ad,{signal:c.signal,headers:n?{Range:`bytes=${n}-`}:{}});if(!r.ok)throw Error('http '+r.status);if(n&&r.status!==206)n=0;const a=fs.createWriteStream(g,{flags:n?'a':'w'}),hata=new Promise((_,red)=>a.on('error',red));hata.catch(()=>{});let son=0;
      try{for await(const p of r.body){const b=Buffer.from(p);n+=b.length;if(n>f.boy)throw Error('boyut');if(!a.write(b))await Promise.race([new Promise(ok=>a.once('drain',ok)),hata]);if(Date.now()-son>700){son=Date.now();de({durum:'iniyor',oran:(once+n)/TOP})}}}finally{await Promise.race([new Promise(ok=>a.end(ok)),hata]).catch(()=>{})}}
    de({durum:'denetleniyor'});const oz=crypto.createHash('sha256');for await(const b of fs.createReadStream(g,{highWaterMark:4<<20}))oz.update(b);if(oz.digest('hex')!==f.oz){fs.rmSync(g,{force:true});throw Error('ozet')}
    if(!f.bz)return fs.renameSync(g,h);await new Promise((ok,red)=>{const w=new Worker("const{workerData:w,parentPort:p}=require('worker_threads'),fs=require('fs');fs.writeFileSync(w.h+'.yeni',require(w.b).decode(fs.readFileSync(w.g)));fs.renameSync(w.h+'.yeni',w.h);p.postMessage(1)",{eval:true,workerData:{g,h,b:path.join(__dirname,'bz2.js')}});w.on('message',ok);w.on('error',red)});fs.rmSync(g,{force:true})}
  const kartBak=()=>new Promise(ok=>{let s='';const p=spawn(komut[0],[...komut.slice(1),'--bak','x'],{windowsHide:true,stdio:['ignore','pipe','ignore']}),z=setTimeout(()=>p.kill(),20000);p.stdout.on('data',b=>s+=b);p.on('error',()=>{});p.on('close',()=>{clearTimeout(z);const m=s.match(/^KART (\d+) (\d+) (.+)$/m);ok(m?{bos:+m[1],top:+m[2],ad:m[3].trim()}:null)})});
  async function indir(){if(!uygun||['iniyor','denetleniyor','hazir'].includes(d.durum))return d;const c=kes=new AbortController();de({durum:'iniyor',oran:0});try{fs.mkdirSync(D,{recursive:true});await al(DOSYA[0],0,c);const k=await kartBak();if(!k||k.top<7500){try{fs.rmSync(D,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{}return de(k?{durum:'kart_zayif',kart:k.ad,top:k.top}:{durum:'kart_yok'})}
      try{const s=fs.statfsSync(D),kalan=DOSYA.slice(1).reduce((a,f)=>{let v=0;for(const x of[f.ad,f.ad+'.indir'])try{v=Math.max(v,fs.statSync(y(x)).size)}catch{}return a+f.boy-v},0);if(s.bavail*s.bsize<kalan+5e8)return de({durum:'disk'})}catch{}
      let o=DOSYA[0].boy;for(const f of DOSYA.slice(1)){await al(f,o,c);o+=f.boy}fs.writeFileSync(y('tamam'),'1');return de({durum:'hazir',kart:k.ad})}catch(e){return de(c.signal.aborted?{durum:'yok',yarim:true}:{durum:'hata',mesaj:String(e?.message||e).slice(0,80)})}finally{kes=null}}
  // --- motor ---
  let m=null,bekle=0,kuyruk=Promise.resolve(),bos=null,no=0,olcu=[],adim=10,uyari='',dar=false;const onbellek=new Map();
  const uyar=u=>{if(u!==uyari){uyari=u;try{bildir()}catch{}}};
  function kapat(){clearTimeout(bos);const x=m;m=null;if(x){x.bilerek=true;try{x.p.kill()}catch{}x.dus('bilerek')}}
  function ac(){if(m)return m.hazir;const o={is:new Map(),tampon:[],n:0,ses:null};m=o;const p=o.p=spawn(komut[0],[...komut.slice(1),y(DOSYA[1].ad),y(DOSYA[2].ad),'--en-az',String(BELLEK),...EK],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    let ok,red;o.hazir=new Promise((a,b)=>{ok=a;red=b});o.hazir.catch(()=>{});const z=setTimeout(()=>{o.dus('gec');try{p.kill()}catch{}},90000);
    o.dus=h=>{clearTimeout(z);red(Error(h));for(const i of o.is.values())i.red(Error(h));o.is.clear();if(m===o)m=null};p.on('error',()=>o.dus('acilmadi'));p.on('close',()=>o.dus('kapandi'));p.stdin.on('error',()=>{});
    const satir=s=>{const[t,...a]=s.split(' ');if(t==='HAZIR'){clearTimeout(z);d.kart=a.join(' ');ok()}else if(t==='YOK')o.dus(['bellek','model'].includes(a[0])?a[0]:'kart');else if(t==='SES')o.ses={id:a[0],hz:+a[1],kalan:+a[2],p:[]};else if(t==='HATA'){o.is.get(a[0])?.red(Error(a.slice(1).join(' ')));o.is.delete(a[0])}};
    let k=Buffer.alloc(0);p.stdout.on('data',b=>{while(b.length){if(o.ses){const x=b.subarray(0,o.ses.kalan);o.ses.p.push(x);o.ses.kalan-=x.length;b=b.subarray(x.length);if(!o.ses.kalan){const s=o.ses;o.ses=null;o.is.get(s.id)?.ok({hz:s.hz,v:Buffer.concat(s.p)});o.is.delete(s.id)}}else{const i=b.indexOf(10);if(i<0){k=Buffer.concat([k,b]);break}const s=Buffer.concat([k,b.subarray(0,i)]).toString('utf8').trim();k=Buffer.alloc(0);b=b.subarray(i+1);satir(s)}}});return o.hazir}
  const is=(ref,tohum,metin)=>new Promise((ok,red)=>{const o=m;if(!o)return red(Error('kapandi'));const id='s'+(++no),z=setTimeout(()=>{red(Error('gec'));kapat()},120000);o.is.set(id,{ok:x=>{clearTimeout(z);ok(x)},red:x=>{clearTimeout(z);red(x)}});o.p.stdin.write([id,ref,tohum,adim,metin.replace(/[\t\r\n]+/g,' ')].join('\t')+'\n')});
  // Baştaki/sondaki sessizliği kısaltır, parçaları birleştirir.
  function birlestir(P){const hz=P[0].hz,L=[];let n=0;for(const{v,son}of P){const s=new Int16Array(v.buffer.slice(v.byteOffset,v.byteOffset+v.length-v.length%2));let a=0,b=s.length;while(a<b&&Math.abs(s[a])<300)a++;while(b>a&&Math.abs(s[b-1])<300)b--;a=Math.max(0,a-hz*.02|0);b=Math.min(s.length,b+(hz*.06|0));const c=Buffer.from(s.buffer,a*2,(b-a)*2),z=Buffer.alloc((hz*son|0)*2);L.push(c,z);n+=c.length+z.length}
    const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+n,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(hz,24);h.writeUInt32LE(hz*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(n,40);return Buffer.concat([h,...L])}
  // Motoru açar ve ısıtır. Kart doluysa yapay zekâ modelinden yer ister, bir kez daha dener.
  async function hazirla(ses){if(m)return m.hazir;try{await ac()}catch(e){if(e.message!=='bellek')throw e;dar=true;if(!await yerAc?.())throw e;await ac()}await is(path.join(__dirname,'dogal',ses+'.wav'),11,'Merhaba, hazırım.');olcu=[];bosKur()}
  const bosKur=()=>{clearTimeout(bos);bos=setTimeout(kapat,4*60000);bos.unref?.()};
  const sirala=f=>{const s=kuyruk.then(()=>Date.now()<bekle?null:f()).catch(e=>{const n=e.message;if(n==='bilerek')return null;if(n==='bellek'||n==='model'||n==='kart'){bekle=Date.now()+(n==='bellek'?45000:36e5);uyar(n)}else{if(Date.now()>bekle)bekle=Date.now()+20000;uyar('hata')}return null});kuyruk=s;return s};
  async function uret(metin,ses,dil){const T=dogalMetin(metin,dil);if(!T.length)return null;const a=ses+'|'+dil+'|'+metin;if(onbellek.has(a))return onbellek.get(a);
    await hazirla(ses);clearTimeout(bos);const P=[];
    for(const t of T){let t0=Date.now(),r=await is(path.join(__dirname,'dogal',ses+'.wav'),11,t.metin),sn=r.v.length/2/r.hz;const hizi=t.metin.length/sn;
      // Çok kısa ya da çok uzun çıktıysa kelime atlamış ya da takılmıştır: bir kez başka tohumla dener.
      if(t.metin.length>24&&(hizi>27||hizi<7)){t0=Date.now();r=await is(path.join(__dirname,'dogal',ses+'.wav'),12,t.metin);sn=r.v.length/2/r.hz}
      if(sn<.15)throw Error('bos');P.push({...r,son:t.son});olcu.push((Date.now()-t0)/1000/sn);if(olcu.length>6)olcu.shift()}
    bosKur();const ilk=!d.hiz,o=olcu.reduce((x,v)=>x+v,0)/olcu.length;d.hiz=Math.round(10/o)/10;if(ilk)try{bildir()}catch{}uyar('');
    // Konuşmadan yavaş üretiyorsa önce ayrıntıyı azaltır, yetmezse on dakika hafif sese döner.
    if(olcu.length>=3&&o>.9&&!test?.yavasOlur){if(adim>6){adim=6;olcu=[]}else{bekle=Date.now()+6e5;kapat();uyar('yavas')}}
    const w=birlestir(P);onbellek.set(a,w);if(onbellek.size>40)onbellek.delete(onbellek.keys().next().value);return w}
  return{durum:()=>({...d,acik:!!acikMi(),uyari,calisiyor:!!m,boy:TOP}),kapat,
    hazir:()=>d.durum==='hazir'&&!!acikMi(),
    onYukle(){if(d.durum==='hazir'&&acikMi()&&!m)sirala(()=>hazirla('dogal1'))},
    // Kartta ikisine birden yer yoksa yapay zekâ çalışmadan önce ses modeli çekilir.
    yerVer(){if(dar)kapat()},
    // null: doğal ses şu an kullanılamıyor, çağıran hafif sese geçsin.
    ses:(metin,ses,dil)=>{if(d.durum!=='hazir'||!acikMi()||Date.now()<bekle)return Promise.resolve(null);return sirala(()=>uret(metin,ses,dil))},
    async islem(i){if(i==='indir'){indir();return d}if(i==='dur')kes?.abort();if(i==='sil'){kes?.abort();kapat();await new Promise(r=>setTimeout(r,400));fs.rmSync(D,{recursive:true,force:true,maxRetries:5,retryDelay:300});de({durum:'yok'})}if(i==='yeniden'){bekle=0;uyar('');adim=10}return d}}};
