# Kullanım: python3 yayinla.py 1.2.1 "Not 1" "Not 2"  -> kod/surum.json üretir ve depodaki guncel/ klasörünü yeniler
import sys,os,json,hashlib,shutil
v,*n=sys.argv[1:];D={}
for k,_,f in os.walk('kod'):
    for x in f:
        p=os.path.join(k,x);r=os.path.relpath(p,'kod').replace(os.sep,'/')
        if r!='surum.json':D[r]=hashlib.sha256(open(p,'rb').read()).hexdigest()
json.dump({'surum':v,'taban':1,'notlar':n,'dosyalar':dict(sorted(D.items()))},open('kod/surum.json','w'),ensure_ascii=False,indent=1)
h=sys.argv[0] and os.environ.get('DEPO','/home/claude/soru-anlat')+'/guncel';shutil.rmtree(h,ignore_errors=True);shutil.copytree('kod',h);print(v,len(D),'dosya')
