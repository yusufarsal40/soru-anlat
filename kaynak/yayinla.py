# Kullanım: python3 kaynak/yayinla.py 1.2.1 "Not 1" "Not 2"
# guncel/ içindeki dosyaların özetlerini hesaplayıp guncel/surum.json dosyasını yazar.
import sys,os,json,hashlib,re
v,*n=sys.argv[1:];assert re.fullmatch(r'\d+\.\d+\.\d+',v) and n,'sürüm ve en az bir not gerekli'
g=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','guncel');D={}
for k,_,f in os.walk(g):
    for x in f:
        p=os.path.join(k,x);r=os.path.relpath(p,g).replace(os.sep,'/')
        if r!='surum.json':D[r]=hashlib.sha256(open(p,'rb').read()).hexdigest()
assert 'calis.js' in D and len(D)<=200
json.dump({'surum':v,'taban':1,'notlar':n,'dosyalar':dict(sorted(D.items()))},open(os.path.join(g,'surum.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1);print(v,len(D),'dosya')
