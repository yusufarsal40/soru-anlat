// Metni sese hazırlar: dili ayırır (tr/en), Türkçede sayı ve sembolleri okunduğu gibi yazar.
const TR=new Set('ve bir bu şu o ile için de da ne mi mı mu mü çok daha en gibi ama yani kadar olan olarak var yok değil biz sen ben her hangi burada şimdi önce sonra cümle kelime demek anlamı'.split(' '));
const B=['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],O=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
const uc=n=>{const y=n/100|0,o=(n%100)/10|0,b=n%10;return[y?(y>1?B[y]+' ':'')+'yüz':'',O[o],B[b]].filter(Boolean).join(' ')};
const sayi=s=>{if(s.length>15||/^0\d/.test(s))return[...s].map(c=>c==='0'?'sıfır':B[c]).join(' ');let n=Number(s);if(!n)return'sıfır';const a=['','bin','milyon','milyar','trilyon'],p=[];for(let i=0;n;i++,n=Math.floor(n/1000)){const g=n%1000;if(g)p.unshift(i===1&&g===1?'bin':uc(g)+(a[i]?' '+a[i]:''))}return p.join(' ')};
const SIRA={bir:'birinci',iki:'ikinci','üç':'üçüncü','dört':'dördüncü','beş':'beşinci','altı':'altıncı',yedi:'yedinci',sekiz:'sekizinci',dokuz:'dokuzuncu',on:'onuncu',yirmi:'yirminci',otuz:'otuzuncu','kırk':'kırkıncı',elli:'ellinci','altmış':'altmışıncı','yetmiş':'yetmişinci',seksen:'sekseninci',doksan:'doksanıncı','yüz':'yüzüncü',bin:'bininci'};
const sira=s=>sayi(s).replace(/\S+$/,x=>SIRA[x]||x);
const HARF={b:'be',c:'ce',d:'de',f:'ef',g:'ge',h:'he',k:'ka',l:'le',m:'me',n:'ne',p:'pe',q:'kü',r:'re',s:'se',t:'te',v:'ve',w:'dabılyu',x:'iks',y:'ye',z:'ze'},BIRIM={km:'kilometre',cm:'santimetre',mm:'milimetre',m:'metre',kg:'kilogram',g:'gram',mg:'miligram',s:'saniye',sn:'saniye',dk:'dakika',sa:'saat',N:'newton',J:'jul',W:'vat',V:'volt',A:'amper',L:'litre',mL:'mililitre',ml:'mililitre',Hz:'hertz',Pa:'paskal',K:'kelvin',mol:'mol'};
const SEM=[[/≤/g,' küçük eşit '],[/≥/g,' büyük eşit '],[/≠/g,' eşit değildir '],[/≈/g,' yaklaşık '],[/=/g,' eşittir '],[/</g,' küçüktür '],[/>/g,' büyüktür '],[/\+/g,' artı '],[/[×·∙*]/g,' çarpı '],[/÷/g,' bölü '],[/√/g,' karekök '],[/π/g,' pi '],[/∞/g,' sonsuz '],[/[Δ∆]/g,' delta '],[/θ/g,' teta '],[/α/g,' alfa '],[/β/g,' beta '],[/λ/g,' lamda '],[/ω/g,' omega '],[/μ/g,' mü '],[/→|⇒/g,', '],[/°C/g,' santigrat derece '],[/°/g,' derece ']];
function turkce(s){
  s=s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g,' $1 bölü $2 ').replace(/\\sqrt\{([^{}]*)\}/g,' karekök $1 ').replace(/\\pi/g,' pi ').replace(/\\(cdot|times)/g,' çarpı ').replace(/\\(sin|cos|tan|log|ln)/g,' $1 ').replace(/\\[a-zA-Z]+/g,' ').replace(/[${}\\_]/g,' ');
  s=s.replace(/²|\^2(?!\d)/g,' kare').replace(/³|\^3(?!\d)/g,' küp').replace(/\^/g,' üzeri ').replace(/%\s*(\d)/g,'yüzde $1').replace(/(\d)\s*%/g,'yüzde $1');
  s=s.replace(/(\d)\s*(km|cm|mm|kg|mg|mL|ml|sn|dk|Hz|Pa|mol|m|g|N|J|W|V|A|L|K|s)(?:\/(sa|s|sn|dk))?(?![\p{L}\d])/gu,(m,d,a,b)=>d+' '+BIRIM[a]+(b?' bölü '+BIRIM[b]:''));
  s=s.replace(/(^|[\s(=,])[-−–](?=\s?[\d\p{L}(])(?!\s\p{L}{2})/gu,'$1 eksi ').replace(/([\d)\p{L}])\s[-−–]\s(?=[\d(]|\p{L}(?!\p{L}))/gu,'$1 eksi ').replace(/(\d)\s*[-−–]\s*(?=\d)/g,'$1 eksi ');
  s=s.replace(/(?<!\p{L})(sin|cos|tan|cot|log|ln)(?!\p{L})/gu,m=>({sin:'sinüs',cos:'kosinüs',tan:'tanjant',cot:'kotanjant',log:'logaritma',ln:'elen'})[m]).replace(/(\d|\)|kare|küp|(?<!\p{L})\p{L})\s*\/\s*(?=\d|\(|\p{L}(?!\p{L}))/gu,'$1 bölü ');for(const[a,b]of SEM)s=s.replace(a,b);
  s=s.replace(/(\d{1,3}(?:\.\d{3})+)(?![\d])/g,x=>x.replace(/\./g,'')).replace(/(\d+)[.,](\d+)/g,(m,a,b)=>' '+sayi(a)+' virgül '+sayi(b)+' ').replace(/(\d{1,3})\.(?=\s+[a-zçğıöşü])/g,(m,a)=>sira(a)).replace(/\d+/g,x=>' '+sayi(x)+' ');
  s=s.replace(/\s+['’](?=\p{L})/gu,'').replace(/(?<![\p{L}'’])([b-df-hk-np-tv-zB-DF-HK-NP-TV-Z])(?:['’](?=\p{L}))?(?!\p{L}{2})(?!\p{L})/gu,(m,a)=>HARF[a.toLowerCase()]||m).replace(/\(([^()]*)\)/g,' $1 ').replace(/[()[\]"“”«»|~]/g,' ');
  return s.replace(/\s+([.,!?;:])/g,'$1').replace(/([,;:])(?:\s*[,;:])+/g,'$1').replace(/\s+/g,' ').trim()}
const KISA=new Set('go get got see say use try run buy eat ask who how why any all new old own may can will one two me us so then when than like want need'.split(' '));
const ING=new Set(require('fs').readFileSync(require('path').join(__dirname,'ingilizce.txt'),'utf8').split('\n')),YARDIM=new Set('a an the to in on of at by is are was were be been it as if or and for with from not no do does did has have had i you he she we they my your his her its our their this that up out off over'.split(' '));
// Türkçe cümlenin içindeki İngilizce kelime ve kalıpları ayırır; kelimeye eklenen Türkçe ek ("although'un") okunmaz.
function kelimeAyir(c){const P=c.split(/(?<!\p{L})([A-Za-z]+(?:-[A-Za-z]+)*(?:['’][a-zçğıöşü]+)?)(?!\p{L})/u),T=[];for(let i=0;i<P.length;i++){if(!P[i])continue;if(i%2===0){T.push({m:P[i],d:/^[\s,]*$/.test(P[i])?'?':'tr'});continue}
    const onceki=P[i-1]||'',w=P[i].replace(/['’].*$/,''),k=w.toLowerCase();if(/[\p{L}\d^]$/u.test(onceki)){T.push({m:P[i],d:'tr'});continue}const dogru=k.split('-').every(x=>ING.has(x)||YARDIM.has(x))&&k.split('-').some(x=>ING.has(x)),basta=!T.some(t=>/\p{L}/u.test(t.m));
    T.push({m:dogru?w:P[i],d:dogru?'en':YARDIM.has(k)&&(k.length>1||w==='I')?'y':'tr',ozel:!basta&&/^[A-Z][a-z]/.test(w)})}
  let d=1;while(d){d=0;for(let i=0;i<T.length;i++)if(T[i].d==='y'){const a=T[i-1]?.d==='?'?T[i-2]:T[i-1],b=T[i+1]?.d==='?'?T[i+2]:T[i+1];const iki=/^(on|at|an|in|is|it|as|her|his|do|or|up|o)$/i.test(T[i].m);if(iki?a?.d==='en'&&b&&b.d!=='tr':a?.d==='en'||b?.d==='en'&&!TR.has(T[i].m.toLowerCase())){T[i].d='en';d=1}}}
  // İngilizce cümlenin ortasında kalan kısa kelime ("decided to go hiking") İngilizce okunur.
  for(let i=1;i<T.length-1;i++)if(T[i].d!=='en'&&KISA.has(T[i].m.toLowerCase())){const a=T[i-1]?.d==='?'?T[i-2]:T[i-1],b=T[i+1]?.d==='?'?T[i+2]:T[i+1];if(a?.d==='en'&&b?.d==='en')T[i].d='en'}
  for(let i=0;i<T.length;i++){if(T[i].d==='y')T[i].d='tr';if(T[i].d==='en'&&T[i].ozel&&![T[i-2],T[i+2]].some(x=>x?.d==='en'))T[i].d='tr'}
  for(let i=0;i<T.length;i++)if(T[i].d==='?')T[i].d=T[i-1]?.d==='en'&&T[i+1]?.d==='en'?'en':'tr';const S=[];for(const t of T){const s=S.at(-1);if(s&&(s[0]===t.d||!/[\p{L}\d=+<>√π]/u.test(t.m)))s[1]+=t.m;else S.push([t.d,t.m])}return S}
const ingMi=c=>{if(/[ğışçöüĞİŞÇÖÜ]/.test(c))return false;const k=c.toLowerCase().match(/[a-z]+/g)||[],b=k.filter(x=>ING.has(x)||YARDIM.has(x)).length;return k.length>1&&k.some(x=>ING.has(x)||k.length>2)&&b/k.length>=(k.length>=6?.65:.85)};
function parcala(metin,dil){metin=String(metin).replace(/\*\*|`|#+ /g,'');const P=[];
  // Her parça bir cümle ya da cümle içi dil bölümüdür; son: ardından gelecek sessizlik (sn).
  const ekle=(d,m,son)=>{const ham=m;m=d==='tr'?turkce(m):m.replace(/[«»"“”$\\{}]/g,' ').replace(/\s+/g,' ').trim();if(!/[\p{L}\d]/u.test(m)){if(P.length&&/[.!?…,;:]/.test(ham))P.at(-1).son=Math.max(P.at(-1).son,/[.!?…]/.test(ham)?.38:.16);return}const s=P.at(-1);if(s&&s.dil===d&&s.ic){s.metin+=' '+m;s.son=son;s.ic=son<.1;return}P.push({dil:d,metin:m,son,ic:son<.1})};
  const CUM=/(?<=[.!?…])\s+(?=[\p{Lu}\d"“«])/u,ara=c=>/[?]\s*$/.test(c)?.5:/[.!…]\s*$/.test(c)?.38:/[:;]\s*$/.test(c)?.25:.3;
  if(dil==='en'){for(const c of metin.split(CUM))ekle('en',c,ara(c));return P}
  for(const c of metin.split(CUM)){if(!c.trim())continue;const A=[];for(const x of c.split(/(«[^»]*»|[“"][^”"]{2,}[”"])/)){if(!x)continue;if(x[0]==='«'){A.push([/[ğışçöüĞİŞÇÖÜ]/.test(x)?'tr':'en',x]);continue}if(ingMi(x)){A.push(['en',x]);continue}A.push(...kelimeAyir(x))}
    A.forEach(([d,m],i)=>ekle(d,m,i===A.length-1?ara(c):.04))}
  return P}
// Doğal ses cümleyi bütün okur: dil parçaları yeniden birleşir, kısa cümleler bir araya gelir.
function dogalMetin(metin,dil,uzun=170){const C=[];let y=true;for(const p of parcala(metin,dil)){if(y)C.push({metin:p.metin,son:p.son});else{const s=C.at(-1);s.metin+=(/^[,.;:!?]/.test(p.metin)?'':' ')+p.metin;s.son=p.son}y=p.son>=.3}
  // Çok uzun cümle virgülden ya da boşluktan bölünür; uzun parça ekran kartında çok yer tutar.
  const K=[];for(const c of C){let m=c.metin;while(m.length>uzun*1.6){const p=m.slice(0,uzun*1.3|0);let i=Math.max(p.lastIndexOf(', '),p.lastIndexOf('; '),p.lastIndexOf(': '));if(i<uzun*.4)i=p.lastIndexOf(' ');if(i<20)break;K.push({metin:m.slice(0,i+1).trim(),son:.08});m=m.slice(i+1).trim()}K.push({...c,metin:m})}
  const T=[];for(const c of K){if(!/[.!?…,;:]$/.test(c.metin))c.metin+='.';const s=T.at(-1);if(s&&s.metin.length+c.metin.length<uzun){s.metin+=' '+c.metin;s.son=c.son}else T.push({...c})}return T.map(t=>({metin:t.metin,son:Math.min(t.son,.3)}))}
module.exports={dogalMetin,parcala,turkce,enMi:ingMi};
