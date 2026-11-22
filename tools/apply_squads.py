import json,os,sys
sys.path.insert(0,os.path.dirname(__file__))
from validate_squads import parse
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=parse(os.path.join(ROOT,'tools/squads/*.txt'))
P=json.load(open(os.path.join(ROOT,'data/players.json'),encoding='utf-8'))
by={p['id']:p for p in P}
n=0
for cid,(flat,_) in S.items():
    used={x for _,x in flat if x}
    free=[k for k in range(12,100) if k not in used]
    for i,(name,num) in enumerate(flat,1):
        if name is None: continue
        p=by.get(f'real-{cid}-p{i}')
        if not p: continue
        if not num:
            if i==1 and 1 not in used: num=1; used.add(1); free=[k for k in free if k!=1]
            else: num=free.pop(0)
        p['name']=name; p['number']=num; n+=1
json.dump(P,open(os.path.join(ROOT,'data/players.json'),'w',encoding='utf-8'),ensure_ascii=False)
print('updated',n,'players in',len(S),'clubs')
