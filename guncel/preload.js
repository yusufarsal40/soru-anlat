const {contextBridge,ipcRenderer}=require('electron');let no=0;
contextBridge.exposeInMainWorld('pencere',{
  durum:()=>ipcRenderer.invoke('durum'),ayar:a=>ipcRenderer.invoke('ayar',a),ses:(metin,ses,dil)=>ipcRenderer.invoke('ses',metin,ses,dil),sesIndir:()=>ipcRenderer.invoke('sesIndir'),sesIptal:()=>ipcRenderer.invoke('sesIptal'),dogal:i=>ipcRenderer.invoke('dogal',i),ac:a=>ipcRenderer.invoke('ac',a),
  sor(istek,olay){const id=++no,k='olay-'+id,f=(_,x)=>olay(x);ipcRenderer.on(k,f);return{id,bitti:ipcRenderer.invoke('sor',id,istek).finally(()=>ipcRenderer.removeListener(k,f))}},
  indir(olay,model){const id=++no,k='olay-'+id,f=(_,x)=>olay(x);ipcRenderer.on(k,f);return{id,bitti:ipcRenderer.invoke('indir',id,model).finally(()=>ipcRenderer.removeListener(k,f))}},
  guncelle:()=>ipcRenderer.invoke('guncelle'),yeniden:()=>ipcRenderer.invoke('yeniden'),guncelOlay:f=>ipcRenderer.on('guncelleme',(_,x)=>f(x)),
  iptal:id=>ipcRenderer.invoke('iptal',id)});
