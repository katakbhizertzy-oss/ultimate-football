import json,sys
p='data/kits-real.json';D=json.load(open(p))
def add(rows,homes=()):
    for i,sp,mk,*sub in rows:
        D['clubs'][f"real-{i}"]={"sponsor":([sp]+sub[:1] if sub else [sp]) if sp else [],"maker":mk}
    for i,c1,c2,pat in homes: D['home'][f"real-{i}"]=[c1,c2,pat]
    json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
