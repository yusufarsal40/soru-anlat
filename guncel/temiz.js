// Doğal sesin fon gürültüsünü azaltır (DPDFNet2 48 kHz, sherpa-onnx ile işlemcide). Ayrı iş parçacığında çalışır.
const {parentPort,workerData:{kok,model}}=require('worker_threads');const path=require('path');
const sherpa=require('module').createRequire(path.join(kok,'main.js'))('sherpa-onnx-node');
const D=new sherpa.OfflineSpeechDenoiser({model:{dpdfnet:{model},numThreads:2,provider:'cpu',debug:false}});
const DOZ=.7; // 1 sesi boğuyor, 0,5 ve altı uğultuyu bırakıyor (DNSMOS ile ölçüldü)
// 65 Hz altını keser (konuşma orada yoktur), iki kez uygulanır.
function altKes(x,hz){const w=2*Math.PI*65/hz,c=Math.cos(w),al=Math.sin(w)/(2*Math.SQRT1_2),a0=1+al,b0=(1+c)/2/a0,b1=-(1+c)/a0,a1=-2*c/a0,a2=(1-al)/a0;for(let k=0;k<2;k++){let p=0,q=0,r=0,s=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*p+b0*q-a1*r-a2*s;q=p;p=v;s=r;r=y;x[i]=y}}}
// Sesleri aynı yüksekliğe getirir: konuşulan yerlerin ortalaması -20 dB, tepe 0,95'i aşmaz.
function esitle(x,hz){const n=hz*.025|0,E=[];for(let i=0;i+n<=x.length;i+=n){let t=0;for(let j=i;j<i+n;j++)t+=x[j]*x[j];E.push(t/n)}const en=Math.max(...E,1e-9),A=E.filter(e=>e>en*.01),o=Math.sqrt(A.reduce((a,b)=>a+b,0)/A.length);let t=0;for(const v of x)t=Math.max(t,Math.abs(v));const k=Math.min(.1/o,.95/(t||1),5);for(let i=0;i<x.length;i++)x[i]*=k}
parentPort.on('message',({id,v,hz})=>{try{const s=new Int16Array(v.buffer,v.byteOffset,v.byteLength>>1),x=Float32Array.from(s,a=>a/32768),t=D.run({samples:x,sampleRate:hz,enableExternalBuffer:false});
  if(t.sampleRate===hz)for(let i=0;i<x.length;i++)x[i]=x[i]*(1-DOZ)+(t.samples[i]||0)*DOZ;altKes(x,hz);esitle(x,hz);const o=new Int16Array(x.length);for(let i=0;i<x.length;i++)o[i]=Math.max(-1,Math.min(1,x[i]))*32767;parentPort.postMessage({id,v:Buffer.from(o.buffer)})
}catch(e){parentPort.postMessage({id,hata:String(e&&e.message||e)})}});
