// Başlatıcı: yerleşik kod ile indirilmiş güncellemeden yeni olanı çalıştırır. Bozuk güncellemede yerleşik koda döner.
const {app}=require('electron');const path=require('path'),fs=require('fs'),crypto=require('crypto');
const TABAN=1;if(!app.requestSingleInstanceLock()){app.quit()}else{
const G=path.join(app.getPath('userData'),'guncel'),ETKIN=path.join(G,'etkin.json'),yerlesik=path.join(__dirname,'kod');
const oku=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const yeni=(a,b)=>{a=String(a).split('.').map(Number);b=String(b).split('.').map(Number);for(let i=0;i<3;i++)if((a[i]||0)!==(b[i]||0))return(a[i]||0)>(b[i]||0);return false};
const saglam=(d,m)=>Object.entries(m.dosyalar).every(([f,h])=>crypto.createHash('sha256').update(fs.readFileSync(path.join(d,f))).digest('hex')===h);
let dizin=yerlesik;
try{const e=oku(ETKIN),d=path.join(G,e.surum),m=oku(path.join(d,'surum.json'));
  if(/^\d+\.\d+\.\d+$/.test(e.surum)&&m.taban===TABAN&&yeni(e.surum,oku(path.join(yerlesik,'surum.json')).surum)){if(e.deneme>=2||!saglam(d,m)){fs.writeFileSync(path.join(G,'bozuk.json'),JSON.stringify({surum:e.surum}));fs.rmSync(ETKIN)}else{fs.writeFileSync(ETKIN,JSON.stringify({...e,deneme:(e.deneme||0)+1}));dizin=d}}}catch{}
const ortam=d=>({dizin:d,kok:__dirname,TABAN,G,yeni,surum:oku(path.join(d,'surum.json')),tamam(){if(d!==yerlesik)try{if(oku(ETKIN).surum===this.surum.surum)fs.writeFileSync(ETKIN,JSON.stringify({surum:this.surum.surum,deneme:0}))}catch{}}});
try{require(path.join(dizin,'calis.js'))(ortam(dizin))}catch(e){if(dizin===yerlesik)throw e;app.relaunch();app.exit(1)}
}
