import json
p='data/kits-real.json'
D=json.load(open(p))
# v29: Swiss tambahan 2026/27 (merek dari FH/FKA; sponsor St. Gallen dari FKA)
for i,m,s in [(355,'Macron',None),(356,'Puma',['St.Galler KB']),(359,'Castore',None),(360,'Adidas',None)]:
    k=D['clubs'].setdefault(f"real-{i}",{"sponsor":[]}); k['maker']=m
    if s is not None: k['sponsor']=s
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
