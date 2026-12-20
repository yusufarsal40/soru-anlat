// Sayfanın yapay zekâ ve ses bağlantısı (Electron köprüsü üzerinden).
if(!window.pencere){ // telefon: bilgisayardaki programa bağlan
  const iste=(y,g,signal)=>fetch('api/'+y,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(g),signal}),K=new Map();let no=0,sesC=new AbortController();
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  window.pencere={durum:async()=>{try{const r=await iste('durum',{});if(!r.ok)throw 0;return await r.json()}catch{return{uzak:true,hata:'baglanti'}}},
    sesIptal(){sesC.abort();sesC=new AbortController()},ses:async(metin,ses,dil)=>{try{const r=await iste('ses',{metin,ses,dil},sesC.signal);return r.ok?await r.arrayBuffer():await r.json()}catch{return{hata:'baglanti'}}},
    sor(x,olay){const id=++no,c=new AbortController();K.set(id,c);return{id,bitti:(async()=>{let son=null;try{const r=await iste('sor',{metin:x.metin,kisa:x.kisa,zor:x.zor,resimler:x.resimler.map(b64)},c.signal);if(!r.ok)return{hata:'baglanti'};const o=r.body.getReader(),d=new TextDecoder();let k='';for(;;){const{done,value}=await o.read();if(done)break;k+=d.decode(value,{stream:true});let i;while((i=k.indexOf('\n'))>=0){const j=JSON.parse(k.slice(0,i));k=k.slice(i+1);if(j.t)olay(j.t);if(j.son)son=j.son}}return son||{hata:'baglanti'}}catch(e){return{hata:e?.name==='AbortError'?'cancelled':'baglanti'}}finally{K.delete(id)}})()}},
    iptal:id=>K.get(id)?.abort(),ayar:async()=>({hata:'izin'}),ac(){},indir:()=>({id:0,bitti:Promise.resolve({hata:'izin'})})}}
{
const sonuc=(r,t)=>{if(r?.hata)throw{code:r.hata,message:r.mesaj,text:t||undefined};return r};
const sample=Object.assign(async(metin,o={})=>{const resimler=await Promise.all((o.images||[]).map(async b=>new Uint8Array(await b.arrayBuffer())));let t='';
  const d=await pencere.durum();const is=pencere.sor({metin:/:4b/.test(d.model)&&d.saglayici==='yerel'?metin.replace(/- Adımların çoğunda çizim olsun.*\n/,'').replace(/ÇİZİM: \{"eksen"[\s\S]*?üst üste binmesin\./,'cizim alanını her zaman null yap.'):metin,resimler,kisa:o.kisa==='az'?'az':!!o.kisa,zor:!!o.zor},x=>{if(x[0]==='…'){o.onDusun?.(+x.slice(1)||0);return}t=x;o.onText?.({text:x})});
  const kes=()=>pencere.iptal(is.id);if(o.signal?.aborted)kes();o.signal?.addEventListener('abort',kes);return sonuc(await is.bitti,t)},{limits:async()=>({images:true})});
const L=new Set(),S=new Set();let no=0,ses=null,bekleyen=false,hiz=1,bitir=null,dur=false;
// Tek ses öğesi: iPhone yalnızca dokunuşla açılmış öğeyi sonradan çalmaya izin verir.
const A=new Audio();let acik=false;const SUS='data:audio/wav;base64,UklGRiUAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA';
const kilitAc=()=>{if(acik||ses)return;A.src=SUS;A.play().then(()=>{acik=true}).catch(()=>{})};for(const x of['touchend','click','keydown'])addEventListener(x,kilitAc,true);
const bildir=(state,reason)=>S.forEach(f=>f({state,reason}));
const kapat=n=>{no++;dur=false;if(bekleyen){bekleyen=false;pencere.sesIptal?.()}if(ses){A.onended=A.onerror=null;A.pause();if(A.src.startsWith('blob:'))URL.revokeObjectURL(A.src);ses=null}if(bitir){const b=bitir;bitir=null;b(n)}};
const tts={onLine:f=>L.add(f),onState:f=>S.add(f),stop:async()=>kapat('stopped'),setRate:async r=>{hiz=r;if(ses)ses.playbackRate=r},
  pause:async()=>{dur=true;ses?.pause()},resume:async()=>{dur=false;ses?.play()},
  async speak(ne,o={}){kapat('replaced');const b=no;if(o.rate)hiz=o.rate;const S_=typeof ne==='string'?[{text:ne}]:ne;
    const al=i=>i<S_.length?pencere.ses(S_[i].text,S_[i].voice||o.voice||'kadin1',S_[i].language||o.language).then(sonuc):null;
    const R=[],N=S_.length,iste=i=>i<N?R[i]??=(R[i]=al(i),R[i].catch(()=>{}),R[i]):null,sure=v=>{const d=new DataView(v.buffer||v,v.byteOffset||0,44);return(v.byteLength-44)/d.getUint32(28,true)};bekleyen=true;
    // Doğal ses konuşmadan yavaş üretiliyorsa ses önden hazırlanır; kalan, çalarken yetişecek kadar azalınca başlar.
    const D=window.SAdurum?.dogal,yavas=D?.acik&&!D.uyari&&D.hiz&&D.hiz<1.25*hiz&&/^dogal/.test(S_[0]?.voice||o.voice||'');
    if(yavas){const kar=S_.map(x=>x.text.length/15),kalan=i=>kar.slice(i).reduce((a,x)=>a+x,0);let hazir=0,t0=Date.now(),oran=1/D.hiz,k=0;
      const onden=(async()=>{for(;k<N&&b===no;k++){const v=await iste(k);hazir+=sure(v);if(hazir>6)oran=(Date.now()-t0)/1000/hazir}})();onden.catch(()=>{});
      const t1=Date.now();for(;b===no&&k<N;){const bek=kalan(k)*oran*1.1-(hazir+kalan(k)*.95)/hiz;if(k>0&&bek<=0)break;const c=Math.max(1,Math.round(Math.max(bek,kar[k]*oran)));bildir('hazirlaniyor',c);await Promise.race([onden,new Promise(r=>setTimeout(r,1000))]);if(Date.now()-t1>6e5)break}}
    if(b!==no)throw{code:'stopped'};
    for(let i=0;i<N;i++){const v=await iste(i);if(b!==no)throw{code:'stopped'};if(!yavas){iste(i+1);if(D?.acik)iste(i+2)}R[i]=0;
      const a=ses=A,adr=URL.createObjectURL(new Blob([v],{type:'audio/wav'}));a.src=adr;a.defaultPlaybackRate=a.playbackRate=hiz;L.forEach(f=>f({line:i,id:S_[i].id}));bildir('speaking');
      await new Promise((ok,red)=>{bitir=n=>red({code:'stopped',reason:n});a.onended=ok;a.onerror=()=>red({code:'ses'});if(!dur)a.play().catch(e=>{if(e?.name==='NotAllowedError'){ses=null;red({code:'no_gesture'})}})});bitir=null;a.onended=a.onerror=null;URL.revokeObjectURL(adr)}
    ses=null;bekleyen=false;bildir('idle','completed')}};
window.motor={use:async k=>k==='sample'?sample:k==='tts'?tts:null};
}
